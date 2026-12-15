import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  History,
  MessageCircle,
} from "lucide-react";
import { availableCourses, type Course, type CourseSubject } from "@/data/courseCatalog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { splitInstallments } from "@/lib/installments";
import type { QrPaymentRequest } from "./MockQrPayment";

const getNextDemoCutoffDate = (day: number, monthsAhead = 0) => {
  const now = new Date();
  const startingMonth = now.getMonth() + monthsAhead;
  const getCutoff = (year: number, month: number) =>
    new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()));
  let cutoff = getCutoff(now.getFullYear(), startingMonth);
  if (cutoff < now) cutoff = getCutoff(now.getFullYear(), startingMonth + 1);
  return `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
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

const getPaidAmount = (payment: SubjectPayment, fullPrice: number) =>
  payment.installments
    ? payment.installments.filter((installment) => installment.status === "paid").reduce((sum, installment) => sum + installment.amount, 0)
    : fullPrice;

const paymentRows = registrationHistory.flatMap((registration) => {
  const course = availableCourses.find((item) => item.id === registration.courseId);
  if (!course) return [];
  return registration.subjects.flatMap((payment) => {
    const subject = course.subjects.find((item) => item.id === payment.subjectId);
    if (!subject) return [];
    return (payment.installments ?? []).map((installment) => ({ course, subject, installment }));
  });
});

const paidPayments = paymentRows
  .filter((row) => row.installment.status === "paid" && row.installment.paidDate)
  .sort((a, b) => (b.installment.paidDate ?? "").localeCompare(a.installment.paidDate ?? ""));
const latestPayment = paidPayments[0];
const duePayments = paymentRows.filter((row) => row.installment.status === "due");
const nextDuePayment = [...duePayments].sort((a, b) => a.installment.dueDate.localeCompare(b.installment.dueDate))[0];
const dueTotal = duePayments.reduce((sum, row) => sum + row.installment.amount, 0);

const formatDate = (date: string) => new Date(date).toLocaleDateString("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

type RegistrationHistoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPay: (request: QrPaymentRequest) => void;
};

type CancelSelection = {
  course: Course;
  subject: CourseSubject;
};

export function RegistrationHistoryDialog({ open, onOpenChange, onPay }: RegistrationHistoryDialogProps) {
  const [cancelSelection, setCancelSelection] = useState<CancelSelection | null>(null);
  const [cancelledSubjects, setCancelledSubjects] = useState<string[]>([]);
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>([]);

  const toggleSubjectDetails = (key: string) => {
    setExpandedSubjects((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
  };

  const handleDemoCancelSubject = () => {
    if (!cancelSelection) return;
    const key = `${cancelSelection.course.id}-${cancelSelection.subject.id}`;
    setCancelledSubjects((current) => current.includes(key) ? current : [...current, key]);
    toast({
      title: "ส่งคำขอยกเลิกรายวิชาตัวอย่างแล้ว",
      description: `${cancelSelection.subject.name} · เรียนได้ถึงวันตัดยอดของเดือนที่ชำระแล้ว จากนั้นระบบจริงจึงปิดสิทธิ์`,
    });
    setCancelSelection(null);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <History className="h-5 w-5 text-primary" />
              ดูการชำระเงินของฉัน
            </DialogTitle>
            <DialogDescription>ตรวจสอบยอดชำระล่าสุด ยอดค้าง และรายการผ่อนแยกตามคอร์สและรายวิชา</DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-xs text-muted-foreground">ยอดชำระล่าสุด</p>
              <p className="mt-1 text-2xl font-bold text-success">฿{latestPayment?.installment.amount.toLocaleString() ?? "0"}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {latestPayment ? `${latestPayment.subject.name} · ${formatDate(latestPayment.installment.paidDate ?? "")}` : "ยังไม่มีรายการชำระ"}
              </p>
            </div>
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4">
              <p className="text-xs text-muted-foreground">ยอดที่ต้องชำระล่าสุด</p>
              <p className="mt-1 text-2xl font-bold text-destructive">฿{dueTotal.toLocaleString()}</p>
              <p className="mt-1 text-xs text-muted-foreground">รวม {duePayments.length} รายวิชาที่ถึงรอบชำระ</p>
            </div>
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">
              <p className="text-xs text-muted-foreground">วันรับชำระวันสุดท้ายที่ใกล้ที่สุด</p>
              <p className="mt-2 font-bold text-foreground">{nextDuePayment ? formatDate(nextDuePayment.installment.dueDate) : "ไม่มีงวดค้างชำระ"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{nextDuePayment ? `${nextDuePayment.subject.name} · งวดที่ ${nextDuePayment.installment.installment}` : "ชำระครบตามกำหนดแล้ว"}</p>
            </div>
          </div>

          {!!duePayments.length && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-destructive/20 p-2"><Bell className="h-5 w-5 text-destructive" /></div>
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-2 font-bold text-destructive"><AlertTriangle className="h-4 w-4" />แจ้งเตือน: ใกล้ถึงวันรับชำระวันสุดท้าย</h3>
                  <p className="mt-1 text-sm text-muted-foreground">เลือกชำระเงินเพื่อต่อคอร์สเรียน หรือยกเลิกเฉพาะรายวิชาที่ไม่ต้องการเรียนต่อ</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-5">
            {registrationHistory.map((registration) => {
              const course = availableCourses.find((item) => item.id === registration.courseId);
              if (!course) return null;
              return (
                <section key={registration.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                  <div className="flex flex-col gap-2 border-b border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="flex items-center gap-2 font-bold text-foreground"><BookOpen className="h-5 w-5 text-primary" />{course.name}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">ลงทะเบียน: {formatDate(registration.date)}</p>
                    </div>
                    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success"><CheckCircle className="h-3 w-3" />{registration.status}</span>
                  </div>

                  <div className="space-y-4 p-4 sm:p-5">
                    {registration.subjects.map((payment) => {
                      const subject = course.subjects.find((item) => item.id === payment.subjectId);
                      if (!subject) return null;
                      const key = `${course.id}-${subject.id}`;
                      const paidInstallments = payment.installments?.filter((installment) => installment.status === "paid") ?? [];
                      const latestSubjectPayment = paidInstallments[paidInstallments.length - 1];
                      const nextInstallment = payment.installments?.find((installment) => installment.status === "due")
                        ?? payment.installments?.find((installment) => installment.status === "pending");
                      const totalPaid = getPaidAmount(payment, subject.price);
                      const remainingAmount = subject.price - totalPaid;
                      const isCancelled = cancelledSubjects.includes(key);
                      const isExpanded = expandedSubjects.includes(key);

                      return (
                        <article key={key} className="rounded-xl border border-border p-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <h4 className="text-lg font-bold text-foreground">{subject.name}</h4>
                              <p className="mt-1 text-xs text-muted-foreground">{course.name}</p>
                            </div>
                            <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${payment.paymentType === "full" ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}>
                              {payment.paymentType === "full" ? <><CheckCircle className="h-3 w-3" />ชำระเต็มจำนวน</> : <><Calendar className="h-3 w-3" />ผ่อนชำระ {payment.installments?.length} งวด</>}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <div className="rounded-lg bg-muted/30 p-3"><p className="text-xs text-muted-foreground">ราคารายวิชา</p><p className="mt-1 font-bold text-foreground">฿{subject.price.toLocaleString()}</p></div>
                            <div className="rounded-lg bg-success/10 p-3"><p className="text-xs text-muted-foreground">ชำระแล้ว</p><p className="mt-1 font-bold text-success">฿{totalPaid.toLocaleString()}</p></div>
                            <div className={`rounded-lg p-3 ${remainingAmount > 0 ? "bg-destructive/10" : "bg-success/10"}`}><p className="text-xs text-muted-foreground">ยอดค้างชำระ</p><p className={`mt-1 font-bold ${remainingAmount > 0 ? "text-destructive" : "text-success"}`}>฿{remainingAmount.toLocaleString()}</p></div>
                            <div className="rounded-lg bg-muted/30 p-3">
                              <p className="text-xs text-muted-foreground">ยอดชำระล่าสุด</p>
                              <p className="mt-1 font-bold text-foreground">฿{(latestSubjectPayment?.amount ?? subject.price).toLocaleString()}</p>
                              <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDate(latestSubjectPayment?.paidDate ?? registration.date)}</p>
                            </div>
                          </div>

                          {isCancelled ? (
                            <div className="mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-muted-foreground">ส่งคำขอยกเลิกรายวิชานี้แล้ว เรียนได้ถึงวันตัดยอดของเดือนที่ชำระไว้</div>
                          ) : nextInstallment ? (
                            <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                  <p className="text-sm font-semibold text-foreground">งวดที่ {nextInstallment.installment} · <span className="text-destructive">฿{nextInstallment.amount.toLocaleString()}</span></p>
                                  <p className="mt-1 text-sm text-destructive">รับชำระวันสุดท้าย: {formatDate(nextInstallment.dueDate)}</p>
                                </div>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                  <Button size="sm" variant="outline" onClick={() => setCancelSelection({ course, subject })}>ยกเลิกรายวิชานี้</Button>
                                  <Button size="sm" onClick={() => onPay({ id: `${key}-${nextInstallment.installment}`, title: `${subject.name} งวดที่ ${nextInstallment.installment}`, detail: course.name, amount: nextInstallment.amount })}>
                                    <CreditCard className="mr-1.5 h-3.5 w-3.5" />ชำระเงินเพื่อต่อคอร์สเรียน
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-4 flex items-center gap-2 rounded-lg bg-success/10 p-3"><CheckCircle className="h-5 w-5 text-success" /><div><p className="font-medium text-success">ชำระเต็มจำนวนเรียบร้อย</p><p className="text-xs text-muted-foreground">ไม่มียอดค้างชำระ</p></div></div>
                          )}

                          {payment.installments && (
                            <div className="mt-4">
                              <Button variant="ghost" size="sm" className="w-full justify-between" onClick={() => toggleSubjectDetails(key)} aria-expanded={isExpanded}>
                                {isExpanded ? "ซ่อนรายละเอียดการผ่อนชำระ" : "ดูรายละเอียดการผ่อนชำระ"}
                                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </Button>
                              {isExpanded && (
                                <div className="mt-2 overflow-x-auto rounded-lg border border-border">
                                  <div className="min-w-[520px]">
                                    <div className="grid grid-cols-4 bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground"><span>งวดที่</span><span>วันรับชำระวันสุดท้าย</span><span>สถานะ</span><span className="text-right">จำนวนเงิน</span></div>
                                    {payment.installments.map((installment) => (
                                      <div key={installment.installment} className={`grid grid-cols-4 items-center border-t border-border px-3 py-2.5 text-sm ${installment.status === "due" ? "bg-destructive/10" : installment.status === "paid" ? "bg-success/5" : ""}`}>
                                        <span className="font-medium text-foreground">งวดที่ {installment.installment}</span>
                                        <span className="text-xs text-muted-foreground">{formatDate(installment.dueDate)}</span>
                                        <span>
                                          {installment.status === "paid" ? <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-2 py-0.5 text-xs text-success"><CheckCircle className="h-3 w-3" />ชำระแล้ว</span> : installment.status === "due" ? <span className="inline-flex items-center gap-1 rounded-full bg-destructive/20 px-2 py-0.5 text-xs text-destructive"><AlertTriangle className="h-3 w-3" />ถึงรอบชำระ</span> : <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" />รอชำระ</span>}
                                        </span>
                                        <span className={`text-right font-medium ${installment.status === "due" ? "text-destructive" : installment.status === "paid" ? "text-success" : "text-foreground"}`}>฿{installment.amount.toLocaleString()}</span>
                                      </div>
                                    ))}
                                    <div className="border-t border-border bg-muted/30 px-3 py-3">
                                      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground"><span>ความคืบหน้าการชำระ</span><span>{paidInstallments.length}/{payment.installments.length} งวด</span></div>
                                      <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-success transition-all" style={{ width: `${(paidInstallments.length / payment.installments.length) * 100}%` }} /></div>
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
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-info/30 bg-info/10 p-4">
            <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-info" />
            <div><p className="font-semibold text-foreground">หากไม่สามารถชำระได้ภายในวันที่กำหนด</p><p className="mt-1 text-sm text-muted-foreground">กรุณาติดต่อ Mentor ผ่าน LINE เพื่อแจ้งปัญหาและขอความช่วยเหลือก่อนพ้นวันรับชำระวันสุดท้าย</p></div>
          </div>
          <p className="text-xs text-muted-foreground">ข้อมูลในหน้าต่างนี้เป็นตัวอย่างสำหรับต้นแบบ ยังไม่มีการบันทึกหรือเรียกเก็บเงินจริง</p>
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
