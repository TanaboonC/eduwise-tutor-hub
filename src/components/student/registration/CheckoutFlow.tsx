import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarClock, Check, CheckCircle, Info, Lock, MessageCircle, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { cycleSettingOf, useRegistrationSettings } from "@/data/registrationSettings";
import { addDays, findCodePromotions, firstCycle, MIN_FIRST_CYCLE_DAYS, quoteOrder, type Cycle } from "@/lib/subscription";
import { MockQrPayment } from "./MockQrPayment";
import { baht, formatThaiDate, subscriptionKey } from "./subscriptionDemo";

export type CheckoutItem = {
  courseId: number;
  courseName: string;
  subjectId: string;
  subjectName: string;
  price: number;
  image: string;
};

export type CheckoutResult = {
  amount: number;
  lines: Array<{ courseId: number; subjectId: string; paidThrough: Date; amount: number }>;
};

type CheckoutFlowProps = {
  items: CheckoutItem[];
  onBackToCart: () => void;
  /** เรียกเมื่อการชำระจำลองสำเร็จ */
  onPaid: (result: CheckoutResult) => void;
  onFinished: () => void;
  onOpenPayments: () => void;
};

type Step = 2 | 3 | 4;

const steps = ["ตะกร้า", "สรุปสมาชิก", "ชำระเงิน", "เสร็จสิ้น"];

const cycleNote = (cycle: Cycle) =>
  cycle.kind === "full"
    ? `เต็มรอบ ${cycle.cycleDays} วัน`
    : cycle.kind === "prorated"
      ? `คิดตามจริง ${cycle.days} วัน จากรอบ ${cycle.cycleDays} วัน`
      : `เหลือ ${cycle.days} วัน (น้อยกว่า ${MIN_FIRST_CYCLE_DAYS} วัน) จึงรวมรอบถัดไปอีก 1 รอบเต็ม`;

export function CheckoutFlow({ items, onBackToCart, onPaid, onFinished, onOpenPayments }: CheckoutFlowProps) {
  const settings = useRegistrationSettings();
  const [step, setStep] = useState<Step>(2);
  const [agreed, setAgreed] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [today] = useState(() => new Date());
  const [reference] = useState(() => `EW-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}-${String(today.getTime()).slice(-4)}`);
  // เก็บรายการไว้ตอนเริ่ม เพราะตะกร้าจะถูกล้างหลังชำระ
  const [order] = useState(items);

  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const quote = useMemo(
    () =>
      quoteOrder(
        order.map((item) => ({
          key: subscriptionKey(item.courseId, item.subjectId),
          courseId: String(item.courseId),
          monthlyPrice: item.price,
          cycle: firstCycle(today, cycleSettingOf(settings, item.courseId).cutoffDay),
        })),
        settings.promotions,
        appliedCode,
      ),
    [order, settings, today, appliedCode],
  );

  const payToday = quote.total;
  const nextMonthly = quote.courses.reduce((sum, course) => sum + course.nextMonthly, 0);
  const itemOf = (key: string) => order.find((item) => subscriptionKey(item.courseId, item.subjectId) === key);

  const applyCode = () => {
    const code = codeInput.trim();
    if (!code) return;
    const matches = findCodePromotions(settings.promotions, code);
    const usable = matches.some((promotion) => {
      const count = order.filter((item) => String(item.courseId) === promotion.courseId).length;
      return count > 0 && count >= promotion.minSubjects;
    });
    if (!usable) {
      setAppliedCode("");
      setCodeError(matches.length ? "โค้ดนี้ใช้กับรายวิชาในตะกร้าไม่ได้" : "ไม่พบโค้ดส่วนลดนี้ หรือโค้ดหมดอายุแล้ว");
      return;
    }
    setCodeError("");
    setAppliedCode(code.toUpperCase());
  };

  const handlePaid = () => {
    onPaid({
      amount: payToday,
      lines: quote.courses.flatMap((course) =>
        course.lines.map((line) => {
          const item = itemOf(line.key);
          const share = course.gross ? Math.round((course.total * line.charge) / course.gross) : 0;
          return { courseId: item?.courseId ?? 0, subjectId: item?.subjectId ?? "", paidThrough: line.cycle.end, amount: share };
        }),
      ),
    });
    setStep(4);
  };

  const title = step === 2 ? "สรุปการสมัครสมาชิก" : step === 3 ? "ชำระเงิน" : "สมัครสมาชิกเรียบร้อย";
  const subtitle =
    step === 2
      ? "สมาชิกรายเดือนต่อรายวิชา จ่ายรอบแรกวันนี้ แล้วต่ออายุทุกรอบตามวันตัดรอบของคอร์ส"
      : step === 3
        ? "สแกน QR ด้วยแอปธนาคารเพื่อชำระยอดของวันนี้"
        : "ขอบคุณค่ะ น้องเริ่มเรียนรายวิชาที่สมัครได้เลย";

  const summary = (
    <aside className="h-fit rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6 lg:sticky lg:top-24">
      <h3 className="text-xl font-bold text-foreground">สรุปคำสั่งซื้อ</h3>
      <ul className="mt-4 space-y-3 border-b border-border pb-4">
        {quote.courses.flatMap((course) =>
          course.lines.map((line) => {
            const item = itemOf(line.key);
            return (
              <li key={line.key} className="flex justify-between gap-3 text-sm">
                <span>
                  <span className="block font-semibold text-foreground">{item?.subjectName}</span>
                  <span className="text-xs text-muted-foreground">{item?.courseName}</span>
                </span>
                <span className="whitespace-nowrap text-foreground">{baht(line.charge)}</span>
              </li>
            );
          }),
        )}
        {quote.courses.filter((course) => course.bundle || course.codePromotion).map((course) => (
          <li key={course.courseId} className="space-y-1">
            {course.bundle && (
              <span className="flex justify-between gap-3 text-sm text-success">
                <span>{course.bundle.name}</span>
                <span className="whitespace-nowrap">-{baht(course.bundleDiscount)}</span>
              </span>
            )}
            {course.codePromotion && (
              <span className="flex justify-between gap-3 text-sm text-success">
                <span>โค้ด {course.codePromotion.code}</span>
                <span className="whitespace-nowrap">-{baht(course.codeDiscount)}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-muted/50 p-4">
        <span className="text-sm text-muted-foreground">ชำระวันนี้</span>
        <span className="text-3xl font-bold text-foreground" data-testid="pay-today">{baht(payToday)}</span>
      </div>
      <div className="mt-3 flex justify-between gap-3 text-sm text-muted-foreground">
        <span>รอบถัดไป เดือนละ</span>
        <span className="font-semibold text-foreground" data-testid="next-monthly">{baht(nextMonthly)}</span>
      </div>

      {step === 2 && (
        <>
          <Button className="mt-4 h-12 w-full text-base" disabled={!agreed} onClick={() => setStep(3)}>
            ไปชำระเงิน {baht(payToday)}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          {!agreed && <p className="mt-3 text-center text-sm font-semibold text-warning">กรุณายืนยันว่าอ่านเงื่อนไขแล้ว</p>}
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
          {step === 3 ? "กลับไปสรุปสมาชิก" : "กลับไปตะกร้า"}
        </button>
      )}
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>

      <ol className="mt-5 flex items-center gap-2 rounded-full border border-border bg-card px-4 py-3 sm:px-6" aria-label="ขั้นตอนการสมัครสมาชิก">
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
            {quote.courses.map((course) => {
              const cycle = course.lines[0].cycle;
              const courseName = itemOf(course.lines[0].key)?.courseName ?? "";
              const setting = cycleSettingOf(settings, course.courseId);
              const upsell = settings.promotions
                .filter((promotion) => promotion.isActive && !promotion.code && promotion.courseId === course.courseId && promotion.minSubjects > course.lines.length)
                .sort((a, b) => a.minSubjects - b.minSubjects)[0];
              return (
                <section key={course.courseId} aria-label={courseName} className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
                  <p className="text-xs font-semibold text-muted-foreground">เส้นทางการเรียนรู้</p>
                  <h3 className="text-xl font-bold text-foreground">{courseName}</h3>

                  <div className="mt-4 flex gap-3 rounded-2xl border border-info/40 bg-info/10 p-4">
                    <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-info" />
                    <div className="text-sm">
                      <p className="font-bold text-foreground" data-testid="first-cycle">
                        รอบแรก {formatThaiDate(cycle.start, false)} – {formatThaiDate(cycle.end)}
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        คอร์สนี้ตัดรอบทุกวันที่ {setting.cutoffDay} · {cycleNote(cycle)}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-4 divide-y divide-border">
                    {course.lines.map((line) => {
                      const item = itemOf(line.key);
                      return (
                        <li key={line.key} className="flex items-center gap-3 py-3">
                          <img src={item?.image} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-foreground">{item?.subjectName}</p>
                            <p className="text-xs text-muted-foreground">สมาชิกรายเดือน {baht(line.monthlyPrice)}/เดือน</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground">{baht(line.charge)}</p>
                            <p className="text-xs text-muted-foreground">รอบแรก</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {course.bundle ? (
                    <p className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success">
                      <span className="inline-flex items-center gap-2"><Tag className="h-4 w-4" />{course.bundle.name}</span>
                      <span>-{baht(course.bundleDiscount)}</span>
                    </p>
                  ) : upsell ? (
                    <p className="mt-2 flex items-center gap-2 rounded-xl bg-warning/10 px-4 py-3 text-sm text-foreground">
                      <Tag className="h-4 w-4 shrink-0 text-warning" />
                      เพิ่มอีก {upsell.minSubjects - course.lines.length} วิชาในคอร์สนี้ เพื่อรับโปรโมชั่น “{upsell.name}”
                    </p>
                  ) : null}
                </section>
              );
            })}

            <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <label htmlFor="discount-code" className="font-bold text-foreground">โค้ดส่วนลด</label>
              <p className="mt-1 text-sm text-muted-foreground">ถ้ามีโค้ดจากพี่ Mentor กรอกที่นี่ ส่วนลดจากโค้ดใช้กับการชำระครั้งนี้</p>
              {appliedCode ? (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/10 px-4 py-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-success"><CheckCircle className="h-4 w-4" />ใช้โค้ด {appliedCode} แล้ว</span>
                  <Button variant="ghost" size="sm" onClick={() => { setAppliedCode(""); setCodeInput(""); }}>
                    <X className="mr-1 h-4 w-4" />นำโค้ดออก
                  </Button>
                </div>
              ) : (
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    applyCode();
                  }}
                >
                  <Input id="discount-code" value={codeInput} onChange={(event) => setCodeInput(event.target.value)} placeholder="เช่น EARLY200" className="h-11 uppercase" autoComplete="off" />
                  <Button type="submit" variant="outline" className="h-11 shrink-0" disabled={!codeInput.trim()}>ใช้โค้ด</Button>
                </form>
              )}
              {codeError && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{codeError}</p>}
            </section>

            <section>
              <h3 className="text-xl font-bold text-foreground">รอบการชำระของน้อง</h3>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-3 font-semibold">รอบ</th>
                      <th className="px-3 py-3 font-semibold">ช่วงที่เรียนได้</th>
                      <th className="px-3 py-3 font-semibold">ชำระภายใน</th>
                      <th className="px-3 py-3 text-right font-semibold">ยอด</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quote.courses.map((course) => {
                      const cycle = course.lines[0].cycle;
                      const name = itemOf(course.lines[0].key)?.courseName;
                      const setting = cycleSettingOf(settings, course.courseId);
                      const nextStart = addDays(cycle.end, 1);
                      return [
                        <tr key={`${course.courseId}-1`} className="border-t border-border bg-primary/10 align-top">
                          <td className="px-3 py-4"><p className="font-bold text-foreground">รอบแรก</p><p className="text-xs text-muted-foreground">{name}</p></td>
                          <td className="px-3 py-4 text-foreground">{formatThaiDate(cycle.start, false)} – {formatThaiDate(cycle.end)}</td>
                          <td className="px-3 py-4 text-foreground">วันนี้</td>
                          <td className="px-3 py-4 text-right font-bold text-foreground">{baht(course.total)}</td>
                        </tr>,
                        <tr key={`${course.courseId}-2`} className="border-t border-border align-top">
                          <td className="px-3 py-4"><p className="font-bold text-foreground">รอบถัดไป</p><p className="text-xs text-muted-foreground">ต่ออายุทุกเดือน</p></td>
                          <td className="px-3 py-4 text-foreground">เริ่ม {formatThaiDate(nextStart)}</td>
                          <td className="px-3 py-4 text-foreground">
                            {formatThaiDate(cycle.end)}
                            <span className="block text-xs text-muted-foreground">เตือนล่วงหน้า {setting.reminderDays} วัน</span>
                          </td>
                          <td className="px-3 py-4 text-right font-bold text-foreground">{baht(course.nextMonthly)}</td>
                        </tr>,
                      ];
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-info/50 bg-info/10 p-5">
              <p className="inline-flex items-center gap-2 font-bold text-foreground"><Info className="h-4 w-4 text-info" />เงื่อนไขสมาชิกรายเดือน</p>
              <ul className="mt-4 list-disc space-y-3 pl-5 text-sm text-foreground">
                <li>สมัครกลางรอบ จ่ายเฉพาะจำนวนวันที่เหลือถึงวันตัดรอบ ถ้าเหลือน้อยกว่า {MIN_FIRST_CYCLE_DAYS} วัน จะรวมรอบถัดไปให้ในครั้งเดียว</li>
                <li>ไม่ตัดเงินอัตโนมัติ ระบบจะเตือนก่อนวันตัดรอบ น้องกดต่ออายุเองทุกเดือน</li>
                <li>ไม่ต่ออายุภายในวันตัดรอบ รายวิชานั้นจะหมดอายุและปิดการเข้าเรียน กลับมาต่ออายุได้ทุกเมื่อ โดยจ่ายเฉพาะวันที่เหลือของรอบนั้น</li>
                <li>ยกเลิกรายวิชาได้ทุกเมื่อ ไม่คืนเงินรอบที่จ่ายแล้ว แต่เรียนได้ถึงวันตัดรอบที่ชำระไว้</li>
                <li>ส่วนลดโปรโมชั่นได้รับทุกรอบที่ชำระครบจำนวนวิชาตามเงื่อนไขพร้อมกัน</li>
              </ul>
            </section>
            <label htmlFor="agree-terms" className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-card p-5">
              <Checkbox id="agree-terms" className="mt-0.5 h-5 w-5" checked={agreed} onCheckedChange={(value) => setAgreed(value === true)} />
              <span className="font-bold text-foreground">ฉันอ่านและเข้าใจเงื่อนไขสมาชิกรายเดือนแล้ว</span>
            </label>
          </div>
          {summary}
        </div>
      )}

      {step === 3 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
            <div className="mx-auto max-w-sm">
              <h3 className="text-center text-xl font-bold text-foreground">สแกน QR เพื่อชำระเงิน</h3>
              <p className="mb-4 mt-1 text-center text-sm text-muted-foreground">สมาชิกรอบแรก {order.length} รายวิชา</p>
              <MockQrPayment amount={payToday} reference={reference} onPaid={handlePaid} />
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
            <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">รายวิชา</dt><dd className="text-right font-semibold text-foreground">{order.length} รายวิชา</dd></div>
            {quote.courses.map((course) => (
              <div key={course.courseId} className="flex justify-between gap-3 p-4">
                <dt className="text-muted-foreground">{itemOf(course.lines[0].key)?.courseName}</dt>
                <dd className="text-right font-semibold text-foreground">
                  เรียนได้ถึง {formatThaiDate(course.lines[0].cycle.end)}
                  <span className="block text-xs font-normal text-muted-foreground">รอบถัดไป {baht(course.nextMonthly)}/เดือน</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">นี่คือการจำลองขั้นตอนในต้นแบบ ยังไม่มีการตัดเงินหรือบันทึกคำสั่งซื้อจริง</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button variant="outline" onClick={onOpenPayments}>ดูสมาชิกของฉัน</Button>
            <Button onClick={onFinished}>กลับไปเลือกคอร์ส</Button>
          </div>
        </section>
      )}
    </div>
  );
}
