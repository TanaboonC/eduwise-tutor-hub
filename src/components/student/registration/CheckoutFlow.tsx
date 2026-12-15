import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle, ChevronDown, ChevronUp, Info, Lock, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { buildSchedule, CUTOFF_DAY, DUE_DAY, regularInstallment, type PlanCount, type PlanItem } from "@/lib/installments";
import { MockQrPayment } from "./MockQrPayment";

export type CheckoutItem = {
  courseId: number;
  courseName: string;
  subjectId: string;
  subjectName: string;
  price: number;
  image: string;
};

type CheckoutFlowProps = {
  items: CheckoutItem[];
  onBackToCart: () => void;
  onFinished: () => void;
  onOpenPayments: () => void;
};

type Step = 2 | 3 | 4;
type PayMode = "full" | "installment";
type Grouping = "combined" | "subject";

const steps = ["ตะกร้า", "วิธีชำระ", "ชำระเงิน", "เสร็จสิ้น"];
const itemKey = (item: CheckoutItem) => `${item.courseId}-${item.subjectId}`;
const baht = (amount: number) => `฿${amount.toLocaleString()}`;
const formatDate = (date: Date) => date.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

const segmentClass = (active: boolean) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
    active ? "bg-card text-foreground shadow-sm ring-2 ring-sage-dark" : "text-muted-foreground hover:text-foreground"
  }`;

export function CheckoutFlow({ items, onBackToCart, onFinished, onOpenPayments }: CheckoutFlowProps) {
  const [step, setStep] = useState<Step>(2);
  const [payMode, setPayMode] = useState<PayMode>("installment");
  const [grouping, setGrouping] = useState<Grouping>("subject");
  const [combinedCount, setCombinedCount] = useState<3 | 6>(3);
  const [subjectPlans, setSubjectPlans] = useState<Record<string, PlanCount>>({});
  const [termsOpen, setTermsOpen] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [today] = useState(() => new Date());
  const [reference] = useState(() => `EW-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}-${String(today.getTime()).slice(-4)}`);

  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const total = items.reduce((sum, item) => sum + item.price, 0);
  const planOf = useCallback((item: CheckoutItem): PlanCount => subjectPlans[itemKey(item)] ?? 3, [subjectPlans]);

  const schedule = useMemo(() => {
    const label = (item: CheckoutItem) => `${item.subjectName} (${item.courseName})`;
    let planItems: PlanItem[];
    if (payMode === "full") {
      planItems = items.map((item) => ({ key: itemKey(item), label: label(item), price: item.price, count: 1 }));
    } else if (grouping === "combined") {
      planItems = [{ key: "cart", label: "รวมทั้งตะกร้า", price: total, count: combinedCount }];
    } else {
      planItems = items.map((item) => ({ key: itemKey(item), label: label(item), price: item.price, count: planOf(item) }));
    }
    return buildSchedule(planItems, today);
  }, [items, payMode, grouping, combinedCount, planOf, total, today]);

  const payToday = schedule[0]?.amount ?? 0;
  const nextRow = schedule[1];
  const isInstallment = schedule.length > 1;
  const canProceed = !isInstallment || agreed;
  const planLabel =
    payMode === "full" ? "ชำระเต็มจำนวน" : grouping === "combined" ? `ผ่อนรวมทั้งตะกร้า ${combinedCount} งวด` : "ผ่อนแยกรายวิชา";
  const showParts = payMode === "installment" && grouping === "subject";

  const title = step === 2 ? "เลือกวิธีชำระเงิน" : step === 3 ? "ชำระเงิน" : "ชำระเงินเรียบร้อย";
  const subtitle =
    step === 2
      ? "เลือกแบบที่สบายใจที่สุด ยอดที่ต้องจ่ายวันนี้จะแสดงชัดเจนด้านขวา"
      : step === 3
        ? "สแกน QR ด้วยแอปธนาคารเพื่อชำระยอดของวันนี้"
        : "ขอบคุณค่ะ น้องเริ่มเรียนรายวิชาที่ลงทะเบียนได้เลย";

  const summary = (
    <aside className="h-fit rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6 lg:sticky lg:top-24">
      <h3 className="text-xl font-bold text-foreground">สรุปคำสั่งซื้อ</h3>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={itemKey(item)} className="flex justify-between gap-3 text-sm">
            <span>
              <span className="block font-semibold text-foreground">{item.subjectName}</span>
              <span className="text-xs text-muted-foreground">{item.courseName}</span>
            </span>
            <span className="whitespace-nowrap text-foreground">{baht(item.price)}</span>
          </li>
        ))}
        <li className="flex justify-between gap-3 border-b border-border pb-4 text-sm">
          <span className="text-muted-foreground">แผน</span>
          <span className="text-right font-bold text-foreground">{planLabel}</span>
        </li>
      </ul>
      <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-muted/50 p-4">
        <span className="text-sm text-muted-foreground">ชำระวันนี้</span>
        <span className="text-3xl font-bold text-foreground" data-testid="pay-today">{baht(payToday)}</span>
      </div>
      {nextRow && (
        <div className="mt-3 flex justify-between gap-3 text-sm text-muted-foreground">
          <span>งวดถัดไป {formatDate(nextRow.dueDate)}</span>
          <span>{baht(nextRow.amount)}</span>
        </div>
      )}
      <div className="mt-3 flex justify-between gap-3 font-bold text-foreground">
        <span>ยอดรวมทั้งหมด</span>
        <span>{baht(total)}</span>
      </div>

      {step === 2 && (
        <>
          <Button className="mt-4 h-12 w-full text-base" disabled={!canProceed} onClick={() => setStep(3)}>
            ไปชำระเงิน {baht(payToday)}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          {!canProceed && <p className="mt-3 text-center text-sm font-semibold text-warning">กรุณายืนยันว่าอ่านเงื่อนไขแล้ว</p>}
        </>
      )}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5" />
        ชำระผ่าน Stripe · พร้อมเพย์ (จำลองในต้นแบบ)
      </p>
      <Button
        variant="outline"
        className="mt-3 w-full border-success text-success hover:bg-success/10 hover:text-success"
        onClick={() => toast({ title: "ติดต่อพี่ Mentor ทาง LINE", description: "ช่องทาง LINE จะเชื่อมเมื่อเปิดใช้งานจริง" })}
      >
        <MessageCircle className="mr-2 h-4 w-4" />
        มีคำถาม? ทักพี่ Mentor ทาง LINE
      </Button>
    </aside>
  );

  return (
    <div ref={topRef} className="scroll-mt-24">
      {step !== 4 && (
        <button
          type="button"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          onClick={() => (step === 3 ? setStep(2) : onBackToCart())}
        >
          <ArrowLeft className="h-4 w-4" />
          {step === 3 ? "กลับไปเลือกวิธีชำระ" : "กลับไปตะกร้า"}
        </button>
      )}
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>

      <ol className="mt-5 flex items-center gap-2 rounded-full border border-border bg-card px-4 py-3 sm:px-6" aria-label="ขั้นตอนการชำระเงิน">
        {steps.map((label, index) => {
          const number = index + 1;
          const done = number < step || step === 4;
          const current = number === step && step !== 4;
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none" aria-current={current ? "step" : undefined}>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  done ? "bg-sage-dark text-white" : current ? "border-2 border-sage-dark text-foreground ring-4 ring-primary/20" : "border border-border text-muted-foreground"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : number}
              </span>
              <span className={`hidden text-sm font-semibold sm:inline ${done || current ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
              {index < steps.length - 1 && <span className={`h-0.5 flex-1 rounded ${done ? "bg-sage-dark" : "bg-border"}`} />}
            </li>
          );
        })}
      </ol>

      {step === 2 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h3 className="text-xl font-bold text-foreground">น้องอยากชำระแบบไหน?</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="รูปแบบการชำระ">
                {(
                  [
                    { value: "full", title: "ชำระเต็มจำนวน", note: "จ่ายครั้งเดียว จบ ไม่ต้องจำวันผ่อน", price: baht(total), unit: "ครั้งเดียว" },
                    { value: "installment", title: "ผ่อนรายเดือน", note: `แบ่งจ่าย 3 หรือ 6 งวด ครบกำหนดทุกวันที่ ${DUE_DAY}`, price: `เริ่ม ${baht(regularInstallment(total, 6))}`, unit: "/เดือน" },
                  ] as const
                ).map((option) => {
                  const active = payMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPayMode(option.value)}
                      className={`flex gap-3 rounded-2xl border-2 p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "border-sage-dark bg-primary/10" : "border-border hover:border-primary/60"}`}
                    >
                      <span className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-sage-dark" : "border-muted-foreground/50"}`}>
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-sage-dark" />}
                      </span>
                      <span>
                        <span className="block font-bold text-foreground">{option.title}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">{option.note}</span>
                        <span className="mt-3 block text-xl font-bold text-foreground">
                          {option.price} <span className="text-sm font-semibold text-muted-foreground">{option.unit}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {payMode === "installment" && (
                <div className="mt-5 rounded-2xl border border-border p-4 sm:p-5">
                  <p className="font-bold text-foreground">ผ่อนแบบไหน?</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {grouping === "subject" ? "ผ่อนแยก: แต่ละวิชาเลือกจ่ายเต็มหรือผ่อนต่างกันได้" : "ผ่อนรวม: รวมทุกวิชาเป็นยอดเดียว จ่ายงวดละครั้ง"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1 rounded-full bg-muted p-1.5">
                    <button type="button" aria-pressed={grouping === "combined"} className={segmentClass(grouping === "combined")} onClick={() => setGrouping("combined")}>ผ่อนรวมทั้งตะกร้า</button>
                    <button type="button" aria-pressed={grouping === "subject"} className={segmentClass(grouping === "subject")} onClick={() => setGrouping("subject")}>ผ่อนแยกรายวิชา</button>
                  </div>

                  {grouping === "combined" ? (
                    <div className="mt-5">
                      <p className="font-bold text-foreground">จำนวนงวด</p>
                      <div className="mt-3 flex w-fit flex-wrap gap-1 rounded-full bg-muted p-1.5">
                        {([3, 6] as const).map((count) => (
                          <button key={count} type="button" aria-pressed={combinedCount === count} className={segmentClass(combinedCount === count)} onClick={() => setCombinedCount(count)}>
                            {count} งวด · {baht(regularInstallment(total, count))}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5">
                      <p className="font-bold text-foreground">แผนของแต่ละวิชา</p>
                      <ul className="mt-2 divide-y divide-border">
                        {items.map((item) => (
                          <li key={itemKey(item)} className="flex flex-col gap-3 py-3 xl:flex-row xl:items-center xl:justify-between" aria-label={`${item.subjectName} ${item.courseName}`}>
                            <div className="flex items-center gap-3">
                              <img src={item.image} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                              <div>
                                <p className="font-bold text-foreground">{item.subjectName}</p>
                                <p className="text-xs text-muted-foreground">{item.courseName} · {baht(item.price)}</p>
                              </div>
                            </div>
                            <div className="flex w-fit flex-wrap gap-1 rounded-full bg-muted p-1.5">
                              {([1, 3, 6] as const).map((count) => (
                                <button
                                  key={count}
                                  type="button"
                                  aria-pressed={planOf(item) === count}
                                  className={segmentClass(planOf(item) === count)}
                                  onClick={() => setSubjectPlans((current) => ({ ...current, [itemKey(item)]: count }))}
                                >
                                  {count === 1 ? "เต็ม" : `${count} งวด · ${baht(regularInstallment(item.price, count))}`}
                                </button>
                              ))}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section>
              <h3 className="text-xl font-bold text-foreground">ตารางการชำระ</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {isInstallment
                  ? `งวดแรกชำระวันนี้ งวดต่อไปครบกำหนดทุกวันที่ ${DUE_DAY} และชำระได้ถึงวันที่ ${CUTOFF_DAY}`
                  : "ชำระครั้งเดียววันนี้ ไม่มีงวดถัดไป"}
              </p>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead className="bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-3 font-semibold">งวด</th>
                      <th className="px-3 py-3 font-semibold">ยอด</th>
                      <th className="px-3 py-3 font-semibold">ครบกำหนด</th>
                      <th className="px-3 py-3 font-semibold">รับชำระได้ถึง (วันตัดยอด)</th>
                      <th className="px-3 py-3 font-semibold">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedule.map((row) => (
                      <tr key={row.installment} className={`border-t border-border align-top ${row.installment === 1 ? "bg-primary/10" : ""}`}>
                        <td className="px-3 py-4 text-foreground">{row.installment}</td>
                        <td className="px-3 py-4">
                          <p className="font-bold text-foreground">{baht(row.amount)}</p>
                          {showParts && (
                            <p className="mt-1 text-xs leading-5 text-muted-foreground">
                              {row.parts.map((part) => `${part.label} ${baht(part.amount)}`).join(" · ")}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-4 text-foreground">{row.installment === 1 ? `วันนี้ (${formatDate(row.dueDate)})` : formatDate(row.dueDate)}</td>
                        <td className="px-3 py-4 text-foreground">{row.cutoffDate ? formatDate(row.cutoffDate) : "ชำระทันที"}</td>
                        <td className="px-3 py-4">
                          {row.installment === 1 ? (
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-info/10 px-3 py-1 text-xs font-bold text-info">
                              <span className="h-1.5 w-1.5 rounded-full bg-info" />ชำระวันนี้
                            </span>
                          ) : (
                            <span className="whitespace-nowrap text-muted-foreground">รอถึงกำหนด</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {isInstallment && (
              <>
                <section className="rounded-2xl border border-info/50 bg-info/10 p-5">
                  <button type="button" className="flex w-full items-center justify-between gap-3 text-left font-bold text-foreground" aria-expanded={termsOpen} onClick={() => setTermsOpen((current) => !current)}>
                    <span className="inline-flex items-center gap-2"><Info className="h-4 w-4 text-info" />เงื่อนไขการผ่อนชำระ</span>
                    {termsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  {termsOpen && (
                    <ul className="mt-4 list-disc space-y-3 pl-5 text-sm text-foreground">
                      <li>ครบกำหนดทุกวันที่ {DUE_DAY} ของเดือน ชำระได้ถึงวันที่ {CUTOFF_DAY} (ช่วงผ่อนผัน)</li>
                      <li>เลยวันที่ {CUTOFF_DAY} แล้วยังไม่ชำระ ระบบจะยกเลิกรายวิชานั้นอัตโนมัติ</li>
                      <li>ยกเลิกรายวิชาเองได้ทุกเมื่อ ไม่คืนเงินงวดที่จ่ายแล้ว แต่เรียนได้ถึงสิ้นงวดที่ชำระไว้</li>
                      <li>ถ้าจ่ายไม่ทัน ติดต่อพี่ Mentor ทาง LINE ได้ก่อนวันที่ {CUTOFF_DAY}</li>
                    </ul>
                  )}
                </section>
                <label htmlFor="agree-terms" className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-5">
                  <Checkbox id="agree-terms" className="mt-0.5 h-5 w-5" checked={agreed} onCheckedChange={(value) => setAgreed(value === true)} />
                  <span>
                    <span className="block font-bold text-foreground">ฉันอ่านและเข้าใจเงื่อนไขการผ่อนชำระแล้ว</span>
                    <span className="mt-1 block text-sm text-muted-foreground">จำเป็นสำหรับการผ่อนชำระ</span>
                  </span>
                </label>
              </>
            )}
          </div>
          {summary}
        </div>
      )}

      {step === 3 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
            <div className="mx-auto max-w-sm">
              <h3 className="text-center text-xl font-bold text-foreground">สแกน QR เพื่อชำระเงิน</h3>
              <p className="mb-4 mt-1 text-center text-sm text-muted-foreground">
                {isInstallment ? `งวดที่ 1 จาก ${schedule.length} งวด` : "ชำระเต็มจำนวน"} · {planLabel}
              </p>
              <MockQrPayment amount={payToday} reference={reference} onPaid={() => setStep(4)} />
            </div>
          </section>
          {summary}
        </div>
      )}

      {step === 4 && (
        <section className="mx-auto mt-6 max-w-2xl rounded-3xl border border-border bg-card p-6 text-center shadow-soft sm:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success/15">
            <CheckCircle className="h-11 w-11 text-success" />
          </div>
          <h3 className="mt-5 text-2xl font-bold text-foreground">ชำระเงินสำเร็จ (จำลอง)</h3>
          <p className="mt-1 text-sm text-muted-foreground">เลขอ้างอิง {reference}</p>
          <dl className="mt-6 divide-y divide-border rounded-2xl border border-border text-left text-sm">
            <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">ชำระแล้ววันนี้</dt><dd className="text-lg font-bold text-success">{baht(payToday)}</dd></div>
            <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">รายวิชา</dt><dd className="text-right font-semibold text-foreground">{items.length} รายวิชา</dd></div>
            <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">แผน</dt><dd className="text-right font-semibold text-foreground">{planLabel}</dd></div>
            <div className="flex justify-between gap-3 p-4">
              <dt className="text-muted-foreground">งวดถัดไป</dt>
              <dd className="text-right font-semibold text-foreground">
                {nextRow ? `${baht(nextRow.amount)} · ครบกำหนด ${formatDate(nextRow.dueDate)} · ชำระได้ถึง ${nextRow.cutoffDate ? formatDate(nextRow.cutoffDate) : ""}` : "ไม่มี ชำระครบแล้ว"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">ยอดคงเหลือ</dt><dd className={`font-bold ${total - payToday > 0 ? "text-destructive" : "text-success"}`}>{baht(total - payToday)}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">นี่คือการจำลองขั้นตอนในต้นแบบ ยังไม่มีการตัดเงินหรือบันทึกคำสั่งซื้อจริง</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button variant="outline" onClick={onOpenPayments}>ดูการชำระเงินของฉัน</Button>
            <Button onClick={onFinished}>กลับไปเลือกคอร์ส</Button>
          </div>
        </section>
      )}
    </div>
  );
}
