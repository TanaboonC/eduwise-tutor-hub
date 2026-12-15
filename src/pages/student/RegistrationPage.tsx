import { useState } from "react";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowUpRight,
  Check,
  Clock3,
  Layers3,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import {
  availableCourses,
  type Course,
  type CourseSubject,
} from "@/data/courseCatalog";
import { RegistrationHistoryDialog } from "@/components/student/registration/RegistrationHistoryDialog";
import { CheckoutFlow } from "@/components/student/registration/CheckoutFlow";
import {
  QrPaymentDialog,
  type QrPaymentRequest,
} from "@/components/student/registration/MockQrPayment";
import {
  PaymentNotificationBell,
  type PaymentNotification,
} from "@/components/student/registration/PaymentNotificationBell";
import {
  SubjectDetailsDialog,
  type SubjectSelection,
} from "@/components/student/registration/SubjectDetailsDialog";

const shortDate = (daysFromToday: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
};

const createDemoNotifications = (): PaymentNotification[] => [
  {
    id: "1-math-2",
    tone: "due",
    title: "งวดที่ 2 คณิตศาสตร์ ครบกำหนดวันนี้",
    payTitle: "คณิตศาสตร์ งวดที่ 2",
    payDetail: "ตะลุยโจทย์ปัญหา ม.4",
    amount: 1666,
    meta: `ชำระได้ถึง ${shortDate(10)} · เมื่อสักครู่`,
    secondaryAction: "cancel",
    read: false,
  },
  {
    id: "2-english-2",
    tone: "soon",
    title: "อีก 3 วัน ครบกำหนดงวด 2 ภาษาอังกฤษ ติวเข้มเนื้อหา ม.4",
    payTitle: "ภาษาอังกฤษ งวดที่ 2",
    payDetail: "ติวเข้มเนื้อหา ม.4",
    amount: 1000,
    meta: `ครบกำหนด ${shortDate(3)} · ชำระได้ถึง ${shortDate(13)} · วันนี้ 08:00`,
    secondaryAction: "details",
    read: false,
  },
];

type CartItem = {
  courseId: number;
  courseName: string;
  subjectId: string;
  subjectName: string;
  price: number;
  image: string;
  imageAlt: string;
};

export default function RegistrationPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCartDialog, setShowCartDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [view, setView] = useState<"browse" | "checkout">("browse");
  const [notifications, setNotifications] = useState(createDemoNotifications);
  const [qrRequest, setQrRequest] = useState<QrPaymentRequest | null>(null);
  const [paidKeys, setPaidKeys] = useState<string[]>([]);
  const [paymentSelection, setPaymentSelection] = useState<string[]>([]);
  const [selectedSubject, setSelectedSubject] =
    useState<SubjectSelection | null>(null);

  const filteredCourses = availableCourses.filter((course) =>
    course.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);
  const isInCart = (courseId: number, subjectId: string) =>
    cart.some(
      (item) => item.courseId === courseId && item.subjectId === subjectId,
    );

  const addSubjectToCart = (course: Course, subject: CourseSubject) => {
    if (isInCart(course.id, subject.id)) return;
    setCart((current) => [
      ...current,
      {
        courseId: course.id,
        courseName: course.name,
        subjectId: subject.id,
        subjectName: subject.name,
        price: subject.price,
        image: subject.image,
        imageAlt: subject.imageAlt,
      },
    ]);
    toast({
      title: "เพิ่มรายวิชาในตะกร้าแล้ว",
      description: `${course.name} · ${subject.name}`,
    });
  };

  const addWholeCourseToCart = (course: Course) => {
    const newItems = course.subjects
      .filter((subject) => !isInCart(course.id, subject.id))
      .map((subject) => ({
        courseId: course.id,
        courseName: course.name,
        subjectId: subject.id,
        subjectName: subject.name,
        price: subject.price,
        image: subject.image,
        imageAlt: subject.imageAlt,
      }));
    if (newItems.length) setCart((current) => [...current, ...newItems]);
    toast({
      title: newItems.length
        ? "เพิ่มทั้งคอร์สในตะกร้าแล้ว"
        : "คอร์สนี้อยู่ในตะกร้าแล้ว",
    });
  };

  const removeFromCart = (item: CartItem) => {
    setCart((current) =>
      current.filter(
        (entry) =>
          entry.courseId !== item.courseId ||
          entry.subjectId !== item.subjectId,
      ),
    );
  };

  const openCheckout = () => {
    setShowCartDialog(false);
    setView("checkout");
  };

  const openPayments = (selection: string[] = []) => {
    setPaymentSelection(selection);
    setShowHistoryDialog(true);
  };

  const handleQrPaid = (request: QrPaymentRequest) => {
    const ids = request.itemIds ?? [request.id];
    setPaidKeys((current) => [...new Set([...current, ...ids])]);
    setPaymentSelection([]);
    setNotifications((current) =>
      current.filter((notification) => !ids.includes(notification.id)),
    );
  };

  const markAllRead = () =>
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true })),
    );

  return (
    <StudentLayout
      title="ลงทะเบียนคอร์ส"
      description="เลือกซื้อทั้งคอร์สหรือรายวิชาที่สนใจ"
      actions={
        <>
          <Button
            variant="outline"
            size="icon"
            className="h-11 w-11 bg-card"
            aria-label="การชำระเงินของฉัน"
            title="การชำระเงินของฉัน"
            onClick={() => openPayments()}
          >
            <Wallet className="h-5 w-5" />
          </Button>
          <PaymentNotificationBell
            notifications={notifications}
            onMarkAllRead={markAllRead}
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
          onFinished={() => {
            setCart([]);
            setView("browse");
          }}
          onOpenPayments={() => openPayments()}
        />
      ) : (
        <>
          <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
            ต้นแบบตะกร้าทดลอง: ราคาตามตัวอย่าง
            ยังไม่มีการตัดเงินจริงหรือบันทึกคำสั่งซื้อ
            เมื่อเชื่อมระบบจริงจะแสดงเฉพาะช่องทางชำระเงินที่เปิดใช้แล้ว
          </div>

          <div className="mb-8 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ค้นหาคอร์ส..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-11 bg-card pl-10"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <div className="relative shrink-0">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 bg-card"
                  aria-label={`เปิดตะกร้า มี ${cart.length} รายวิชา`}
                  onClick={() => setShowCartDialog(true)}
                >
                  <ShoppingCart className="h-5 w-5" />
                </Button>
                {cart.length > 0 && (
                  <span
                    aria-live="polite"
                    className="pointer-events-none absolute -right-2 -top-2 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold leading-5 text-destructive-foreground shadow-sm"
                  >
                    {cart.length} วิชา
                  </span>
                )}
              </div>
            </div>
          </div>

          <main className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                เลือกคอร์สและรายวิชา
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                กดที่รายวิชาเพื่อดูรายละเอียดและเนื้อหาการสอนครบทุก EP
              </p>
            </div>

            {filteredCourses.map((course) => (
              <section
                key={course.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6"
                aria-label={course.name}
              >
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="max-w-3xl">
                    <h3 className="text-xl font-bold text-foreground">
                      {course.name}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {course.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {course.features.map((feature) => (
                        <span
                          key={feature}
                          className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 xl:justify-end">
                    <div className="xl:text-right">
                      <p className="text-xs text-muted-foreground">
                        ทั้งคอร์ส 3 วิชา
                      </p>
                      <p className="text-xl font-bold text-primary">
                        ฿{course.price.toLocaleString()}
                      </p>
                    </div>
                    <Button onClick={() => addWholeCourseToCart(course)}>
                      <Plus className="mr-2 h-4 w-4" />
                      เพิ่มทั้งคอร์ส
                    </Button>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                  {course.subjects.map((subject) => {
                    const inCart = isInCart(course.id, subject.id);
                    return (
                      <article
                        key={subject.id}
                        className="group flex overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-card"
                      >
                        <div className="flex w-full flex-col">
                          <button
                            type="button"
                            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() =>
                              setSelectedSubject({ course, subject })
                            }
                            aria-label={`ดูรายละเอียดวิชา${subject.name} ในคอร์ส${course.name}`}
                          >
                            <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                              <img
                                src={subject.image}
                                alt={subject.imageAlt}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <span className="absolute right-3 top-3 rounded-full bg-card/95 px-3 py-1 text-xs font-bold text-card-foreground shadow-sm">
                                {subject.lessons.length} EP
                              </span>
                            </div>
                            <div className="p-4 pb-3">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-lg font-bold text-foreground">
                                  {subject.name}
                                </h4>
                                <ArrowUpRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                              </div>
                              <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
                                {subject.shortDescription}
                              </p>
                              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1.5">
                                  <Layers3 className="h-3.5 w-3.5 text-primary" />
                                  ทั้งหมด {subject.lessons.length} EP
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock3 className="h-3.5 w-3.5 text-primary" />
                                  45 นาที/EP
                                </span>
                              </div>
                              <p className="mt-3 text-sm font-semibold text-primary">
                                ดูรายละเอียดและเนื้อหาการสอน
                              </p>
                            </div>
                          </button>
                          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border p-4">
                            <p className="text-lg font-bold text-foreground">
                              ฿{subject.price.toLocaleString()}
                            </p>
                            <Button
                              size="sm"
                              variant={inCart ? "secondary" : "outline"}
                              disabled={inCart}
                              onClick={() => addSubjectToCart(course, subject)}
                            >
                              {inCart ? (
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                              ) : (
                                <Plus className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              {inCart ? "เพิ่มแล้ว" : "เพิ่มรายวิชา"}
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}

            {!filteredCourses.length && (
              <p className="py-10 text-center text-muted-foreground">
                ไม่พบคอร์สที่ค้นหา
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              ราคาและรายการคอร์สที่แสดงเป็นข้อมูลตัวอย่างสำหรับออกแบบหน้าจอ
              ยังไม่ใช่ราคาขายที่ยืนยันแล้ว
            </p>
          </main>
        </>
      )}

      <Dialog open={showCartDialog} onOpenChange={setShowCartDialog}>
        <DialogContent className="max-w-xl bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              ตะกร้าของฉัน
            </DialogTitle>
            <DialogDescription>
              {cart.length
                ? `เลือกไว้ ${cart.length} รายวิชา ตรวจสอบรายการก่อนเลือกแผนชำระเงิน`
                : "รายวิชาที่เลือกจะแสดงที่นี่"}
            </DialogDescription>
          </DialogHeader>
          {cart.length ? (
            <>
              <div className="max-h-[45vh] space-y-3 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={`${item.courseId}-${item.subjectId}`}
                    className="flex items-center gap-3 rounded-xl border border-border p-3"
                  >
                    <img
                      src={item.image}
                      alt=""
                      className="h-14 w-20 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">
                        {item.subjectName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.courseName}
                      </p>
                      <p className="mt-1 text-sm font-bold text-foreground">
                        ฿{item.price.toLocaleString()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`นำ ${item.subjectName} ออกจากตะกร้า`}
                      onClick={() => removeFromCart(item)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    รวม {cart.length} รายวิชา
                  </span>
                  <span className="text-sm text-muted-foreground">ยอดรวม</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-bold text-foreground">ทั้งหมด</span>
                  <span className="text-2xl font-bold text-primary">
                    ฿{cartTotal.toLocaleString()}
                  </span>
                </div>
              </div>
              <DialogFooter>
                <Button className="w-full" size="lg" onClick={openCheckout}>
                  <Wallet className="mr-2 h-4 w-4" />
                  เลือกวิธีชำระเงิน
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <ShoppingCart className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="mt-4 font-semibold text-foreground">
                ยังไม่มีรายวิชาในตะกร้า
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                เลือกทั้งคอร์สหรือเพิ่มเฉพาะวิชาที่สนใจ
              </p>
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => setShowCartDialog(false)}
              >
                เลือกรายวิชา
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <RegistrationHistoryDialog
        open={showHistoryDialog}
        onOpenChange={setShowHistoryDialog}
        onPay={setQrRequest}
        paidKeys={paidKeys}
        initialSelection={paymentSelection}
      />
      <QrPaymentDialog
        request={qrRequest}
        onClose={() => setQrRequest(null)}
        onPaid={handleQrPaid}
      />
      <SubjectDetailsDialog
        selection={selectedSubject}
        inCart={
          selectedSubject
            ? isInCart(selectedSubject.course.id, selectedSubject.subject.id)
            : false
        }
        onClose={() => setSelectedSubject(null)}
        onAddToCart={addSubjectToCart}
      />
    </StudentLayout>
  );
}
