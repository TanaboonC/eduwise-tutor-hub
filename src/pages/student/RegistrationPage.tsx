import { useState } from "react";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowUpRight,
  Check,
  Clock3,
  CreditCard,
  History,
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { availableCourses, type Course, type CourseSubject } from "@/data/courseCatalog";
import { RegistrationHistoryDialog } from "@/components/student/registration/RegistrationHistoryDialog";
import { SubjectDetailsDialog, type SubjectSelection } from "@/components/student/registration/SubjectDetailsDialog";

type PaymentOption = "full" | "installment3" | "installment6";
type InstallmentGrouping = "combined" | "subject";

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
  const [showCheckoutDialog, setShowCheckoutDialog] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<SubjectSelection | null>(null);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("full");
  const [installmentGrouping, setInstallmentGrouping] = useState<InstallmentGrouping>("combined");
  const [installmentCount, setInstallmentCount] = useState<3 | 6>(3);

  const filteredCourses = availableCourses.filter((course) =>
    course.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);
  const installmentAmounts = (price: number, count: number) => {
    const regularAmount = Math.floor(price / count);
    return Array.from({ length: count }, (_, index) => regularAmount + (index < price % count ? 1 : 0));
  };

  const isInCart = (courseId: number, subjectId: string) =>
    cart.some((item) => item.courseId === courseId && item.subjectId === subjectId);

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
    toast({ title: newItems.length ? "เพิ่มทั้งคอร์สในตะกร้าแล้ว" : "คอร์สนี้อยู่ในตะกร้าแล้ว" });
  };

  const removeFromCart = (item: CartItem) => {
    setCart((current) =>
      current.filter((entry) => entry.courseId !== item.courseId || entry.subjectId !== item.subjectId),
    );
  };

  const handleCheckoutAttempt = () => {
    toast({
      title: "ตัวอย่างการชำระเงินพร้อมแล้ว",
      description: "ระบบชำระเงินในโหมดทดสอบพร้อมแล้ว แต่ต้นแบบนี้ยังไม่สร้างรายการชำระหรือผูกกับนักเรียนจริง",
    });
  };

  const openCheckout = () => {
    setShowCartDialog(false);
    setShowCheckoutDialog(true);
  };

  return (
    <StudentLayout title="ลงทะเบียนคอร์ส" description="เลือกซื้อทั้งคอร์สหรือรายวิชาที่สนใจ">
      <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
        ต้นแบบตะกร้าทดลอง: ราคาตามตัวอย่าง ยังไม่มีการตัดเงินจริงหรือบันทึกคำสั่งซื้อ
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
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <Button variant="outline" className="h-11 bg-card" onClick={() => setShowHistoryDialog(true)}>
            <History className="mr-2 h-4 w-4" />
            ดูการชำระเงินของฉัน
          </Button>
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
          <h2 className="text-xl font-bold text-foreground">เลือกคอร์สและรายวิชา</h2>
          <p className="mt-1 text-sm text-muted-foreground">กดที่รายวิชาเพื่อดูรายละเอียดและเนื้อหาการสอนครบทุก EP</p>
        </div>

        {filteredCourses.map((course) => (
          <section
            key={course.id}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6"
            aria-label={course.name}
          >
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="max-w-3xl">
                <h3 className="text-xl font-bold text-foreground">{course.name}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{course.description}</p>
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
                  <p className="text-xs text-muted-foreground">ทั้งคอร์ส 3 วิชา</p>
                  <p className="text-xl font-bold text-primary">฿{course.price.toLocaleString()}</p>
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
                        onClick={() => setSelectedSubject({ course, subject })}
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
                            <h4 className="text-lg font-bold text-foreground">{subject.name}</h4>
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
                          <p className="mt-3 text-sm font-semibold text-primary">ดูรายละเอียดและเนื้อหาการสอน</p>
                        </div>
                      </button>
                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border p-4">
                        <p className="text-lg font-bold text-foreground">฿{subject.price.toLocaleString()}</p>
                        <Button
                          size="sm"
                          variant={inCart ? "secondary" : "outline"}
                          disabled={inCart}
                          onClick={() => addSubjectToCart(course, subject)}
                        >
                          {inCart ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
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

        {!filteredCourses.length && <p className="py-10 text-center text-muted-foreground">ไม่พบคอร์สที่ค้นหา</p>}
        <p className="text-xs text-muted-foreground">
          ราคาและรายการคอร์สที่แสดงเป็นข้อมูลตัวอย่างสำหรับออกแบบหน้าจอ ยังไม่ใช่ราคาขายที่ยืนยันแล้ว
        </p>
      </main>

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
                    <img src={item.image} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{item.subjectName}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.courseName}</p>
                      <p className="mt-1 text-sm font-bold text-foreground">฿{item.price.toLocaleString()}</p>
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
                  <span className="text-sm text-muted-foreground">รวม {cart.length} รายวิชา</span>
                  <span className="text-sm text-muted-foreground">ยอดรวม</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-bold text-foreground">ทั้งหมด</span>
                  <span className="text-2xl font-bold text-primary">฿{cartTotal.toLocaleString()}</span>
                </div>
              </div>
              <DialogFooter>
                <Button className="w-full" size="lg" onClick={openCheckout}>
                  <Wallet className="mr-2 h-4 w-4" />
                  เลือกรูปแบบชำระเงิน
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                <ShoppingCart className="h-7 w-7 text-muted-foreground" />
              </div>
              <p className="mt-4 font-semibold text-foreground">ยังไม่มีรายวิชาในตะกร้า</p>
              <p className="mt-1 text-sm text-muted-foreground">เลือกทั้งคอร์สหรือเพิ่มเฉพาะวิชาที่สนใจ</p>
              <Button variant="outline" className="mt-5" onClick={() => setShowCartDialog(false)}>
                เลือกรายวิชา
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showCheckoutDialog} onOpenChange={setShowCheckoutDialog}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              สรุปรายการและเลือกแผนชำระ
            </DialogTitle>
            <DialogDescription>ตรวจสอบรายวิชาและยอดก่อนดำเนินการ</DialogDescription>
          </DialogHeader>

          {!!cart.length && (
            <div className="space-y-4">
              <div className="divide-y divide-border rounded-xl border border-border">
                {cart.map((item) => (
                  <div
                    key={`checkout-${item.courseId}-${item.subjectId}`}
                    className="flex justify-between gap-4 p-3 text-sm"
                  >
                    <span>
                      <span className="font-semibold">{item.subjectName}</span>
                      <span className="block text-xs text-muted-foreground">{item.courseName}</span>
                    </span>
                    <span className="whitespace-nowrap font-semibold">฿{item.price.toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between p-3 font-bold">
                  <span>ยอดรวม</span>
                  <span className="text-primary">฿{cartTotal.toLocaleString()}</span>
                </div>
              </div>

              <RadioGroup
                value={paymentOption}
                onValueChange={(value) => {
                  setPaymentOption(value as PaymentOption);
                  if (value === "installment3") setInstallmentCount(3);
                  if (value === "installment6") setInstallmentCount(6);
                }}
                className="grid gap-3 sm:grid-cols-3"
              >
                {(
                  [
                    { value: "full", title: "ชำระครั้งเดียว", note: "ชำระยอดรวมทั้งหมด" },
                    { value: "installment3", title: "ผ่อน 3 งวด", note: "แบ่งชำระ 3 เดือน" },
                    { value: "installment6", title: "ผ่อน 6 งวด", note: "แบ่งชำระ 6 เดือน" },
                  ] as const
                ).map((option) => (
                  <Label
                    key={option.value}
                    htmlFor={`cart-${option.value}`}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 ${paymentOption === option.value ? "border-primary bg-primary/5" : "border-border"}`}
                  >
                    <RadioGroupItem value={option.value} id={`cart-${option.value}`} className="mt-1" />
                    <span>
                      <span className="block font-semibold">{option.title}</span>
                      <span className="text-xs text-muted-foreground">{option.note}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>

              {paymentOption !== "full" && (
                <div className="space-y-3 rounded-xl border border-border p-4">
                  <p className="text-sm font-semibold">จำนวนงวด</p>
                  <RadioGroup
                    value={String(installmentCount)}
                    onValueChange={(value) => setInstallmentCount(Number(value) as 3 | 6)}
                    className="grid grid-cols-2 gap-3"
                  >
                    <Label
                      htmlFor="term-3"
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${installmentCount === 3 ? "border-primary bg-primary/5" : "border-border"}`}
                    >
                      <RadioGroupItem id="term-3" value="3" />
                      <span>3 งวด</span>
                    </Label>
                    <Label
                      htmlFor="term-6"
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${installmentCount === 6 ? "border-primary bg-primary/5" : "border-border"}`}
                    >
                      <RadioGroupItem id="term-6" value="6" />
                      <span>6 งวด</span>
                    </Label>
                  </RadioGroup>
                  <p className="font-semibold">วิธีแบ่งยอด</p>
                  <RadioGroup
                    value={installmentGrouping}
                    onValueChange={(value) => setInstallmentGrouping(value as InstallmentGrouping)}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    <Label
                      htmlFor="combined-plan"
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${installmentGrouping === "combined" ? "border-primary bg-primary/5" : "border-border"}`}
                    >
                      <RadioGroupItem id="combined-plan" value="combined" />
                      <span>ผ่อนรวมทั้งตะกร้า</span>
                    </Label>
                    <Label
                      htmlFor="subject-plan"
                      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${installmentGrouping === "subject" ? "border-primary bg-primary/5" : "border-border"}`}
                    >
                      <RadioGroupItem id="subject-plan" value="subject" />
                      <span>แยกผ่อนรายวิชา</span>
                    </Label>
                  </RadioGroup>
                  <p className="text-xs text-muted-foreground">กำหนดชำระแต่ละงวดจะเป็นไปตามรอบที่ Mentor ตั้งค่า</p>
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
                <h4 className="font-semibold">กำหนดชำระตัวอย่าง</h4>
                {paymentOption === "full" ? (
                  <div className="flex justify-between font-semibold">
                    <span>ชำระครั้งเดียว</span>
                    <span className="text-primary">฿{cartTotal.toLocaleString()}</span>
                  </div>
                ) : installmentGrouping === "combined" ? (
                  <div className="space-y-2">
                    {installmentAmounts(cartTotal, installmentCount).map((amount, index) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span>
                          งวดที่ {index + 1}
                          {index === 0 ? " · ชำระก่อนเริ่มเรียน" : ""}
                        </span>
                        <span className="font-semibold">฿{amount.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={`installment-${item.courseId}-${item.subjectId}`}
                        className="border-b border-border pb-2 last:border-0 last:pb-0"
                      >
                        <p className="text-sm font-semibold">
                          {item.subjectName} · ฿{item.price.toLocaleString()}
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                          {installmentAmounts(item.price, installmentCount).map((amount, index) => (
                            <span key={index} className="rounded bg-background p-2 text-center">
                              งวด {index + 1}
                              <br />
                              <b>฿{amount.toLocaleString()}</b>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 font-bold">
                  <span>ยอดรวมตามแผน</span>
                  <span>฿{cartTotal.toLocaleString()}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                พร้อมเพย์จะแสดงเมื่อเปิดใช้กับบัญชีทดสอบและรายการรองรับ
                วิธีชำระเงินจริงจะขึ้นกับช่องทางที่เปิดใช้ในระบบชำระเงิน
              </p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowCheckoutDialog(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleCheckoutAttempt} disabled={!cart.length}>
              <CreditCard className="mr-2 h-4 w-4" />
              ดูขั้นตอนชำระ (ต้นแบบ)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RegistrationHistoryDialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog} />
      <SubjectDetailsDialog
        selection={selectedSubject}
        inCart={selectedSubject ? isInCart(selectedSubject.course.id, selectedSubject.subject.id) : false}
        onClose={() => setSelectedSubject(null)}
        onAddToCart={addSubjectToCart}
      />
    </StudentLayout>
  );
}
