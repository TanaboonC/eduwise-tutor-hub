/**
 * กติกาสมาชิกรายเดือน: รอบตัดยอด การคิดตามจำนวนวัน การต่ออายุ และส่วนลด
 * ทุกหน้าที่แสดงยอดสมาชิกต้องคำนวณผ่านไฟล์นี้เท่านั้น
 */

/** ถ้าเหลือน้อยกว่านี้ก่อนถึงวันตัดรอบ การชำระครั้งแรกจะรวมรอบถัดไปเต็มรอบด้วย */
export const MIN_FIRST_CYCLE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
export const diffDays = (later: Date, earlier: Date) => Math.round((startOfDay(later).getTime() - startOfDay(earlier).getTime()) / DAY_MS);

/** วันตัดรอบของเดือนที่ระบุ เดือนที่ไม่มีวันนั้นใช้วันสุดท้ายของเดือน */
const cutoffInMonth = (year: number, month: number, cutoffDay: number) =>
  new Date(year, month, Math.min(cutoffDay, new Date(year, month + 1, 0).getDate()));

/** วันตัดรอบแรกที่ตรงกับหรืออยู่หลังวันที่กำหนด (วันตัดรอบคือวันสุดท้ายที่เรียนได้ของรอบนั้น) */
export const cutoffOnOrAfter = (date: Date, cutoffDay: number) => {
  const day = startOfDay(date);
  const sameMonth = cutoffInMonth(day.getFullYear(), day.getMonth(), cutoffDay);
  return sameMonth >= day ? sameMonth : cutoffInMonth(day.getFullYear(), day.getMonth() + 1, cutoffDay);
};

const previousCutoff = (cutoff: Date, cutoffDay: number) => cutoffInMonth(cutoff.getFullYear(), cutoff.getMonth() - 1, cutoffDay);

export type Cycle = {
  /** วันแรกที่เริ่มนับสิทธิ์ */
  start: Date;
  /** เรียนได้ถึงวันนี้ (วันตัดรอบ) */
  end: Date;
  /** จำนวนวันที่คิดเงินตามสัดส่วนในรอบปัจจุบัน */
  days: number;
  /** จำนวนวันทั้งหมดของรอบปัจจุบัน */
  cycleDays: number;
  /** จำนวนรอบเต็มที่รวมมาด้วย (0 หรือ 1) */
  fullCycles: number;
  kind: "full" | "prorated" | "extended";
};

/** รอบแรกของการสมัครใหม่ หรือการต่ออายุหลังหมดอายุแล้ว */
export const firstCycle = (today: Date, cutoffDay: number): Cycle => {
  const start = startOfDay(today);
  const end = cutoffOnOrAfter(start, cutoffDay);
  const cycleDays = diffDays(end, previousCutoff(end, cutoffDay));
  const days = diffDays(end, start) + 1;
  if (days >= cycleDays) return { start, end, days: cycleDays, cycleDays, fullCycles: 0, kind: "full" };
  if (days < MIN_FIRST_CYCLE_DAYS) {
    return { start, end: cutoffOnOrAfter(addDays(end, 1), cutoffDay), days, cycleDays, fullCycles: 1, kind: "extended" };
  }
  return { start, end, days, cycleDays, fullCycles: 0, kind: "prorated" };
};

/** ต่ออายุ: ถ้ายังไม่หมดอายุได้รอบถัดไปเต็มรอบ ถ้าหมดอายุแล้วคิดเหมือนสมัครใหม่กลางรอบ (ไม่เก็บย้อนหลัง) */
export const renewalCycle = (today: Date, paidThrough: Date, cutoffDay: number): Cycle => {
  if (startOfDay(today) > startOfDay(paidThrough)) return firstCycle(today, cutoffDay);
  const start = addDays(paidThrough, 1);
  const end = cutoffOnOrAfter(start, cutoffDay);
  const cycleDays = diffDays(end, paidThrough);
  return { start, end, days: cycleDays, cycleDays, fullCycles: 0, kind: "full" };
};

/** ยอดของรอบนี้ก่อนส่วนลด: คิดตามวัน ปัดเศษขึ้นเป็นบาท */
export const cycleCharge = (monthlyPrice: number, cycle: Cycle) =>
  Math.ceil((monthlyPrice * cycle.days) / cycle.cycleDays) + monthlyPrice * cycle.fullCycles;

export type SubscriptionStatus = "active" | "expiring" | "expired";

export const subscriptionStatus = (today: Date, paidThrough: Date, reminderDays: number): SubscriptionStatus => {
  const daysLeft = diffDays(paidThrough, today);
  if (daysLeft < 0) return "expired";
  return daysLeft <= reminderDays ? "expiring" : "active";
};

export type Promotion = {
  id: string;
  name: string;
  courseId: string;
  minSubjects: number;
  discountType: "percent" | "amount";
  discountValue: number;
  isActive: boolean;
  /** มีโค้ด = ต้องกรอกโค้ดจึงจะได้ส่วนลด, ไม่มีโค้ด = ลดอัตโนมัติเมื่อครบเงื่อนไข */
  code?: string;
};

export type QuoteLine = { key: string; courseId: string; monthlyPrice: number; cycle: Cycle };

export type CourseQuote = {
  courseId: string;
  lines: Array<QuoteLine & { charge: number }>;
  monthlySubtotal: number;
  /** ยอดรอบนี้ก่อนส่วนลด */
  gross: number;
  bundle: Promotion | null;
  bundleDiscount: number;
  codePromotion: Promotion | null;
  codeDiscount: number;
  total: number;
  /** ยอดต่ออายุรายเดือนหลังส่วนลดโปรโมชั่น (โค้ดส่วนลดใช้ได้เฉพาะครั้งนี้) */
  nextMonthly: number;
};

const monthlyDiscount = (promotion: Promotion, monthlySubtotal: number) =>
  promotion.discountType === "percent"
    ? Math.round((monthlySubtotal * promotion.discountValue) / 100)
    : Math.min(promotion.discountValue, monthlySubtotal);

const normalizeCode = (code: string) => code.trim().toUpperCase();

/** หาโค้ดส่วนลดที่ยังเปิดใช้งาน */
export const findCodePromotions = (promotions: Promotion[], code: string) =>
  normalizeCode(code) ? promotions.filter((item) => item.isActive && item.code && normalizeCode(item.code) === normalizeCode(code)) : [];

/** สรุปยอดของรายวิชาที่ชำระพร้อมกัน แยกตามคอร์ส */
export const quoteOrder = (lines: QuoteLine[], promotions: Promotion[], code = ""): { courses: CourseQuote[]; total: number; discount: number } => {
  const courseIds = [...new Set(lines.map((line) => line.courseId))];
  const courses = courseIds.map((courseId): CourseQuote => {
    const own = lines.filter((line) => line.courseId === courseId).map((line) => ({ ...line, charge: cycleCharge(line.monthlyPrice, line.cycle) }));
    const monthlySubtotal = own.reduce((sum, line) => sum + line.monthlyPrice, 0);
    const gross = own.reduce((sum, line) => sum + line.charge, 0);
    const eligible = promotions.filter((item) => item.isActive && item.courseId === courseId && own.length >= item.minSubjects);
    const best = (list: Promotion[]) =>
      list.reduce<Promotion | null>((top, item) => (!top || monthlyDiscount(item, monthlySubtotal) > monthlyDiscount(top, monthlySubtotal) ? item : top), null);

    const bundle = best(eligible.filter((item) => !item.code));
    const bundleMonthly = bundle ? monthlyDiscount(bundle, monthlySubtotal) : 0;
    // ส่วนลดคิดตามสัดส่วนเดียวกับจำนวนวันที่จ่ายจริง
    const bundleDiscount = monthlySubtotal ? Math.floor((gross * bundleMonthly) / monthlySubtotal) : 0;

    const codePromotion = best(findCodePromotions(eligible, code));
    const afterBundle = gross - bundleDiscount;
    const codeDiscount = codePromotion
      ? codePromotion.discountType === "percent"
        ? Math.round((afterBundle * codePromotion.discountValue) / 100)
        : Math.min(codePromotion.discountValue, afterBundle)
      : 0;

    return {
      courseId,
      lines: own,
      monthlySubtotal,
      gross,
      bundle,
      bundleDiscount,
      codePromotion,
      codeDiscount,
      total: afterBundle - codeDiscount,
      nextMonthly: monthlySubtotal - bundleMonthly,
    };
  });
  return {
    courses,
    total: courses.reduce((sum, course) => sum + course.total, 0),
    discount: courses.reduce((sum, course) => sum + course.bundleDiscount + course.codeDiscount, 0),
  };
};
