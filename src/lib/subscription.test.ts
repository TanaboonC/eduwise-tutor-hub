import { cycleCharge, firstCycle, quoteOrder, renewalCycle, subscriptionStatus, type Promotion } from "./subscription";

const ymd = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const bundle: Promotion = { id: "b", name: "3 วิชาลด 10%", courseId: "1", minSubjects: 3, discountType: "percent", discountValue: 10, isActive: true };
const code: Promotion = { id: "c", name: "โค้ด", courseId: "1", minSubjects: 1, discountType: "amount", discountValue: 200, isActive: true, code: "EARLY200" };

describe("รอบสมาชิกตามวันตัดรอบ", () => {
  it("สมัครวันที่ 15 วันตัดรอบวันที่ 3: จ่ายเฉพาะวันที่เหลือถึงวันที่ 3 ของเดือนถัดไป", () => {
    const cycle = firstCycle(new Date(2026, 11, 15), 3);
    expect(ymd(cycle.end)).toBe("2027-01-03");
    expect(cycle.kind).toBe("prorated");
    expect(cycle.days).toBe(20);
    expect(cycle.cycleDays).toBe(31);
    expect(cycleCharge(1700, cycle)).toBe(1097);
  });

  it("สมัครวันถัดจากวันตัดรอบ: จ่ายเต็มเดือน", () => {
    const cycle = firstCycle(new Date(2026, 11, 4), 3);
    expect(cycle.kind).toBe("full");
    expect(cycleCharge(1700, cycle)).toBe(1700);
  });

  it("เหลือน้อยกว่า 7 วัน: รวมจ่ายรอบถัดไปและเรียนได้ถึงวันตัดรอบถัดไปอีกรอบ", () => {
    const cycle = firstCycle(new Date(2026, 11, 30), 3);
    expect(cycle.kind).toBe("extended");
    expect(cycle.days).toBe(5);
    expect(ymd(cycle.end)).toBe("2027-02-03");
    expect(cycleCharge(1700, cycle)).toBe(275 + 1700);
  });

  it("เดือนที่ไม่มีวันที่ 31 ใช้วันสุดท้ายของเดือน", () => {
    expect(ymd(firstCycle(new Date(2027, 1, 10), 31).end)).toBe("2027-02-28");
  });

  it("ต่ออายุก่อนหมดอายุ: ได้รอบถัดไปเต็มรอบ ราคาเต็ม", () => {
    const cycle = renewalCycle(new Date(2026, 11, 28), new Date(2027, 0, 3), 3);
    expect(ymd(cycle.start)).toBe("2027-01-04");
    expect(ymd(cycle.end)).toBe("2027-02-03");
    expect(cycleCharge(1700, cycle)).toBe(1700);
  });

  it("ต่ออายุหลังหมดอายุ: คิดเฉพาะวันที่เหลือ ไม่เก็บย้อนหลัง", () => {
    const cycle = renewalCycle(new Date(2026, 11, 15), new Date(2026, 11, 3), 3);
    expect(ymd(cycle.start)).toBe("2026-12-15");
    expect(cycleCharge(1700, cycle)).toBe(1097);
  });

  it("สถานะ: ใช้งาน ใกล้หมดอายุ หมดอายุ", () => {
    const end = new Date(2027, 0, 3);
    expect(subscriptionStatus(new Date(2026, 11, 20), end, 7)).toBe("active");
    expect(subscriptionStatus(new Date(2026, 11, 27), end, 7)).toBe("expiring");
    expect(subscriptionStatus(new Date(2027, 0, 3), end, 7)).toBe("expiring");
    expect(subscriptionStatus(new Date(2027, 0, 4), end, 7)).toBe("expired");
  });
});

describe("ส่วนลดโปรโมชั่นและโค้ดส่วนลด", () => {
  const full = firstCycle(new Date(2026, 11, 4), 3);
  const line = (key: string) => ({ key, courseId: "1", monthlyPrice: 1700, cycle: full });

  it("ครบ 3 วิชาในคอร์สเดียวกันได้ส่วนลด 10%", () => {
    const quote = quoteOrder([line("a"), line("b"), line("c")], [bundle]);
    expect(quote.courses[0].bundleDiscount).toBe(510);
    expect(quote.total).toBe(4590);
    expect(quote.courses[0].nextMonthly).toBe(4590);
  });

  it("ไม่ครบ 3 วิชา หรือโปรโมชั่นปิดอยู่ ไม่ได้ส่วนลด", () => {
    expect(quoteOrder([line("a"), line("b")], [bundle]).total).toBe(3400);
    expect(quoteOrder([line("a"), line("b"), line("c")], [{ ...bundle, isActive: false }]).total).toBe(5100);
  });

  it("วิชาจากคนละคอร์สไม่นับรวมกัน", () => {
    const quote = quoteOrder([line("a"), line("b"), { ...line("c"), courseId: "2" }], [bundle]);
    expect(quote.total).toBe(5100);
  });

  it("ส่วนลดคิดตามสัดส่วนวันเมื่อสมัครกลางรอบ", () => {
    const cycle = firstCycle(new Date(2026, 11, 15), 3);
    const quote = quoteOrder(["a", "b", "c"].map((key) => ({ key, courseId: "1", monthlyPrice: 1700, cycle })), [bundle]);
    expect(quote.courses[0].gross).toBe(3291);
    expect(quote.courses[0].bundleDiscount).toBe(329);
    expect(quote.total).toBe(2962);
  });

  it("โค้ดส่วนลดลดเพิ่มจากโปรโมชั่น เฉพาะการชำระครั้งนี้ และไม่สนตัวพิมพ์", () => {
    const quote = quoteOrder([line("a"), line("b"), line("c")], [bundle, code], " early200 ");
    expect(quote.courses[0].codeDiscount).toBe(200);
    expect(quote.total).toBe(4390);
    expect(quote.courses[0].nextMonthly).toBe(4590);
  });

  it("โค้ดที่ไม่มีอยู่ไม่ลดราคา", () => {
    expect(quoteOrder([line("a")], [bundle, code], "WRONG").total).toBe(1700);
  });
});
