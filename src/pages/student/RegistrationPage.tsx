import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle, Clock3, Layers3, Plus, Route, Search, ShoppingCart, Tag, Trash2, UserRound, Wallet } from "lucide-react";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { availableCourses, type Course, type CourseSubject } from "@/data/courseCatalog";
import { cycleSettingOf, defaultCycleSetting, useRegistrationSettings } from "@/data/registrationSettings";
import { cycleCharge, diffDays, firstCycle, quoteOrder, renewalCycle, subscriptionStatus, type Promotion } from "@/lib/subscription";
import { CheckoutFlow, type CheckoutResult } from "@/components/student/registration/CheckoutFlow";
import { MySubscriptionsDialog } from "@/components/student/registration/MySubscriptionsDialog";
import { QrPaymentDialog, type QrPaymentRequest } from "@/components/student/registration/MockQrPayment";
import { PaymentNotificationBell, type PaymentNotification } from "@/components/student/registration/PaymentNotificationBell";
import { SubjectDetailsDialog, type SubjectSelection } from "@/components/student/registration/SubjectDetailsDialog";
import {
  baht,
  createDemoPayments,
  createDemoSubscriptions,
  findSubject,
  formatThaiDate,
  subscriptionKey,
  type DemoPayment,
  type DemoSubscription,
} from "@/components/student/registration/subscriptionDemo";

type CartItem = {
  courseId: number;
  courseName: string;
  subjectId: string;
  subjectName: string;
  price: number;
  image: string;
  imageAlt: string;
};

const promotionText = (promotion: Promotion) =>
  `สมัครครบ ${promotion.minSubjects} วิชา ลด ${promotion.discountType === "percent" ? `${promotion.discountValue}%` : `${baht(promotion.discountValue)}/เดือน`}`;

export default function RegistrationPage() {
  const settings = useRegistrationSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [today] = useState(() => new Date());
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCartDialog, setShowCartDialog] = useState(false);
  const [showPayments, setShowPayments] = useState(false);
  const [view, setView] = useState<"browse" | "checkout">("browse");
  const [subscriptions, setSubscriptions] = useState<DemoSubscription[]>(() => createDemoSubscriptions(today, defaultCycleSetting.cutoffDay));
  const [payments, setPayments] = useState<DemoPayment[]>(() => createDemoPayments(createDemoSubscriptions(today, defaultCycleSetting.cutoffDay)));
  const [readIds, setReadIds] = useState<string[]>([]);
  const [qrRequest, setQrRequest] = useState<QrPaymentRequest | null>(null);
  const [paymentSelection, setPaymentSelection] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectSelection | null>(null);

  const searchQuery = searchParams.get("q") ?? "";
  const activeCourse = availableCourses.find((course) => String(course.id) === searchParams.get("path")) ?? null;
  const filteredCourses = availableCourses.filter((course) => course.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const setParam = (name: string, value: string | null) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    });

  const bundleOf = (courseId: number) =>
    settings.promotions
      .filter((promotion) => promotion.isActive && !promotion.code && promotion.courseId === String(courseId))
      .sort((a, b) => a.minSubjects - b.minSubjects)[0];

  const isInCart = (courseId: number, subjectId: string) => cart.some((item) => item.courseId === courseId && item.subjectId === subjectId);
  /** สมาชิกที่ยังไม่หมดอายุของรายวิชานี้ */
  const activeSubscription = (courseId: number, subjectId: string) =>
    subscriptions.find((item) => item.key === subscriptionKey(courseId, subjectId) && diffDays(item.paidThrough, today) >= 0);
  const hasSubscription = (courseId: number, subjectId: string) => subscriptions.some((item) => item.key === subscriptionKey(courseId, subjectId));

  const toCartItem = (course: Course, subject: CourseSubject): CartItem => ({
    courseId: course.id,
    courseName: course.name,
    subjectId: subject.id,
    subjectName: subject.name,
    price: subject.price,
    image: subject.image,
    imageAlt: subject.imageAlt,
  });

  const addSubjectToCart = (course: Course, subject: CourseSubject) => {
    if (isInCart(course.id, subject.id)) return;
    if (hasSubscription(course.id, subject.id)) {
      openPayments([subscriptionKey(course.id, subject.id)]);
      return;
    }
    setCart((current) => [...current, toCartItem(course, subject)]);
    toast({ title: "เพิ่มรายวิชาในตะกร้าแล้ว", description: `${course.name} · ${subject.name}` });
  };

  const addWholeCourseToCart = (course: Course) => {
    const newItems = course.subjects
      .filter((subject) => !isInCart(course.id, subject.id) && !hasSubscription(course.id, subject.id))
      .map((subject) => toCartItem(course, subject));
    if (newItems.length) setCart((current) => [...current, ...newItems]);
    toast({ title: newItems.length ? `เพิ่ม ${newItems.length} วิชาในตะกร้าแล้ว` : "ทุกวิชาอยู่ในตะกร้าหรือเป็นสมาชิกอยู่แล้ว" });
  };

  const removeFromCart = (item: CartItem) =>
    setCart((current) => current.filter((entry) => entry.courseId !== item.courseId || entry.subjectId !== item.subjectId));

  const cartQuote = useMemo(
    () =>
      quoteOrder(
        cart.map((item) => ({
          key: subscriptionKey(item.courseId, item.subjectId),
          courseId: String(item.courseId),
          monthlyPrice: item.price,
          cycle: firstCycle(today, cycleSettingOf(settings, item.courseId).cutoffDay),
        })),
        settings.promotions,
      ),
    [cart, settings, today],
  );
  const cartMonthly = cartQuote.courses.reduce((sum, course) => sum + course.nextMonthly, 0);

  const openPayments = (selection: string[] = []) => {
    setPaymentSelection(selection);
    setShowPayments(true);
  };

  const recordPayment = (courseId: number, subjectId: string, paidThrough: Date, amount: number, label: string) => {
    const found = findSubject(courseId, subjectId);
    if (!found) return;
    const key = subscriptionKey(courseId, subjectId);
    setSubscriptions((current) =>
      current.some((item) => item.key === key)
        ? current.map((item) => (item.key === key ? { ...item, paidThrough, cancelled: false } : item))
        : [...current, { key, courseId, subjectId, paidThrough, cancelled: false }],
    );
    setPayments((current) => [
      ...current,
      { id: `${key}-${Date.now()}-${current.length}`, date: new Date(), subject: found.subject.name, course: found.course.name, label, amount, demo: true },
    ]);
  };

  const handleCheckoutPaid = (result: CheckoutResult) => {
    result.lines.forEach((line) => recordPayment(line.courseId, line.subjectId, line.paidThrough, line.amount, "สมัครสมาชิกรอบแรก"));
    setCart([]);
  };

  const handleQrPaid = (request: QrPaymentRequest) => {
    const keys = request.itemIds ?? [];
    const lines = subscriptions
      .filter((item) => keys.includes(item.key))
      .flatMap((item) => {
        const found = findSubject(item.courseId, item.subjectId);
        if (!found) return [];
        const cycle = renewalCycle(today, item.paidThrough, cycleSettingOf(settings, item.courseId).cutoffDay);
        return [{ item, cycle, price: found.subject.price }];
      });
    const quote = quoteOrder(
      lines.map((line) => ({ key: line.item.key, courseId: String(line.item.courseId), monthlyPrice: line.price, cycle: line.cycle })),
      settings.promotions,
    );
    quote.courses.forEach((course) =>
      course.lines.forEach((line) => {
        const source = lines.find((entry) => entry.item.key === line.key);
        if (!source) return;
        recordPayment(source.item.courseId, source.item.subjectId, line.cycle.end, course.gross ? Math.round((course.total * line.charge) / course.gross) : 0, "ต่ออายุสมาชิกรายเดือน");
      }),
    );
    setPaymentSelection([]);
  };

  const notifications: PaymentNotification[] = subscriptions
    .filter((item) => !item.cancelled)
    .flatMap((item) => {
      const found = findSubject(item.courseId, item.subjectId);
      if (!found) return [];
      const setting = cycleSettingOf(settings, item.courseId);
      const status = subscriptionStatus(today, item.paidThrough, setting.reminderDays);
      if (status === "active") return [];
      const cycle = renewalCycle(today, item.paidThrough, setting.cutoffDay);
      const daysLeft = diffDays(item.paidThrough, today);
      const expired = status === "expired";
      return [
        {
          id: item.key,
          tone: expired ? ("due" as const) : ("soon" as const),
          title: expired
            ? `สมาชิก${found.subject.name} ${found.course.name} หมดอายุแล้ว`
            : daysLeft === 0
              ? `สมาชิก${found.subject.name} ${found.course.name} หมดอายุวันนี้`
              : `อีก ${daysLeft} วัน สมาชิก${found.subject.name} ${found.course.name} จะหมดอายุ`,
          payTitle: `ต่ออายุ ${found.subject.name}`,
          payDetail: found.course.name,
          amount: cycleCharge(found.subject.price, cycle),
          meta: expired
            ? `หมดอายุเมื่อ ${formatThaiDate(item.paidThrough, false)} · ต่ออายุเพื่อเรียนถึง ${formatThaiDate(cycle.end, false)}`
            : `ต่ออายุได้ถึง ${formatThaiDate(item.paidThrough, false)}`,
          secondaryAction: "details" as const,
          read: readIds.includes(item.key),
        },
      ];
    });

  const subjectAction = (course: Course, subject: CourseSubject) => {
    const subscription = activeSubscription(course.id, subject.id);
    const expired = !subscription && hasSubscription(course.id, subject.id);
    const inCart = isInCart(course.id, subject.id);
    if (subscription) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
          <CheckCircle className="h-3.5 w-3.5" />เป็นสมาชิกถึง {formatThaiDate(subscription.paidThrough, false)}
        </span>
      );
    }
    return (
      <Button size="sm" variant={inCart ? "secondary" : expired ? "outline" : "default"} disabled={inCart} onClick={() => addSubjectToCart(course, subject)}>
        {inCart ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
        {inCart ? "เพิ่มแล้ว" : expired ? "ต่ออายุสมาชิก" : "สมัครสมาชิก"}
      </Button>
    );
  };

  const cartButton = (
    <div className="relative shrink-0">
      <Button variant="outline" size="icon" className="h-11 w-11 bg-card" aria-label={`เปิดตะกร้า มี ${cart.length} รายวิชา`} onClick={() => setShowCartDialog(true)}>
        <ShoppingCart className="h-5 w-5" />
      </Button>
      {cart.length > 0 && (
        <span aria-live="polite" className="pointer-events-none absolute -right-2 -top-2 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold leading-5 text-destructive-foreground shadow-sm">
          {cart.length} วิชา
        </span>
      )}
    </div>
  );

  return (
    <StudentLayout
      title="ลงทะเบียนคอร์ส"
      description="เลือกเส้นทางการเรียนรู้ แล้วสมัครสมาชิกรายเดือนเฉพาะรายวิชาที่ต้องการ"
      actions={
        <>
          <Button variant="outline" size="icon" className="h-11 w-11 bg-card" aria-label="สมาชิกและการชำระเงินของฉัน" title="สมาชิกและการชำระเงินของฉัน" onClick={() => openPayments()}>
            <Wallet className="h-5 w-5" />
          </Button>
          <PaymentNotificationBell
            notifications={notifications}
            onMarkAllRead={() => setReadIds(notifications.map((notification) => notification.id))}
            onPay={(notification) => openPayments([notification.id])}
            onCancelSubject={() => openPayments()}
            onViewDetails={() => openPayments()}
          />
        </>
      }
    >
      {view === "checkout" ? (
        <CheckoutFlow
          items={cart}
          onBackToCart={() => {
            setView("browse");
            setShowCartDialog(true);
          }}
          onPaid={handleCheckoutPaid}
          onFinished={() => setView("browse")}
          onOpenPayments={() => openPayments()}
        />
      ) : activeCourse ? (
        PathDetail()
      ) : (
        <>
          <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
            ต้นแบบทดลอง: ราคาและโปรโมชั่นเป็นตัวอย่าง ยังไม่มีการตัดเงินจริงหรือบันทึกการสมัคร
          </div>

          <div className="mb-8 flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="ค้นหาคอร์ส..." value={searchQuery} onChange={(event) => setParam("q", event.target.value || null)} className="h-11 bg-card pl-10" />
            </div>
            {cartButton}
          </div>

          <main className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-foreground">เส้นทางการเรียนรู้</h2>
              <p className="mt-1 text-sm text-muted-foreground">แต่ละเส้นทางประกอบด้วยหลายรายวิชา เลือกสมัครทีละวิชาหรือครบทั้งเส้นทางก็ได้</p>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              {filteredCourses.map((course) => {
                const bundle = bundleOf(course.id);
                const totalEp = course.subjects.reduce((sum, subject) => sum + subject.lessons.length, 0);
                const owned = course.subjects.filter((subject) => activeSubscription(course.id, subject.id)).length;
                return (
                  <article key={course.id} aria-label={course.name} className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-card">
                    <button type="button" className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setParam("path", String(course.id))} aria-label={`ดูเส้นทาง ${course.name}`}>
                      <div className="relative grid h-40 grid-cols-3 gap-0.5 overflow-hidden bg-muted">
                        {course.subjects.map((subject) => (
                          <img key={subject.id} src={subject.image} alt={subject.imageAlt} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        ))}
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1 text-xs font-bold text-card-foreground shadow-sm">
                          <Route className="h-3.5 w-3.5 text-primary" />เส้นทางการเรียนรู้
                        </span>
                        {bundle && (
                          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground shadow-sm">
                            <Tag className="h-3.5 w-3.5" />{promotionText(bundle)}
                          </span>
                        )}
                      </div>
                      <div className="p-5 pb-3">
                        <h3 className="text-xl font-bold text-foreground">{course.name}</h3>
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{course.description}</p>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5"><Layers3 className="h-3.5 w-3.5 text-primary" />{course.subjects.length} รายวิชา · {totalEp} EP</span>
                          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-primary" />{course.duration}</span>
                          <span className="inline-flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5 text-primary" />{course.teacher}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {course.subjects.map((subject) => (
                            <span key={subject.id} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">{subject.name}</span>
                          ))}
                        </div>
                      </div>
                    </button>
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-border p-5">
                      <div>
                        <p className="text-xs text-muted-foreground">{owned ? `เป็นสมาชิกอยู่ ${owned}/${course.subjects.length} วิชา` : "สมาชิกรายเดือน เริ่มต้น"}</p>
                        <p className="text-xl font-bold text-foreground">
                          {baht(Math.min(...course.subjects.map((subject) => subject.price)))}
                          <span className="text-sm font-semibold text-muted-foreground"> /วิชา/เดือน</span>
                        </p>
                      </div>
                      <Button onClick={() => setParam("path", String(course.id))}>
                        ดูเส้นทาง<ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>

            {!filteredCourses.length && <p className="py-10 text-center text-muted-foreground">ไม่พบคอร์สที่ค้นหา</p>}
          </main>
        </>
      )}

      <Dialog open={showCartDialog} onOpenChange={setShowCartDialog}>
        <DialogContent className="max-w-xl bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5 text-primary" />ตะกร้าของฉัน</DialogTitle>
            <DialogDescription>{cart.length ? `เลือกไว้ ${cart.length} รายวิชา ราคาเป็นสมาชิกรายเดือนต่อวิชา` : "รายวิชาที่เลือกจะแสดงที่นี่"}</DialogDescription>
          </DialogHeader>
          {cart.length ? (
            <>
              <div className="max-h-[45vh] space-y-3 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={`${item.courseId}-${item.subjectId}`} className="flex items-center gap-3 rounded-xl border border-border p-3">
                    <img src={item.image} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{item.subjectName}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.courseName}</p>
                      <p className="mt-1 text-sm font-bold text-foreground">{baht(item.price)}<span className="font-normal text-muted-foreground"> /เดือน</span></p>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={`นำ ${item.subjectName} ออกจากตะกร้า`} onClick={() => removeFromCart(item)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4 text-sm">
                {cartQuote.courses.filter((course) => course.bundle).map((course) => (
                  <p key={course.courseId} className="flex items-center gap-2 font-semibold text-success"><Tag className="h-4 w-4" />ได้โปรโมชั่น {course.bundle?.name}</p>
                ))}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">รายเดือนหลังส่วนลด</span>
                  <span className="font-semibold text-foreground" data-testid="cart-monthly">{baht(cartMonthly)}/เดือน</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">ชำระรอบแรกวันนี้</span>
                  <span className="text-2xl font-bold text-primary" data-testid="cart-today">{baht(cartQuote.total)}</span>
                </div>
                <p className="text-xs text-muted-foreground">รอบแรกคิดตามจำนวนวันที่เหลือถึงวันตัดรอบของคอร์ส</p>
              </div>
              <DialogFooter>
                <Button className="w-full" size="lg" onClick={() => { setShowCartDialog(false); setView("checkout"); }}>
                  <Wallet className="mr-2 h-4 w-4" />ดำเนินการสมัครสมาชิก
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted"><ShoppingCart className="h-7 w-7 text-muted-foreground" /></div>
              <p className="mt-4 font-semibold text-foreground">ยังไม่มีรายวิชาในตะกร้า</p>
              <p className="mt-1 text-sm text-muted-foreground">เลือกเส้นทางการเรียนรู้ แล้วเพิ่มรายวิชาที่สนใจ</p>
              <Button variant="outline" className="mt-5" onClick={() => setShowCartDialog(false)}>เลือกรายวิชา</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <MySubscriptionsDialog
        open={showPayments}
        onOpenChange={setShowPayments}
        subscriptions={subscriptions}
        payments={payments}
        initialSelection={paymentSelection}
        onPay={setQrRequest}
        onSetCancelled={(key, cancelled) => setSubscriptions((current) => current.map((item) => (item.key === key ? { ...item, cancelled } : item)))}
      />
      <QrPaymentDialog request={qrRequest} onClose={() => setQrRequest(null)} onPaid={handleQrPaid} />
      <SubjectDetailsDialog
        selection={selectedSubject}
        inCart={selectedSubject ? isInCart(selectedSubject.course.id, selectedSubject.subject.id) || !!activeSubscription(selectedSubject.course.id, selectedSubject.subject.id) : false}
        onClose={() => setSelectedSubject(null)}
        onAddToCart={addSubjectToCart}
      />
    </StudentLayout>
  );

  function PathDetail() {
    const course = activeCourse as Course;
    const bundle = bundleOf(course.id);
    const setting = cycleSettingOf(settings, course.id);
    const cycle = firstCycle(today, setting.cutoffDay);
    const monthly = quoteOrder(
      course.subjects.map((subject) => ({ key: subject.id, courseId: String(course.id), monthlyPrice: subject.price, cycle: { ...cycle, days: cycle.cycleDays, fullCycles: 0, kind: "full" as const } })),
      settings.promotions,
    );
    const totalEp = course.subjects.reduce((sum, subject) => sum + subject.lessons.length, 0);
    const remaining = course.subjects.filter((subject) => !isInCart(course.id, subject.id) && !hasSubscription(course.id, subject.id)).length;

    return (
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground" onClick={() => setParam("path", null)}>
            <ArrowLeft className="h-4 w-4" />เส้นทางการเรียนรู้ทั้งหมด
          </button>
          {cartButton}
        </div>

        <section className="overflow-hidden rounded-3xl bg-foreground text-background shadow-card">
          <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background/15 px-3 py-1 text-xs font-bold"><Route className="h-3.5 w-3.5" />เส้นทางการเรียนรู้</span>
              <h2 className="mt-3 text-2xl font-bold sm:text-3xl">{course.name}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-background/80">{course.description}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-background/90">
                <span className="inline-flex items-center gap-1.5"><Layers3 className="h-4 w-4" />{course.subjects.length} รายวิชา · {totalEp} EP</span>
                <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4" />{course.duration}</span>
                <span className="inline-flex items-center gap-1.5"><UserRound className="h-4 w-4" />{course.teacher}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {course.features.map((feature) => (
                  <span key={feature} className="rounded-full border border-background/30 px-2.5 py-1 text-xs font-medium">{feature}</span>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-card p-5 text-card-foreground">
              <p className="text-xs font-semibold text-muted-foreground">สมัครครบทั้งเส้นทาง {course.subjects.length} วิชา</p>
              {monthly.discount > 0 && <p className="mt-2 text-sm text-muted-foreground line-through">{baht(course.price)}/เดือน</p>}
              <p className="text-3xl font-bold text-foreground" data-testid="path-monthly">
                {baht(monthly.total)}<span className="text-sm font-semibold text-muted-foreground"> /เดือน</span>
              </p>
              {bundle && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-bold text-destructive"><Tag className="h-3.5 w-3.5" />{promotionText(bundle)}</p>}
              <Button className="mt-4 w-full" disabled={!remaining} onClick={() => addWholeCourseToCart(course)}>
                <Plus className="mr-2 h-4 w-4" />{remaining ? "สมัครทุกวิชาในเส้นทาง" : "เลือกครบทุกวิชาแล้ว"}
              </Button>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                ตัดรอบทุกวันที่ {setting.cutoffDay} · สมัครวันนี้จ่ายรอบแรกตามจำนวนวันที่เหลือ ยกเลิกรายวิชาได้ทุกเดือน
              </p>
            </div>
          </div>
        </section>

        <h3 className="mt-8 text-xl font-bold text-foreground">รายวิชาในเส้นทางนี้</h3>
        <p className="mt-1 text-sm text-muted-foreground">สมัครสมาชิกทีละวิชาได้ แต่ละวิชาแบ่งเนื้อหาเป็น EP</p>

        <ol className="mt-5 space-y-4">
          {course.subjects.map((subject, index) => (
            <li key={subject.id} className="relative flex gap-3 sm:gap-4">
              <div className="flex flex-col items-center">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage-dark text-sm font-bold text-white">{index + 1}</span>
                {index < course.subjects.length - 1 && <span className="mt-2 w-0.5 flex-1 rounded bg-border" />}
              </div>
              <article aria-label={subject.name} className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                  <button type="button" className="shrink-0 overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setSelectedSubject({ course, subject })} aria-label={`ดูรายละเอียดวิชา${subject.name}`}>
                    <img src={subject.image} alt={subject.imageAlt} className="aspect-[16/9] w-full object-cover sm:w-44" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h4 className="text-lg font-bold text-foreground">{subject.name}</h4>
                      <p className="text-lg font-bold text-foreground">{baht(subject.price)}<span className="text-sm font-semibold text-muted-foreground"> /เดือน</span></p>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{subject.shortDescription}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5"><Layers3 className="h-3.5 w-3.5 text-primary" />ทั้งหมด {subject.lessons.length} EP</span>
                      <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-primary" />45 นาที/EP</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {subjectAction(course, subject)}
                      <Button size="sm" variant="ghost" onClick={() => setSelectedSubject({ course, subject })}>ดูรายละเอียดวิชา</Button>
                    </div>
                  </div>
                </div>
                <Accordion type="single" collapsible className="border-t border-border px-4 sm:px-5">
                  <AccordionItem value="ep" className="border-b-0">
                    <AccordionTrigger className="py-3 text-sm font-semibold text-foreground hover:no-underline">เนื้อหา {subject.lessons.length} EP ของวิชา{subject.name}</AccordionTrigger>
                    <AccordionContent>
                      <ol className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                        {subject.lessons.map((lesson) => (
                          <li key={lesson.ep} className="flex gap-2 text-sm text-foreground">
                            <span className="w-11 shrink-0 font-semibold text-muted-foreground">EP {lesson.ep}</span>
                            <span>{lesson.title}</span>
                          </li>
                        ))}
                      </ol>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </article>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-muted-foreground">ราคาและโปรโมชั่นที่แสดงเป็นข้อมูลตัวอย่างสำหรับออกแบบหน้าจอ ยังไม่ใช่ราคาขายที่ยืนยันแล้ว</p>
      </div>
    );
  }
}
