import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle, Clock, CreditCard, MessageCircle, Receipt, RefreshCw, Tag, Wallet } from "lucide-react";
import { availableCourses } from "@/data/courseCatalog";
import { cycleSettingOf, useRegistrationSettings } from "@/data/registrationSettings";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { cycleCharge, diffDays, quoteOrder, renewalCycle, subscriptionStatus } from "@/lib/subscription";
import type { QrPaymentRequest } from "./MockQrPayment";
import { baht, findSubject, formatThaiDate, type DemoPayment, type DemoSubscription } from "./subscriptionDemo";

type MySubscriptionsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptions: DemoSubscription[];
  payments: DemoPayment[];
  /** รายวิชาที่ต้องการให้เลือกไว้ทันทีเมื่อเปิด เช่น เปิดจากกระดิ่งแจ้งเตือน */
  initialSelection: string[];
  onPay: (request: QrPaymentRequest) => void;
  onSetCancelled: (key: string, cancelled: boolean) => void;
};

export function MySubscriptionsDialog({ open, onOpenChange, subscriptions, payments, initialSelection, onPay, onSetCancelled }: MySubscriptionsDialogProps) {
  const settings = useRegistrationSettings();
  const [tab, setTab] = useState("subscriptions");
  const [selected, setSelected] = useState<string[]>([]);
  const [cancelKey, setCancelKey] = useState<string | null>(null);
  const [today] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    setTab("subscriptions");
    setSelected(initialSelection);
  }, [open, initialSelection]);

  const rows = useMemo(
    () =>
      subscriptions.flatMap((subscription) => {
        const found = findSubject(subscription.courseId, subscription.subjectId);
        if (!found) return [];
        const setting = cycleSettingOf(settings, subscription.courseId);
        const status = subscriptionStatus(today, subscription.paidThrough, setting.reminderDays);
        const cycle = renewalCycle(today, subscription.paidThrough, setting.cutoffDay);
        return [{ ...subscription, ...found, setting, status, cycle, charge: cycleCharge(found.subject.price, cycle) }];
      }),
    [subscriptions, settings, today],
  );

  const renewable = rows.filter((row) => !row.cancelled);
  const needAction = renewable.filter((row) => row.status !== "active");
  const selectedRows = renewable.filter((row) => selected.includes(row.key));
  const quote = quoteOrder(
    selectedRows.map((row) => ({ key: row.key, courseId: String(row.courseId), monthlyPrice: row.subject.price, cycle: row.cycle })),
    settings.promotions,
  );
  const allNeedSelected = needAction.length > 0 && needAction.every((row) => selected.includes(row.key));
  const cancelRow = rows.find((row) => row.key === cancelKey);

  const toggle = (key: string) => setSelected((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  const toggleAllNeed = () => {
    const keys = needAction.map((row) => row.key);
    setSelected((current) => (allNeedSelected ? current.filter((key) => !keys.includes(key)) : [...new Set([...current, ...keys])]));
  };

  const handlePay = () => {
    if (!selectedRows.length) return;
    const single = selectedRows.length === 1 ? selectedRows[0] : null;
    onPay({
      id: `renew-${selectedRows.length}-${quote.total}`,
      itemIds: selectedRows.map((row) => row.key),
      title: single ? `ต่ออายุ ${single.subject.name}` : `ต่ออายุ ${selectedRows.length} รายวิชา`,
      detail: single ? single.course.name : selectedRows.map((row) => row.subject.name).join(", "),
      amount: quote.total,
    });
  };

  const confirmCancel = () => {
    if (!cancelRow) return;
    onSetCancelled(cancelRow.key, true);
    setSelected((current) => current.filter((key) => key !== cancelRow.key));
    toast({ title: "ยกเลิกการต่ออายุแล้ว (ตัวอย่าง)", description: `${cancelRow.subject.name} · เรียนได้ถึง ${formatThaiDate(cancelRow.paidThrough)}` });
    setCancelKey(null);
  };

  const history = [...payments].sort((a, b) => b.date.getTime() - a.date.getTime());
  const courseIds = [...new Set(rows.map((row) => row.courseId))];

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Wallet className="h-5 w-5 text-primary" />
              สมาชิกและการชำระเงินของฉัน
            </DialogTitle>
            <DialogDescription>เลือกรายวิชาที่ต้องการต่ออายุ แล้วกดชำระเงินที่สรุปยอดด้านล่าง</DialogDescription>
          </DialogHeader>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-2 sm:w-fit">
              <TabsTrigger value="subscriptions" className="gap-1.5">
                <CreditCard className="h-4 w-4" />
                สมาชิกของฉัน
                {needAction.length > 0 && (
                  <span className="rounded-full bg-destructive px-1.5 text-[11px] font-bold leading-5 text-destructive-foreground">{needAction.length}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1.5">
                <Receipt className="h-4 w-4" />
                ประวัติการชำระเงิน
              </TabsTrigger>
            </TabsList>

            <TabsContent value="subscriptions" className="mt-4 space-y-5">
              {!!needAction.length && (
                <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                    <div>
                      <p className="font-bold text-destructive">มี {needAction.length} รายวิชาที่ต้องต่ออายุ</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">ติ๊กเลือกรายวิชาที่จะเรียนต่อ หรือยกเลิกเฉพาะรายวิชาที่ไม่เรียนต่อ</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="shrink-0 bg-card" onClick={toggleAllNeed}>
                    {allNeedSelected ? "ยกเลิกการเลือกทั้งหมด" : "เลือกทุกรายวิชาที่ต้องต่ออายุ"}
                  </Button>
                </div>
              )}

              {!rows.length && <p className="py-10 text-center text-muted-foreground">ยังไม่มีรายวิชาที่สมัครสมาชิก</p>}

              {courseIds.map((courseId) => {
                const course = availableCourses.find((item) => item.id === courseId);
                if (!course) return null;
                const setting = cycleSettingOf(settings, courseId);
                return (
                  <section key={courseId} aria-label={course.name} className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                    <div className="flex flex-col gap-1 border-b border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <h3 className="flex items-center gap-2 font-bold text-foreground"><BookOpen className="h-5 w-5 text-primary" />{course.name}</h3>
                      <p className="text-xs text-muted-foreground">ตัดรอบทุกวันที่ {setting.cutoffDay} ของเดือน</p>
                    </div>

                    <div className="space-y-3 p-4">
                      {rows.filter((row) => row.courseId === courseId).map((row) => {
                        const isSelected = selected.includes(row.key);
                        const expired = row.status === "expired";
                        const urgent = row.status !== "active";
                        const daysLeft = diffDays(row.paidThrough, today);
                        const checkboxId = `renew-${row.key}`;
                        return (
                          <article key={row.key} aria-label={`${row.subject.name} ${course.name}`} className="rounded-xl border border-border p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="text-lg font-bold text-foreground">{row.subject.name}</h4>
                                <span
                                  data-testid="subscription-status"
                                  className={`mt-1.5 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                                    row.cancelled ? "bg-muted text-muted-foreground" : expired ? "bg-destructive/15 text-destructive" : row.status === "expiring" ? "bg-warning/20 text-foreground" : "bg-success/10 text-success"
                                  }`}
                                >
                                  {row.cancelled ? (
                                    <>ยกเลิกการต่ออายุแล้ว</>
                                  ) : expired ? (
                                    <><AlertTriangle className="h-3 w-3" />หมดอายุแล้ว</>
                                  ) : row.status === "expiring" ? (
                                    <><Clock className="h-3 w-3" />{daysLeft === 0 ? "หมดอายุวันนี้" : `เหลืออีก ${daysLeft} วัน`}</>
                                  ) : (
                                    <><CheckCircle className="h-3 w-3" />ใช้งานอยู่</>
                                  )}
                                </span>
                                <p className="mt-2 text-sm text-muted-foreground">
                                  {expired ? `หมดอายุเมื่อ ${formatThaiDate(row.paidThrough)}` : `เรียนได้ถึง ${formatThaiDate(row.paidThrough)}`}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <p className="text-xs text-muted-foreground">สมาชิกรายเดือน</p>
                                <p className="text-xl font-bold leading-none text-foreground">{baht(row.subject.price)}</p>
                                {!row.cancelled && !expired && (
                                  <Button size="sm" variant="ghost" className="-mr-2 mt-1 h-8 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setCancelKey(row.key)}>
                                    ยกเลิกรายวิชานี้
                                  </Button>
                                )}
                              </div>
                            </div>

                            {row.cancelled ? (
                              <div className="mt-3 flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                                <span>จะไม่มีการเตือนต่ออายุรายวิชานี้อีก {expired ? "" : `เรียนได้ถึง ${formatThaiDate(row.paidThrough)}`}</span>
                                <Button size="sm" variant="outline" className="shrink-0 bg-card" onClick={() => onSetCancelled(row.key, false)}>
                                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />กลับมาเรียนต่อ
                                </Button>
                              </div>
                            ) : (
                              <label
                                htmlFor={checkboxId}
                                className={`mt-3 flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition-colors sm:p-4 ${isSelected ? "border-primary bg-primary/10" : urgent ? "border-destructive/30 bg-destructive/5 hover:border-destructive/50" : "border-border bg-muted/20 hover:border-primary/40"}`}
                              >
                                <Checkbox id={checkboxId} checked={isSelected} onCheckedChange={() => toggle(row.key)} aria-label={`เลือกต่ออายุ ${row.subject.name} ${course.name}`} className="h-5 w-5" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-foreground">
                                    {expired ? "ต่ออายุเพื่อกลับมาเรียน" : urgent ? "ต่ออายุรอบถัดไป" : "ต่ออายุล่วงหน้าได้"}
                                  </p>
                                  <p className="mt-1 text-sm text-muted-foreground">
                                    รอบ {formatThaiDate(row.cycle.start, false)} – {formatThaiDate(row.cycle.end)}
                                    {row.cycle.kind === "prorated" && ` · คิด ${row.cycle.days} จาก ${row.cycle.cycleDays} วัน`}
                                    {row.cycle.kind === "extended" && ` · รวมรอบถัดไปเต็มรอบ`}
                                  </p>
                                  {!expired && <p className={`mt-0.5 text-sm ${urgent ? "text-destructive" : "text-muted-foreground"}`}>รับชำระวันสุดท้าย: {formatThaiDate(row.paidThrough)}</p>}
                                </div>
                                <div className="shrink-0 text-right">
                                  <p className={`text-lg font-bold ${urgent ? "text-destructive" : "text-foreground"}`}>{baht(row.charge)}</p>
                                  <p className="text-xs text-muted-foreground">{isSelected ? "เลือกแล้ว" : "แตะเพื่อเลือก"}</p>
                                </div>
                              </label>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}

              <div className="flex items-start gap-3 rounded-xl border border-info/20 bg-info/10 p-4">
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-info" />
                <div>
                  <p className="font-semibold text-foreground">ต่ออายุไม่ทันวันตัดรอบ?</p>
                  <p className="mt-1 text-sm text-muted-foreground">ติดต่อพี่ Mentor ผ่าน LINE เพื่อแจ้งชำระและเปิดสิทธิ์เรียนต่อได้</p>
                </div>
              </div>

              <div data-testid="payment-summary" className="sticky -bottom-6 -mx-6 -mb-6 border-t border-border bg-card px-6 py-4 shadow-[0_-8px_24px_-12px_hsl(var(--foreground)/0.25)]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      สรุปยอดชำระ · {selectedRows.length ? `เลือก ${selectedRows.length} รายวิชา` : "ยังไม่ได้เลือกรายวิชา"}
                    </p>
                    {quote.courses.filter((course) => course.bundle).map((course) => (
                      <p key={course.courseId} className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                        <Tag className="h-3.5 w-3.5" />{course.bundle?.name} -{baht(course.bundleDiscount)}
                      </p>
                    ))}
                    <p className="text-2xl font-bold text-foreground" data-testid="selected-total">{baht(quote.total)}</p>
                  </div>
                  <Button size="lg" disabled={!selectedRows.length} onClick={handlePay}>
                    <CreditCard className="mr-2 h-4 w-4" />ชำระเงิน
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="history" className="mt-4">
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr><th className="px-3 py-2.5 font-semibold">วันที่ชำระ</th><th className="px-3 py-2.5 font-semibold">รายวิชา</th><th className="px-3 py-2.5 font-semibold">รายการ</th><th className="px-3 py-2.5 text-right font-semibold">จำนวนเงิน</th></tr>
                  </thead>
                  <tbody>
                    {history.map((payment) => (
                      <tr key={payment.id} data-testid="history-row" className="border-t border-border">
                        <td className="px-3 py-3 text-muted-foreground">{formatThaiDate(payment.date)}</td>
                        <td className="px-3 py-3"><p className="font-medium text-foreground">{payment.subject}</p><p className="text-xs text-muted-foreground">{payment.course}</p></td>
                        <td className="px-3 py-3 text-foreground">
                          {payment.label}
                          {payment.demo && <span className="ml-2 rounded-full bg-warning/20 px-2 py-0.5 text-xs font-medium text-foreground">จำลอง</span>}
                        </td>
                        <td className="px-3 py-3 text-right font-bold text-foreground">{baht(payment.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelRow} onOpenChange={(value) => !value && setCancelKey(null)}>
        <DialogContent className="max-w-md bg-card">
          <DialogHeader>
            <DialogTitle>ยกเลิกรายวิชา{cancelRow?.subject.name}?</DialogTitle>
            <DialogDescription>{cancelRow?.course.name}</DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-2 pl-5 text-sm text-foreground">
            <li>ยังเรียนได้ถึง {cancelRow ? formatThaiDate(cancelRow.paidThrough) : ""} ซึ่งเป็นวันตัดรอบที่ชำระไว้</li>
            <li>ไม่คืนเงินรอบที่ชำระแล้ว และจะไม่มีการเตือนต่ออายุรายวิชานี้อีก</li>
            <li>รายวิชาอื่นในคอร์สไม่ได้รับผลกระทบ และกลับมาสมัครใหม่ได้ทุกเมื่อ</li>
          </ul>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelKey(null)}>เรียนต่อ</Button>
            <Button variant="destructive" onClick={confirmCancel}>ยืนยันยกเลิกรายวิชานี้</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
