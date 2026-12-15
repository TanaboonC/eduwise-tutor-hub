import { buildSchedule, splitInstallments, type PlanItem } from "./installments";

const ymd = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

describe("แบ่งงวดผ่อนชำระ", () => {
  it("เศษจากการหารรวมอยู่ในงวดแรก และยอดรวมเท่าราคา", () => {
    expect(splitInstallments(5000, 3)).toEqual([1668, 1666, 1666]);
    expect(splitInstallments(5000, 6)).toEqual([835, 833, 833, 833, 833, 833]);
    expect(splitInstallments(6000, 3)).toEqual([2000, 2000, 2000]);
    expect(splitInstallments(23000, 1)).toEqual([23000]);
  });

  it("ผ่อนแยกรายวิชา 4 วิชา 3 งวด ได้ 7,668 / 7,666 / 7,666", () => {
    const items: PlanItem[] = [5000, 6000, 6000, 6000].map((price, index) => ({
      key: String(index),
      label: String(index),
      price,
      count: 3,
    }));
    const schedule = buildSchedule(items, new Date(2026, 11, 15));
    expect(schedule.map((row) => row.amount)).toEqual([7668, 7666, 7666]);
  });

  it("งวดแรกชำระวันนี้ งวดถัดไปครบกำหนดวันที่ 15 และรับชำระถึงวันที่ 25", () => {
    const schedule = buildSchedule([{ key: "a", label: "a", price: 6000, count: 3 }], new Date(2026, 11, 15));
    expect(ymd(schedule[0].dueDate)).toBe("2026-12-15");
    expect(schedule[0].cutoffDate).toBeNull();
    expect(ymd(schedule[1].dueDate)).toBe("2027-01-15");
    expect(ymd(schedule[1].cutoffDate!)).toBe("2027-01-25");
    expect(ymd(schedule[2].dueDate)).toBe("2027-02-15");
  });

  it("สมัครก่อนวันที่ 15 งวดที่ 2 ครบกำหนดในเดือนเดียวกัน", () => {
    const schedule = buildSchedule([{ key: "a", label: "a", price: 6000, count: 3 }], new Date(2026, 11, 3));
    expect(ymd(schedule[1].dueDate)).toBe("2026-12-15");
  });

  it("วิชาที่จ่ายเต็มรวมอยู่ในงวดแรกเท่านั้น เมื่อผสมกับวิชาที่ผ่อน", () => {
    const schedule = buildSchedule(
      [
        { key: "full", label: "full", price: 5000, count: 1 },
        { key: "six", label: "six", price: 6000, count: 6 },
      ],
      new Date(2026, 11, 15),
    );
    expect(schedule).toHaveLength(6);
    expect(schedule[0].amount).toBe(6000);
    expect(schedule[1].amount).toBe(1000);
    expect(schedule.reduce((sum, row) => sum + row.amount, 0)).toBe(11000);
  });
});
