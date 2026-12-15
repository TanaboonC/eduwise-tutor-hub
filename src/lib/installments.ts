export type PlanCount = 1 | 3 | 6;

/** งวดครบกำหนดทุกวันที่ 15 และรับชำระได้ถึงวันที่ 25 (ค่าตัวอย่างของต้นแบบ) */
export const DUE_DAY = 15;
export const CUTOFF_DAY = 25;

/** ยอดงวดปกติ (ปัดลง) เศษที่เหลือรวมไว้ในงวดแรก */
export const regularInstallment = (price: number, count: number) => Math.floor(price / count);

export const splitInstallments = (price: number, count: number): number[] => {
  const regular = regularInstallment(price, count);
  return Array.from({ length: count }, (_, index) => (index === 0 ? price - regular * (count - 1) : regular));
};

export type PlanItem = { key: string; label: string; price: number; count: PlanCount };

export type ScheduleRow = {
  installment: number;
  amount: number;
  parts: Array<{ key: string; label: string; amount: number }>;
  dueDate: Date;
  /** null = งวดแรก ชำระทันที */
  cutoffDate: Date | null;
};

/** งวดแรกชำระวันนี้ งวดถัดไปครบกำหนดวันที่ 15 ของเดือนถัด ๆ ไป และชำระได้ถึงวันที่ 25 ของเดือนเดียวกัน */
export const buildSchedule = (items: PlanItem[], today: Date): ScheduleRow[] => {
  const rowCount = items.reduce((max, item) => Math.max(max, item.count), 0);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const firstOffset = start.getDate() < DUE_DAY ? 0 : 1;

  return Array.from({ length: rowCount }, (_, index) => {
    const parts = items
      .filter((item) => index < item.count)
      .map((item) => ({ key: item.key, label: item.label, amount: splitInstallments(item.price, item.count)[index] }));
    const month = start.getMonth() + firstOffset + index - 1;
    return {
      installment: index + 1,
      amount: parts.reduce((sum, part) => sum + part.amount, 0),
      parts,
      dueDate: index === 0 ? start : new Date(start.getFullYear(), month, DUE_DAY),
      cutoffDate: index === 0 ? null : new Date(start.getFullYear(), month, CUTOFF_DAY),
    };
  });
};
