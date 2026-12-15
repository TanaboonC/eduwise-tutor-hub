import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  MessageCircle,
  Receipt,
  Wallet,
} from "lucide-react";
import { availableCourses, type Course, type CourseSubject } from "@/data/courseCatalog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { splitInstallments } from "@/lib/installments";
import type { QrPaymentRequest } from "./MockQrPayment";

const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const getNextDemoCutoffDate = (day: number, monthsAhead = 0) => {
  const now = new Date();
  const startingMonth = now.getMonth() + monthsAhead;
  const getCutoff = (year: number, month: number) =>
    new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()));
  let cutoff = getCutoff(now.getFullYear(), startingMonth);
  if (cutoff < now) cutoff = getCutoff(now.getFullYear(), startingMonth + 1);
  return toIsoDate(cutoff);
};

type InstallmentStatus = "paid" | "due" | "pending";
type PaymentType = "full" | "installment3" | "installment6";

type Installment = {
  installment: number;
  amount: number;
  status: InstallmentStatus;
  paidDate: string | null;
  dueDate: string;
};

type SubjectPayment = {
  subjectId: CourseSubject["id"];
  paymentType: PaymentType;
  installments: Installment[] | null;
};

type CourseRegistration = {
  id: number;
  courseId: number;
  date: string;
  status: string;
  subjects: SubjectPayment[];
};

const demoPaidDates = ["2026-08-15", "2026-09-15", "2026-10-15", "2026-11-15", "2026-12-15", "2027-01-15"];

const createInstallments = (
  courseId: number,
  subjectId: CourseSubject["id"],
  count: 3 | 6,
  paidCount: number,
  dueInstallment: number,
): Installment[] => {
  const price = availableCourses
    .find((course) => course.id === courseId)
    ?.subjects.find((subject) => subject.id === subjectId)?.price ?? 0;
  const amounts = splitInstallments(price, count);

  return Array.from({ length: count }, (_, index) => {
    const paid = index < paidCount;
    return {
      installment: index + 1,
      amount: amounts[index],
      status: paid ? "paid" : index + 1 === dueInstallment ? "due" : "pending",
      paidDate: paid ? demoPaidDates[index] : null,
      dueDate: paid ? demoPaidDates[index] : getNextDemoCutoffDate(25, Math.max(0, index - paidCount)),
    };
  });
};

const registrationHistory: CourseRegistration[] = [
  {
    id: 1,
    courseId: 1,
    date: "2026-08-15",
    status: "กำลังเรียน",
    subjects: [
      { subjectId: "math", paymentType: "installment3", installments: createInstallments(1, "math", 3, 1, 2) },
      { subjectId: "science", paymentType: "full", installments: null },
      { subjectId: "english", paymentType: "installment6", installments: createInstallments(1, "english", 6, 2, 3) },
    ],
  },
  {
    id: 2,
    courseId: 2,
    date: "2026-09-01",
    status: "กำลังเรียน",
    subjects: [
      { subjectId: "math", paymentType: "full", installments: null },
      { subjectId: "science", paymentType: "installment3", installments: createInstallments(2, "science", 3, 2, 3) },
      { subjectId: "english", paymentType: "installment6", installments: createInstallments(2, "english", 6, 1, 2) },
    ],
  },
];

/** รหัสอ้างอิงของงวด ใช้ร่วมกับการแจ้งเตือนและหน้าชำระเงิน */
export const installmentKey = (courseId: number, subjectId: string, installment: number) =>
  `${courseId}-${subjectId}-${installment}`;

const formatDate = (date: string) => new Date(date).toLocaleDateString("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type RegistrationHistoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPay: (request: QrPaymentRequest) => void;
  /** งวดที่กดชำระแบบจำลองแล้วในรอบการใช้งานนี้ (ไม่ได้บันทึกจริง) */
  paidKeys: string[];
  /** งวดที่ต้องการให้เลือกไว้ทันทีเมื่อเปิดหน้าต่าง เช่น เปิดจากกระดิ่งแจ้งเตือน */
  initialSelection: string[];
};

type CancelSelection = {
  course: Course;
  subject: CourseSubject;
};

export function RegistrationHistoryDialog({ open, onOpenChange, onPay, paidKeys, initialSelection }: RegistrationHistoryDialogProps) {
  const [tab, setTab] = useState("due");
  const [selected, setSelected] = useState<string[]>([]);
  const [cancelSelection, setCancelSelection] = useState<CancelSelection | null>(null);
  const [cancelledSubjects, setCancelledSubjects] = useState<string[]>([]);
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setTab("due");
    setSelected(initialSelection);
  }, [open, initialSelection]);

  const today = toIsoDate(new Date());

  const subjectRows = registrationHistory.flatMap((registration) => {
    const course = availableCourses.find((item) => item.id === registration.courseId);
    if (!course) return [];
    return registration.subjects.flatMap((payment) => {
      const subject = course.subjects.find((item) => item.id === payment.subjectId);
      if (!subject) return [];
      const subjectKey = `${course.id}-${subject.id}`;
      const installments = (payment.installments ?? []).map((installment) => {
        const key = installmentKey(course.id, subject.id, installment.installment);
        const paidInDemo = installment.status !== "paid" && paidKeys.includes(key);
        return {
          ...installment,
          key,
          paidInDemo,
          paid: installment.status === "paid" || paidInDemo,
          paidDate: installment.paidDate ?? (paidInDemo ? today : null),
        };
      });
      const cancelled = cancelledSubjects.includes(subjectKey);
      return [{
        registration,
        course,
        subject,
        payment,
        subjectKey,
        installments,
        cancelled,
        next: installments.find((installment) => !installment.paid),
      }];
    });
  });

  const payable = subjectRows.filter((row) => row.next && !row.cancelled);
  const dueNow = payable.filter((row) => row.next?.status === "due");
  const selectedRows = payable.filter((row) => row.next && selected.includes(row.next.key));
  const selectedTotal = selectedRows.reduce((sum, row) => sum + (row.next?.amount ?? 0), 0);
  const allDueSelected = dueNow.length > 0 && dueNow.every((row) => row.next && selected.includes(row.next.key));

  const historyRows = subjectRows
    .flatMap((row) =>
      row.payment.installments
        ? row.installments
            .filter((installment) => installment.paid && installment.paidDate)
            .map((installment) => ({
              id: installment.key,
              date: installment.paidDate ?? "",
              subject: row.subject.name,
              course: row.course.name,
              label: `งวดที่ ${installment.installment}/${row.installments.length}`,
              amount: installment.amount,
              demo: installment.paidInDemo,
            }))
        : [{
            id: `${row.subjectKey}-full`,
            date: row.registration.date,
            subject: row.subject.name,
            course: row.course.name,
            label: "ชำระเต็มจำนวน",
            amount: row.subject.price,
            demo: false,
          }],
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const toggleSelected = (key: string) =>
    setSelected((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);

  const toggleAllDue = () => {
    const dueKeys = dueNow.map((row) => row.next?.key ?? "");
    setSelected((current) =>
      allDueSelected ? current.filter((key) => !dueKeys.includes(key)) : [...new Set([...current, ...dueKeys])],
    );
  };

  const toggleSubjectDetails = (key: string) => {
    setExpandedSubjects((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
  };

  const handlePaySelected = () => {
    if (!selectedRows.length) return;
    const single = selectedRows.length === 1 ? selectedRows[0] : null;
    onPay({
      id: `pay-${selectedRows.length}-${selectedTotal}`,
      itemIds: selectedRows.map((row) => row.next?.key ?? ""),
      title: single ? `${single.subject.name} งวดที่ ${single.next?.installment}` : `ชำระ ${selectedRows.length} รายการ`,
      detail: single
        ? single.course.name
        : selectedRows.map((row) => `${row.subject.name} งวดที่ ${row.next?.installment}`).join(", "),
      amount: selectedTotal,
    });
  };

  const handleDemoCancelSubject = () => {
    if (!cancelSelection) return;
    const key = `${cancelSelection.course.id}-${cancelSelection.subject.id}`;
    setCancelledSubjects((current) => current.includes(key) ? current : [...current, key]);
    setSelected((current) => current.filter((item) => !item.startsWith(`${key}-`)));
    toast({
      title: "ส่งคำขอยกเลิกรายวิชาตัวอย่างแล้ว",
      description: `${cancelSelection.subject.name} · เรียนได้ถึงวันตัดยอดของเดือนที่ชำระแล้ว จากนั้นระบบจริงจึงปิดสิทธิ์`,
    });
    setCancelSelection(null);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Wallet className="h-5 w-5 text-primary" />
              การชำระเงินของฉัน
            </DialogTitle>
            <DialogDescription>เลือกงวดที่ต้องการชำระ แล้วกดชำระเงินที่สรุปยอดด้านล่าง</DialogDescription>
          </DialogHeader>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-2 sm:w-fit">
              <TabsTrigger value="due" className="gap-1.5">
                <CreditCard className="h-4 w-4" />
                ยอดที่ต้องชำระ
                {payable.length > 0 && (
                  <span className="rounded-full bg-destructive px-1.5 text-[11px] font-bold leading-5 text-destructive-foreground">{payable.length}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1.5">
                <Receipt className="h-4 w-4" />
                ประวัติการชำระเงิน
              </TabsTrigger>
            </TabsList>

            <TabsContent value="due" className="mt-4 space-y-5">
              {!!dueNow.length && (
                <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                    <div>
                      <p className="font-bold text-destructive">มี {dueNow.length} รายวิชาถึงรอบชำระ</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">ติ๊กเลือกงวดที่ต้องการชำระเพื่อต่อคอร์สเรียน หรือยกเลิกเฉพาะรายวิชาที่ไม่เรียนต่อ</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="shrink-0 bg-card" onClick={toggleAllDue}>
                    {allDueSelected ? "ยกเลิกการเลือกทั้งหมด" : "เลือกทุกรายการที่ถึงรอบชำระ"}
                  </Button>
                </div>
              )}

              {registrationHistory.map((registration) => {
                const course = availableCourses.find((item) => item.id === registration.courseId);
                if (!course) return null;
                return (
                  <section key={registration.id} aria-label={course.name} className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                    <div className="flex flex-col gap-2 border-b border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="flex items-center gap-2 font-bold text-foreground"><BookOpen className="h-5 w-5 text-primary" />{course.name}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">ลงทะเบียน: {formatDate(registration.date)}</p>
                      </div>
                      <span className="inline-flex w-fit items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success"><CheckCircle className="h-3 w-3" />{registration.status}</span>
                    </div>

                    <div className="space-y-3 p-4">
                      {subjectRows.filter((row) => row.registration.id === registration.id).map((row) => {
                        const { subject, payment, subjectKey, installments, next, cancelled } = row;
                        const paidCount = installments.filter((installment) => installment.paid).length;
                        const isExpanded = expandedSubjects.includes(subjectKey);
                        const isSelected = !!next && selected.includes(next.key);
                        const isDue = next?.status === "due";
                        const checkboxId = `pay-${next?.key}`;

                        return (
                          <article key={subjectKey} aria-label={subject.name} className="rounded-xl border border-border p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="text-lg font-bold text-foreground">{subject.name}</h4>
                                <span className={`mt-1.5 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${payment.paymentType === "full" ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}>
                                  {payment.paymentType === "full" ? <><CheckCircle className="h-3 w-3" />ชำระเต็มจำนวน</> : <><Calendar className="h-3 w-3" />ผ่อนชำระ {installments.length} งวด</>}
                                </span>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <p className="text-xs text-muted-foreground">ราคารายวิชา</p>
                                <p className="text-xl font-bold leading-none text-foreground">฿{subject.price.toLocaleString()}</p>
                                {next && !cancelled && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="-mr-2 mt-1 h-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setCancelSelection({ course: row.course, subject })}
                                  >
                                    ยกเลิกรายวิชานี้
                                  </Button>
                                )}
                              </div>
                            </div>

                            {cancelled ? (
                              <div className="mt-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-muted-foreground">ส่งคำขอยกเลิกรายวิชานี้แล้ว เรียนได้ถึงวันตัดยอดของเดือนที่ชำระไว้</div>
                            ) : next ? (
                              <label
                                htmlFor={checkboxId}
                                className={`mt-3 flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-colors sm:p-4 ${isSelected ? "border-primary bg-primary/10" : isDue ? "border-destructive/30 bg-destructive/5 hover:border-destructive/50" : "border-border bg-muted/20 hover:border-primary/40"}`}
                              >
                                <Checkbox
                                  id={checkboxId}
                                  checked={isSelected}
                                  onCheckedChange={() => toggleSelected(next.key)}
                                  aria-label={`เลือกชำระ ${subject.name} งวดที่ ${next.installment} ${row.course.name}`}
                                  className="h-5 w-5"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                                    งวดที่ {next.installment}/{installments.length}
                                    {isDue ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive"><AlertTriangle className="h-3 w-3" />ถึงรอบชำระ</span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"><Clock className="h-3 w-3" />งวดถัดไป ชำระล่วงหน้าได้</span>
                                    )}
                                  </p>
                                  <p className={`mt-1 text-sm ${isDue ? "text-destructive" : "text-muted-foreground"}`}>รับชำระวันสุดท้าย: {formatDate(next.dueDate)}</p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <p className={`text-lg font-bold ${isDue ? "text-destructive" : "text-foreground"}`}>฿{next.amount.toLocaleString()}</p>
                                  <p className="text-xs text-muted-foreground">{isSelected ? "เลือกแล้ว" : "แตะเพื่อเลือกชำระ"}</p>
                                </div>
                              </label>
                            ) : (
                              <div className="mt-3 flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm font-medium text-success"><CheckCircle className="h-4 w-4" />ชำระครบแล้ว ไม่มียอดค้างชำระ</div>
                            )}

                            {payment.installments && (
                              <div className="mt-2">
                                <Button variant="ghost" size="sm" className="w-full justify-between text-muted-foreground" onClick={() => toggleSubjectDetails(subjectKey)} aria-expanded={isExpanded}>
                                  {isExpanded ? "ซ่อนรายละเอียดการผ่อนชำระ" : "ดูรายละเอียดการผ่อนชำระ"}
                                  {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                </Button>
                                {isExpanded && (
                                  <div className="mt-2 overflow-x-auto rounded-lg border border-border">
                                    <div className="min-w-[520px]">
                                      <div className="grid grid-cols-4 bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground"><span>งวดที่</span><span>วันรับชำระวันสุดท้าย</span><span>สถานะ</span><span className="text-right">จำนวนเงิน</span></div>
                                      {installments.map((installment) => {
                                        const rowDue = !installment.paid && installment.status === "due";
                                        return (
                                          <div key={installment.installment} data-testid="installment-row" className={`grid grid-cols-4 items-center border-t border-border px-3 py-2.5 text-sm ${rowDue ? "bg-destructive/10" : installment.paid ? "bg-success/5" : ""}`}>
                                            <span className="font-medium text-foreground">งวดที่ {installment.installment}</span>
                                            <span className="text-xs text-muted-foreground">{formatDate(installment.dueDate)}</span>
                                            <span>
                                              {installment.paid ? <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-2 py-0.5 text-xs text-success"><CheckCircle className="h-3 w-3" />ชำระแล้ว</span> : rowDue ? <span className="inline-flex items-center gap-1 rounded-full bg-destructive/20 px-2 py-0.5 text-xs text-destructive"><AlertTriangle className="h-3 w-3" />ถึงรอบชำระ</span> : <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" />รอชำระ</span>}
                                            </span>
                                            <span className={`text-right font-medium ${rowDue ? "text-destructive" : installment.paid ? "text-success" : "text-foreground"}`}>฿{installment.amount.toLocaleString()}</span>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t border-border bg-muted/30 px-3 py-3">
                                        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground"><span>ความคืบหน้าการชำระ</span><span>{paidCount}/{installments.length} งวด</span></div>
                                        <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-success transition-all" style={{ width: `${(paidCount / installments.length) * 100}%` }} /></div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              <div className="flex items-start gap-3 rounded-xl border border-info/30 bg-info/10 p-4">
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-info" />
                <div><p className="font-semibold text-foreground">หากไม่สามารถชำระได้ภายในวันที่กำหนด</p><p className="mt-1 text-sm text-muted-foreground">กรุณาติดต่อ Mentor ผ่าน LINE เพื่อแจ้งปัญหาและขอความช่วยเหลือก่อนพ้นวันรับชำระวันสุดท้าย</p></div>
              </div>
              <p className="text-xs text-muted-foreground">ข้อมูลในหน้าต่างนี้เป็นตัวอย่างสำหรับต้นแบบ ยังไม่มีการบันทึกหรือเรียกเก็บเงินจริง</p>

              <div data-testid="payment-summary" className="sticky -bottom-6 -mx-6 -mb-6 border-t border-border bg-card px-6 py-4 shadow-[0_-8px_24px_-12px_hsl(var(--foreground)/0.25)]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">สรุปยอดชำระ</p>
                    {selectedRows.length ? (
                      <ul className="mt-1 hidden space-y-0.5 text-sm text-muted-foreground sm:block">
                        {selectedRows.map((row) => (
                          <li key={row.next?.key} className="flex justify-between gap-4">
                            <span className="truncate">{row.subject.name} งวดที่ {row.next?.installment} · {row.course.name}</span>
                            <span className="shrink-0 font-medium text-foreground">฿{row.next?.amount.toLocaleString()}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-muted-foreground">ยังไม่ได้เลือกรายการ ติ๊กเลือกงวดที่ต้องการชำระด้านบน</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-xs text-muted-foreground">ยอดรวม {selectedRows.length} รายการ</p>
                      <p data-testid="selected-total" className="text-2xl font-bold text-foreground">฿{selectedTotal.toLocaleString()}</p>
                    </div>
                    <Button size="lg" disabled={!selectedRows.length} onClick={handlePaySelected}>
                      <CreditCard className="mr-2 h-4 w-4" />ชำระเงิน
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="history" className="mt-4 space-y-3">
              <p className="text-sm text-muted-foreground">รายการที่ชำระแล้วทั้งหมด เรียงจากล่าสุด</p>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                {historyRows.map((item) => (
                  <li key={item.id} data-testid="history-row" className="flex items-center gap-3 p-3 sm:p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"><CheckCircle className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">
                        {item.subject} · {item.label}
                        {item.demo && <span className="ml-2 rounded-full bg-warning/20 px-2 py-0.5 text-[11px] font-medium text-foreground">จำลอง</span>}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{item.course} · ชำระเมื่อ {formatDate(item.date)}</p>
                    </div>
                    <p className="shrink-0 font-bold text-success">฿{item.amount.toLocaleString()}</p>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">ข้อมูลเป็นตัวอย่างสำหรับต้นแบบ รายการที่มีป้าย “จำลอง” คือรายการที่ทดลองกดชำระในรอบนี้และยังไม่ถูกบันทึกจริง</p>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelSelection} onOpenChange={(nextOpen) => !nextOpen && setCancelSelection(null)}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>ยืนยันยกเลิกรายวิชานี้</DialogTitle>
            <DialogDescription>การยกเลิกจะมีผลหลังวันตัดยอดของเดือนที่ชำระไว้</DialogDescription>
          </DialogHeader>
          {cancelSelection && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border p-4"><p className="font-semibold text-foreground">{cancelSelection.subject.name}</p><p className="mt-1 text-sm text-muted-foreground">{cancelSelection.course.name}</p></div>
              <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-muted-foreground">ระหว่างรอบเดือนที่ชำระไว้ยังเรียนได้ตามปกติ เมื่อเลยวันตัดยอดแล้วระบบจริงจะปิดสิทธิ์รายวิชานี้ (ตัวอย่างนี้ยังไม่เปลี่ยนสิทธิ์เรียนจริง)</div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelSelection(null)}>กลับ</Button>
            <Button variant="destructive" onClick={handleDemoCancelSubject}>ยืนยันยกเลิกรายวิชานี้</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
