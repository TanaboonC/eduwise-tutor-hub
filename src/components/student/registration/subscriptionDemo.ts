import { availableCourses } from "@/data/courseCatalog";
import { addDays, cutoffOnOrAfter, startOfDay } from "@/lib/subscription";

/** ข้อมูลสมาชิกตัวอย่างของต้นแบบ: อยู่ในหน้าเว็บเท่านั้น ไม่ได้บันทึกจริง */
export type DemoSubscription = {
  key: string;
  courseId: number;
  subjectId: string;
  /** เรียนได้ถึงวันนี้ */
  paidThrough: Date;
  /** ยกเลิกการต่ออายุแล้ว (ยังเรียนได้ถึง paidThrough) */
  cancelled: boolean;
};

export type DemoPayment = {
  id: string;
  date: Date;
  subject: string;
  course: string;
  label: string;
  amount: number;
  demo: boolean;
};

export const subscriptionKey = (courseId: number | string, subjectId: string) => `${courseId}-${subjectId}`;

export const formatThaiDate = (date: Date, withYear = true) =>
  date.toLocaleDateString("th-TH", { day: "numeric", month: "short", ...(withYear && { year: "numeric" }) });

export const baht = (amount: number) => `฿${amount.toLocaleString()}`;

export const findSubject = (courseId: number, subjectId: string) => {
  const course = availableCourses.find((item) => item.id === courseId);
  const subject = course?.subjects.find((item) => item.id === subjectId);
  return course && subject ? { course, subject } : null;
};

export const createDemoSubscriptions = (today: Date, cutoffDay: number): DemoSubscription[] => {
  const nextCutoff = cutoffOnOrAfter(today, cutoffDay);
  // วันตัดรอบก่อนหน้า = หมดอายุไปแล้ว
  const lastCutoff = cutoffOnOrAfter(addDays(startOfDay(today), -31), cutoffDay);
  const expired = lastCutoff < startOfDay(today) ? lastCutoff : addDays(startOfDay(today), -5);
  const make = (courseId: number, subjectId: string, paidThrough: Date): DemoSubscription => ({
    key: subscriptionKey(courseId, subjectId),
    courseId,
    subjectId,
    paidThrough,
    cancelled: false,
  });
  return [make(1, "math", nextCutoff), make(1, "science", expired)];
};

export const createDemoPayments = (subscriptions: DemoSubscription[]): DemoPayment[] =>
  subscriptions.flatMap((subscription) => {
    const found = findSubject(subscription.courseId, subscription.subjectId);
    if (!found) return [];
    return [1, 2].map((monthsBack) => {
      const date = new Date(subscription.paidThrough.getFullYear(), subscription.paidThrough.getMonth() - monthsBack, subscription.paidThrough.getDate() - 2);
      return {
        id: `${subscription.key}-${monthsBack}`,
        date,
        subject: found.subject.name,
        course: found.course.name,
        label: "สมาชิกรายเดือน",
        amount: found.subject.price,
        demo: false,
      };
    });
  });
