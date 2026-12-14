import { useState } from "react";
import { AlertTriangle, Bell, BookOpen, Calendar, CheckCircle, Clock, CreditCard, History } from "lucide-react";
import { availableCourses, type Course } from "@/data/courseCatalog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/hooks/use-toast";

const getNextDemoCutoffDate = (day: number, monthsAhead = 0) => {
  const now = new Date();
  const startingMonth = now.getMonth() + monthsAhead;
  const getCutoff = (year: number, month: number) =>
    new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()));
  let cutoff = getCutoff(now.getFullYear(), startingMonth);
  if (cutoff < now) cutoff = getCutoff(now.getFullYear(), startingMonth + 1);
  return `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
};

const demoCutoffDate = getNextDemoCutoffDate(25);

const registrationHistory = [
  {
    id: 1,
    course: "ตะลุยโจทย์ปัญหา ม.4",
    date: "2023-08-15",
    status: "กำลังเรียน",
    amount: 15000,
    paymentType: "full" as const,
    totalPaid: 15000,
    installments: null,
  },
  {
    id: 2,
    course: "ติวเข้มเนื้อหา ม.4",
    date: "2023-08-15",
    status: "กำลังเรียน",
    amount: 18000,
    paymentType: "installment3" as const,
    totalPaid: 12000,
    installments: [
      { installment: 1, amount: 6000, status: "paid", paidDate: "2023-08-15", dueDate: "2023-08-15" },
      { installment: 2, amount: 6000, status: "paid", paidDate: "2023-09-15", dueDate: "2023-09-15" },
      { installment: 3, amount: 6000, status: "due", paidDate: null, dueDate: demoCutoffDate },
    ],
  },
  {
    id: 3,
    course: "ตะลุยโจทย์ปัญหา ม.4",
    date: "2023-08-20",
    status: "กำลังเรียน",
    amount: 15000,
    paymentType: "installment6" as const,
    totalPaid: 5000,
    installments: [
      { installment: 1, amount: 2500, status: "paid", paidDate: "2023-08-20", dueDate: "2023-08-20" },
      { installment: 2, amount: 2500, status: "paid", paidDate: "2023-09-20", dueDate: "2023-09-20" },
      { installment: 3, amount: 2500, status: "pending", paidDate: null, dueDate: demoCutoffDate },
      { installment: 4, amount: 2500, status: "pending", paidDate: null, dueDate: getNextDemoCutoffDate(25, 1) },
      { installment: 5, amount: 2500, status: "pending", paidDate: null, dueDate: getNextDemoCutoffDate(25, 2) },
      { installment: 6, amount: 2500, status: "pending", paidDate: null, dueDate: getNextDemoCutoffDate(25, 3) },
    ],
  },
  {
    id: 4,
    course: "ติวเข้มเนื้อหา ม.4",
    date: "2023-09-01",
    status: "กำลังเรียน",
    amount: 18000,
    paymentType: "full" as const,
    totalPaid: 18000,
    installments: null,
  },
];

type RegistrationHistoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RegistrationHistoryDialog({ open, onOpenChange }: RegistrationHistoryDialogProps) {
  const [cancelCourse, setCancelCourse] = useState<Course | null>(null);
  const [cancelSubjectId, setCancelSubjectId] = useState("");
  const [cancelledSubjects, setCancelledSubjects] = useState<string[]>([]);

  const openCancelSubjectDialog = (courseName: string) => {
    const course = availableCourses.find((item) => item.name === courseName);
    if (!course) return;
    setCancelCourse(course);
    setCancelSubjectId(course.subjects.find((subject) => !cancelledSubjects.includes(`${course.id}-${subject.id}`))?.id ?? "");
  };

  const handleDemoCancelSubject = () => {
    if (!cancelCourse || !cancelSubjectId) return;
    const subject = cancelCourse.subjects.find((item) => item.id === cancelSubjectId);
    const key = `${cancelCourse.id}-${cancelSubjectId}`;
    setCancelledSubjects((current) => current.includes(key) ? current : [...current, key]);
    toast({
      title: "ส่งคำขอยกเลิกรายวิชาตัวอย่างแล้ว",
      description: `${subject?.name} · เรียนได้ถึงวันตัดยอดของเดือนที่ชำระแล้ว จากนั้นระบบจริงจึงปิดสิทธิ์`,
    });
    setCancelCourse(null);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <History className="h-5 w-5 text-primary" />
              ประวัติการลงทะเบียนและชำระเงิน
            </DialogTitle>
            <DialogDescription>ตรวจสอบคอร์สที่ลงทะเบียน ยอดชำระ และรายละเอียดทุกงวด</DialogDescription>
          </DialogHeader>

          {registrationHistory.some((item) => item.installments?.some((inst) => inst.status === "due")) && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-destructive/20 p-2"><Bell className="h-5 w-5 text-destructive" /></div>
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-2 font-bold text-destructive"><AlertTriangle className="h-4 w-4" />แจ้งเตือน: ใกล้ถึงกำหนดชำระ</h3>
                  <div className="mt-3 space-y-2">
                    {registrationHistory.filter((item) => item.installments?.some((inst) => inst.status === "due")).map((item) => {
                      const dueInstallment = item.installments?.find((inst) => inst.status === "due");
                      const enrolledCourse = availableCourses.find((course) => course.name === item.course);
                      const allCancellationRequestsSent = !!enrolledCourse?.subjects.length && enrolledCourse.subjects.every((subject) => cancelledSubjects.includes(`${enrolledCourse.id}-${subject.id}`));
                      return (
                        <div key={item.id} className="rounded-lg border border-destructive/20 bg-card/70 p-3">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="font-medium text-foreground">{item.course}</p>
                              <p className="text-sm text-destructive">งวดที่ {dueInstallment?.installment} · ครบกำหนด {new Date(dueInstallment?.dueDate || "").toLocaleDateString("th-TH")}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                              <p className="mr-1 text-lg font-bold text-destructive">฿{dueInstallment?.amount.toLocaleString()}</p>
                              <Button size="sm" variant="destructive" onClick={() => toast({ title: "การชำระยังเป็นตัวอย่าง", description: "ระบบชำระเงินยังไม่สร้างรายการชำระเงินจริงในต้นแบบนี้" })}>
                                <CreditCard className="mr-1 h-3 w-3" />ชำระงวดนี้ (ต้นแบบ)
                              </Button>
                              <Button size="sm" variant="outline" disabled={allCancellationRequestsSent} onClick={() => openCancelSubjectDialog(item.course)}>
                                {allCancellationRequestsSent ? "ส่งคำขอยกเลิกครบแล้ว" : cancelledSubjects.some((key) => key.startsWith(`${enrolledCourse?.id ?? ""}-`)) ? "ยกเลิกรายวิชาอื่น" : "ยกเลิกรายวิชา"}
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="border-b border-border bg-muted/30 p-4">
              <h3 className="flex items-center gap-2 font-bold text-foreground"><BookOpen className="h-5 w-5 text-primary" />รายการลงทะเบียนทั้งหมด</h3>
            </div>
            <div className="divide-y divide-border">
              {registrationHistory.map((item) => {
                const remainingAmount = item.amount - item.totalPaid;
                const paidInstallments = item.installments?.filter((inst) => inst.status === "paid").length || 0;
                const totalInstallments = item.installments?.length || 0;
                const hasDuePayment = item.installments?.some((inst) => inst.status === "due");
                return (
                  <article key={item.id} className={`p-4 sm:p-5 ${hasDuePayment ? "bg-destructive/5" : ""}`}>
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h4 className="font-bold text-foreground">{item.course}</h4>
                        <p className="mt-1 text-sm text-muted-foreground">ลงทะเบียน: {new Date(item.date).toLocaleDateString("th-TH")}</p>
                      </div>
                      <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${item.paymentType === "full" ? "bg-success/10 text-success" : "bg-info/10 text-info"}`}>
                        {item.paymentType === "full" ? <><CheckCircle className="h-3 w-3" />ชำระเต็มจำนวน</> : <><Calendar className="h-3 w-3" />ผ่อนชำระ {totalInstallments} งวด</>}
                      </span>
                    </div>

                    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                      <div className="rounded-lg bg-muted/30 p-3"><p className="text-xs text-muted-foreground">ราคาคอร์ส</p><p className="mt-1 font-bold text-foreground">฿{item.amount.toLocaleString()}</p></div>
                      <div className="rounded-lg bg-success/10 p-3"><p className="text-xs text-muted-foreground">ชำระแล้ว</p><p className="mt-1 font-bold text-success">฿{item.totalPaid.toLocaleString()}</p></div>
                      <div className={`rounded-lg p-3 ${remainingAmount > 0 ? "bg-destructive/10" : "bg-success/10"}`}><p className="text-xs text-muted-foreground">ยอดค้างชำระ</p><p className={`mt-1 font-bold ${remainingAmount > 0 ? "text-destructive" : "text-success"}`}>฿{remainingAmount.toLocaleString()}</p></div>
                      <div className="rounded-lg bg-muted/30 p-3"><p className="text-xs text-muted-foreground">สถานะ</p><span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-success"><CheckCircle className="h-3 w-3" />{item.status}</span></div>
                    </div>

                    {item.installments && (
                      <div className="overflow-x-auto rounded-lg border border-border">
                        <div className="min-w-[520px]">
                          <div className="grid grid-cols-4 bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground"><span>งวดที่</span><span>กำหนดชำระ</span><span>สถานะ</span><span className="text-right">จำนวนเงิน</span></div>
                          {item.installments.map((inst) => (
                            <div key={inst.installment} className={`grid grid-cols-4 items-center border-t border-border px-3 py-2.5 text-sm ${inst.status === "due" ? "bg-destructive/10" : inst.status === "paid" ? "bg-success/5" : ""}`}>
                              <span className="font-medium text-foreground">งวดที่ {inst.installment}</span>
                              <span className="text-xs text-muted-foreground">{new Date(inst.dueDate).toLocaleDateString("th-TH")}</span>
                              <span>
                                {inst.status === "paid" ? <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-2 py-0.5 text-xs text-success"><CheckCircle className="h-3 w-3" />ชำระแล้ว</span> : inst.status === "due" ? <span className="inline-flex items-center gap-1 rounded-full bg-destructive/20 px-2 py-0.5 text-xs text-destructive"><AlertTriangle className="h-3 w-3" />เตือนล่วงหน้า</span> : <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" />รอชำระ</span>}
                              </span>
                              <span className={`text-right font-medium ${inst.status === "due" ? "text-destructive" : inst.status === "paid" ? "text-success" : "text-foreground"}`}>฿{inst.amount.toLocaleString()}</span>
                            </div>
                          ))}
                          <div className="border-t border-border bg-muted/30 px-3 py-3">
                            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground"><span>ความคืบหน้าการชำระ</span><span>{paidInstallments}/{totalInstallments} งวด</span></div>
                            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-success transition-all" style={{ width: `${(paidInstallments / totalInstallments) * 100}%` }} /></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {item.paymentType === "full" && (
                      <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3"><CheckCircle className="h-5 w-5 text-success" /><div><p className="font-medium text-success">ชำระเต็มจำนวนเรียบร้อย</p><p className="text-xs text-muted-foreground">ไม่มียอดค้างชำระ</p></div></div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">ข้อมูลในหน้าต่างนี้เป็นตัวอย่างสำหรับต้นแบบ ยังไม่มีการบันทึกหรือเรียกเก็บเงินจริง</p>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelCourse} onOpenChange={(nextOpen) => !nextOpen && setCancelCourse(null)}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>ยกเลิกรายวิชา</DialogTitle>
            <DialogDescription>เลือกวิชาที่ไม่ต้องการเรียนต่อในรอบเดือนถัดไป</DialogDescription>
          </DialogHeader>
          {cancelCourse && (
            <div className="space-y-4">
              <p className="font-semibold">{cancelCourse.name}</p>
              <RadioGroup value={cancelSubjectId} onValueChange={setCancelSubjectId}>
                {cancelCourse.subjects.map((subject) => {
                  const alreadyRequested = cancelledSubjects.includes(`${cancelCourse.id}-${subject.id}`);
                  return (
                    <Label key={subject.id} htmlFor={`cancel-${cancelCourse.id}-${subject.id}`} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3">
                      <RadioGroupItem id={`cancel-${cancelCourse.id}-${subject.id}`} value={subject.id} disabled={alreadyRequested} />
                      <span>{subject.name}</span>
                      {alreadyRequested && <span className="ml-auto text-xs text-muted-foreground">ส่งคำขอแล้ว</span>}
                    </Label>
                  );
                })}
              </RadioGroup>
              <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-muted-foreground">การยกเลิกมีผลหลังวันตัดยอดของเดือนที่ชำระไว้ ระหว่างนี้ยังเรียนได้ตามปกติ (ตัวอย่างนี้ยังไม่เปลี่ยนสิทธิ์เรียนจริง)</div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelCourse(null)}>กลับ</Button>
            <Button variant="destructive" onClick={handleDemoCancelSubject} disabled={!cancelSubjectId}>ยืนยันคำขอยกเลิก</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
