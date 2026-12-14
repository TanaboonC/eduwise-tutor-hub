import { useState } from "react";
import { StudentLayout } from "@/components/student/StudentLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  User, 
  Clock, 
  DollarSign,
  CheckCircle,
  ShoppingCart,
  BookOpen,
  CreditCard,
  Wallet,
  AlertTriangle,
  Bell,
  Calendar,
  Trash2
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

const availableCourses = [
  {
    id: 1,
    name: "ตะลุยโจทย์ปัญหา ม.4",
    teacher: "อ.ประเสริฐ ศิริวัน",
    price: 15000,
    duration: "3 เดือน",
    description: "คอร์สฝึกทำโจทย์ปัญหาครบทุกวิชา: คณิต วิทย์ อังกฤษ",
    subjects: [
      { id: "math", name: "คณิตศาสตร์", price: 5000 },
      { id: "science", name: "วิทยาศาสตร์", price: 5000 },
      { id: "english", name: "ภาษาอังกฤษ", price: 5000 },
    ],
    rating: 4.9,
    students: 120,
    features: ["เรียนสด", "ทดสอบประจำสัปดาห์", "ติวเดี่ยว 1-on-1"],
    color: "bg-primary"
  },
  {
    id: 2,
    name: "ติวเข้มเนื้อหา ม.4",
    teacher: "อ.นารี ทวีพงษ์",
    price: 18000,
    duration: "4 เดือน",
    description: "คอร์สติวเข้มเนื้อหาเต็มรูปแบบ: คณิต วิทย์ อังกฤษ",
    subjects: [
      { id: "math", name: "คณิตศาสตร์", price: 6000 },
      { id: "science", name: "วิทยาศาสตร์", price: 6000 },
      { id: "english", name: "ภาษาอังกฤษ", price: 6000 },
    ],
    rating: 4.8,
    students: 85,
    features: ["ปฏิบัติการทดลอง", "ประเมินรายสัปดาห์", "เอกสารประกอบ"],
    color: "bg-info"
  },
  {
    id: 3,
    name: "ตะลุยโจทย์ปัญหา ม.5",
    teacher: "อ.สารา จอห์นสัน",
    price: 16000,
    duration: "3 เดือน",
    description: "คอร์สฝึกทำโจทย์ปัญหาขั้นสูง: คณิต วิทย์ อังกฤษ",
    subjects: [
      { id: "math", name: "คณิตศาสตร์", price: 5500 },
      { id: "science", name: "วิทยาศาสตร์", price: 5500 },
      { id: "english", name: "ภาษาอังกฤษ", price: 5000 },
    ],
    rating: 4.7,
    students: 200,
    features: ["ฝึกพูด", "เขียนเรียงความ", "ไวยากรณ์เข้มข้น"],
    color: "bg-warning"
  },
  {
    id: 4,
    name: "ติวเข้มเนื้อหา ม.5",
    teacher: "อ.สมชาย วงศ์บุรี",
    price: 19000,
    duration: "4 เดือน",
    description: "คอร์สติวเนื้อหาเข้มข้นสำหรับ ม.5: คณิต วิทย์ อังกฤษ",
    subjects: [
      { id: "math", name: "คณิตศาสตร์", price: 6500 },
      { id: "science", name: "วิทยาศาสตร์", price: 6500 },
      { id: "english", name: "ภาษาอังกฤษ", price: 6000 },
    ],
    rating: 4.9,
    students: 45,
    features: ["แก้โจทย์", "สอบจำลอง", "คำแนะนำจากผู้เชี่ยวชาญ"],
    color: "bg-success"
  },
];

// Registration history with payment types and installment details
const registrationHistory = [
  { 
    id: 1, 
    course: "ตะลุยโจทย์ปัญหา ม.4", 
    date: "2023-08-15", 
    status: "กำลังเรียน", 
    amount: 15000,
    paymentType: "full" as const, // ชำระเต็มจำนวน
    totalPaid: 15000,
    installments: null
  },
  { 
    id: 2, 
    course: "ติวเข้มเนื้อหา ม.4", 
    date: "2023-08-15", 
    status: "กำลังเรียน", 
    amount: 18000,
    paymentType: "installment3" as const, // ผ่อน 3 งวด
    totalPaid: 12000, // ชำระแล้ว 2 งวด
    installments: [
      { installment: 1, amount: 6000, status: "paid", paidDate: "2023-08-15", dueDate: "2023-08-15" },
      { installment: 2, amount: 6000, status: "paid", paidDate: "2023-09-15", dueDate: "2023-09-15" },
      { installment: 3, amount: 6000, status: "due", paidDate: null, dueDate: "2024-01-20" } // ถึงกำหนดชำระ!
    ]
  },
  { 
    id: 3, 
    course: "ตะลุยโจทย์ปัญหา ม.5", 
    date: "2023-08-20", 
    status: "กำลังเรียน", 
    amount: 16000,
    paymentType: "installment6" as const, // ผ่อน 6 งวด
    totalPaid: 5334, // ชำระแล้ว 2 งวด
    installments: [
      { installment: 1, amount: 2667, status: "paid", paidDate: "2023-08-20", dueDate: "2023-08-20" },
      { installment: 2, amount: 2667, status: "paid", paidDate: "2023-09-20", dueDate: "2023-09-20" },
      { installment: 3, amount: 2667, status: "pending", paidDate: null, dueDate: "2024-02-20" },
      { installment: 4, amount: 2667, status: "pending", paidDate: null, dueDate: "2024-03-20" },
      { installment: 5, amount: 2667, status: "pending", paidDate: null, dueDate: "2024-04-20" },
      { installment: 6, amount: 2665, status: "pending", paidDate: null, dueDate: "2024-05-20" }
    ]
  },
  { 
    id: 4, 
    course: "ติวเข้มเนื้อหา ม.5", 
    date: "2023-09-01", 
    status: "กำลังเรียน", 
    amount: 19000,
    paymentType: "full" as const,
    totalPaid: 19000,
    installments: null
  },
];

type PaymentOption = "full" | "installment3" | "installment6";

type CartItem = {
  courseId: number;
  courseName: string;
  subjectId: string;
  subjectName: string;
  price: number;
};

type InstallmentGrouping = "combined" | "subject";

export default function RegistrationPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCheckoutDialog, setShowCheckoutDialog] = useState(false);
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("full");
  const [installmentGrouping, setInstallmentGrouping] = useState<InstallmentGrouping>("combined");
  const [installmentCount, setInstallmentCount] = useState<3 | 6>(3);

  const filteredCourses = availableCourses.filter(course =>
    course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.teacher.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const cartTotal = cart.reduce((sum, item) => sum + item.price, 0);
  const installmentAmounts = (price: number, count: number) => {
    const regularAmount = Math.floor(price / count);
    return Array.from({ length: count }, (_, index) => regularAmount + (index < price % count ? 1 : 0));
  };

  const addSubjectToCart = (course: typeof availableCourses[number], subject: typeof availableCourses[number]["subjects"][number]) => {
    const alreadyAdded = cart.some(item => item.courseId === course.id && item.subjectId === subject.id);
    if (alreadyAdded) return;
    setCart(current => [...current, {
      courseId: course.id,
      courseName: course.name,
      subjectId: subject.id,
      subjectName: subject.name,
      price: subject.price,
    }]);
    toast({
      title: "เพิ่มรายวิชาในตะกร้าแล้ว",
      description: `${course.name} · ${subject.name}`,
    });
  };

  const addWholeCourseToCart = (course: typeof availableCourses[number]) => {
    const newItems = course.subjects
      .filter(subject => !cart.some(item => item.courseId === course.id && item.subjectId === subject.id))
      .map(subject => ({
        courseId: course.id,
        courseName: course.name,
        subjectId: subject.id,
        subjectName: subject.name,
        price: subject.price,
      }));
    if (newItems.length) setCart(current => [...current, ...newItems]);
    toast({ title: newItems.length ? "เพิ่มทั้งคอร์สในตะกร้าแล้ว" : "คอร์สนี้อยู่ในตะกร้าแล้ว" });
  };

  const handleCheckoutAttempt = () => {
    toast({
      title: "ยังไม่สามารถรับชำระเงินจริงได้",
      description: "ตะกร้าพร้อมแล้ว แต่ต้องยืนยันการเปิดใช้ Stripe และบัญชีนักเรียนก่อน",
      variant: "destructive",
    });
  };

  return (
    <StudentLayout
      title="ลงทะเบียนคอร์ส"
      description="เลือกชำระเงินคอร์สที่ลงทะเบียน"
    >
      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาคอร์ส..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 mb-8 items-start">
        <section className="space-y-4" aria-label="รายการคอร์สที่เลือกซื้อได้">
          <div>
            <h2 className="text-xl font-bold text-foreground">เลือกคอร์สและรายวิชา</h2>
            <p className="text-sm text-muted-foreground mt-1">เลือกทั้งคอร์ส หรือเพิ่มเฉพาะวิชาที่สนใจลงตะกร้า</p>
          </div>
          {filteredCourses.map(course => (
            <div key={course.id} className="bg-card border border-border rounded-2xl p-5 shadow-soft">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">{course.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{course.description}</p>
                  <p className="text-sm text-muted-foreground mt-2">ผู้สอน: {course.teacher} · ระยะเวลา {course.duration}</p>
                </div>
                <Button onClick={() => addWholeCourseToCart(course)}>
                  <ShoppingCart className="h-4 w-4 mr-2" />เพิ่มทั้งคอร์ส
                </Button>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 mt-5">
                {course.subjects.map(subject => {
                  const inCart = cart.some(item => item.courseId === course.id && item.subjectId === subject.id);
                  return (
                    <div key={subject.id} className="rounded-xl border border-border bg-muted/20 p-4 flex flex-col gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{subject.name}</p>
                        <p className="text-sm text-primary font-bold mt-1">฿{subject.price.toLocaleString()}</p>
                      </div>
                      <Button size="sm" variant={inCart ? "secondary" : "outline"} disabled={inCart} onClick={() => addSubjectToCart(course, subject)}>
                        {inCart ? "อยู่ในตะกร้าแล้ว" : "เพิ่มรายวิชา"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {!filteredCourses.length && <p className="text-center text-muted-foreground py-10">ไม่พบคอร์สที่ค้นหา</p>}
          <p className="text-xs text-muted-foreground">ราคาและรายการคอร์สที่แสดงเป็นข้อมูลตัวอย่างสำหรับออกแบบหน้าจอ ยังไม่ใช่ราคาขายที่ยืนยันแล้ว</p>
        </section>

        <aside className="bg-card border border-border rounded-2xl shadow-soft overflow-hidden lg:sticky lg:top-6">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="font-bold text-foreground flex items-center gap-2"><ShoppingCart className="h-5 w-5 text-primary" />ตะกร้าของฉัน</h2>
            <span className="text-sm text-muted-foreground">{cart.length} วิชา</span>
          </div>
          {cart.length ? (
            <>
              <div className="p-4 space-y-3 max-h-[440px] overflow-y-auto">
                {cart.map(item => (
                  <div key={`${item.courseId}-${item.subjectId}`} className="flex items-start justify-between gap-3 border-b border-border last:border-0 pb-3 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{item.subjectName}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.courseName}</p>
                      <p className="text-sm font-bold mt-1">฿{item.price.toLocaleString()}</p>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={`นำ ${item.subjectName} ออกจากตะกร้า`} onClick={() => setCart(current => current.filter(entry => entry.courseId !== item.courseId || entry.subjectId !== item.subjectId))}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="p-5 bg-muted/30 border-t border-border">
                <div className="flex justify-between font-bold mb-4"><span>รวมทั้งหมด</span><span className="text-primary">฿{cartTotal.toLocaleString()}</span></div>
                <Button className="w-full" onClick={() => setShowCheckoutDialog(true)}>ตรวจสอบรูปแบบชำระเงิน</Button>
              </div>
            </>
          ) : (
            <div className="p-8 text-center">
              <ShoppingCart className="h-8 w-8 mx-auto text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground mt-3">ยังไม่มีรายวิชาในตะกร้า</p>
              <p className="text-xs text-muted-foreground mt-1">เพิ่มรายวิชาหรือเลือกทั้งคอร์สเพื่อเริ่มต้น</p>
            </div>
          )}
        </aside>
      </div>

      {/* Payment Alert Notification */}
      {registrationHistory.some(item => 
        item.installments?.some(inst => inst.status === "due")
      ) && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-destructive/20 rounded-full">
              <Bell className="h-5 w-5 text-destructive" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                แจ้งเตือน: ถึงกำหนดชำระเงิน
              </h4>
              <div className="mt-2 space-y-2">
                {registrationHistory.filter(item => 
                  item.installments?.some(inst => inst.status === "due")
                ).map(item => {
                  const dueInstallment = item.installments?.find(inst => inst.status === "due");
                  return (
                    <div key={item.id} className="bg-card/50 rounded-lg p-3 border border-destructive/20">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-foreground">{item.course}</p>
                          <p className="text-sm text-destructive">
                            งวดที่ {dueInstallment?.installment} - ครบกำหนด {new Date(dueInstallment?.dueDate || "").toLocaleDateString('th-TH')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-destructive">
                            ฿{dueInstallment?.amount.toLocaleString()}
                          </p>
                          <Button size="sm" variant="destructive" className="mt-1">
                            <CreditCard className="h-3 w-3 mr-1" />
                            ชำระเลย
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

      {/* Registration History */}
      <div className="bg-card rounded-2xl shadow-soft border border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30">
          <h3 className="font-bold text-foreground flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            ประวัติการลงทะเบียนและการชำระเงิน
          </h3>
        </div>
        
        <div className="divide-y divide-border">
          {registrationHistory.map((item) => {
            const remainingAmount = item.amount - item.totalPaid;
            const paidInstallments = item.installments?.filter(inst => inst.status === "paid").length || 0;
            const totalInstallments = item.installments?.length || 0;
            const hasDuePayment = item.installments?.some(inst => inst.status === "due");
            
            return (
              <div key={item.id} className={`p-4 ${hasDuePayment ? "bg-destructive/5" : ""}`}>
                {/* Course Header */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-bold text-foreground">{item.course}</h4>
                    <p className="text-sm text-muted-foreground">
                      ลงทะเบียน: {new Date(item.date).toLocaleDateString('th-TH')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${
                      item.paymentType === "full" 
                        ? "bg-success/10 text-success" 
                        : "bg-info/10 text-info"
                    }`}>
                      {item.paymentType === "full" ? (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          ชำระเต็มจำนวน
                        </>
                      ) : (
                        <>
                          <Calendar className="h-3 w-3" />
                          ผ่อนชำระ {totalInstallments} งวด
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Payment Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                  <div className="bg-muted/30 rounded-lg p-2">
                    <p className="text-xs text-muted-foreground">ราคาคอร์ส</p>
                    <p className="font-bold text-foreground">฿{item.amount.toLocaleString()}</p>
                  </div>
                  <div className="bg-success/10 rounded-lg p-2">
                    <p className="text-xs text-muted-foreground">ชำระแล้ว</p>
                    <p className="font-bold text-success">฿{item.totalPaid.toLocaleString()}</p>
                  </div>
                  <div className={`rounded-lg p-2 ${remainingAmount > 0 ? "bg-destructive/10" : "bg-success/10"}`}>
                    <p className="text-xs text-muted-foreground">ยอดค้างชำระ</p>
                    <p className={`font-bold ${remainingAmount > 0 ? "text-destructive" : "text-success"}`}>
                      ฿{remainingAmount.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-2">
                    <p className="text-xs text-muted-foreground">สถานะ</p>
                    <span className="inline-flex items-center gap-1 text-success text-sm font-medium">
                      <CheckCircle className="h-3 w-3" />
                      {item.status}
                    </span>
                  </div>
                </div>

                {/* Installment Details (if applicable) */}
                {item.installments && (
                  <div className="border border-border rounded-lg overflow-hidden">
                    <div className="bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground grid grid-cols-4">
                      <span>งวดที่</span>
                      <span>กำหนดชำระ</span>
                      <span>สถานะ</span>
                      <span className="text-right">จำนวนเงิน</span>
                    </div>
                    {item.installments.map((inst) => (
                      <div 
                        key={inst.installment} 
                        className={`px-3 py-2 text-sm grid grid-cols-4 items-center border-t border-border ${
                          inst.status === "due" ? "bg-destructive/10" : 
                          inst.status === "paid" ? "bg-success/5" : ""
                        }`}
                      >
                        <span className="font-medium text-foreground">
                          งวดที่ {inst.installment}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {new Date(inst.dueDate).toLocaleDateString('th-TH')}
                        </span>
                        <span>
                          {inst.status === "paid" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-success/20 text-success text-xs rounded-full">
                              <CheckCircle className="h-3 w-3" />
                              ชำระแล้ว
                            </span>
                          ) : inst.status === "due" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-destructive/20 text-destructive text-xs rounded-full animate-pulse">
                              <AlertTriangle className="h-3 w-3" />
                              ถึงกำหนด!
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-muted text-muted-foreground text-xs rounded-full">
                              <Clock className="h-3 w-3" />
                              รอชำระ
                            </span>
                          )}
                        </span>
                        <span className={`text-right font-medium ${
                          inst.status === "due" ? "text-destructive" : 
                          inst.status === "paid" ? "text-success" : "text-foreground"
                        }`}>
                          ฿{inst.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                    
                    {/* Progress Bar */}
                    <div className="px-3 py-2 bg-muted/30 border-t border-border">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span>ความคืบหน้าการชำระ</span>
                        <span>{paidInstallments}/{totalInstallments} งวด</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-success rounded-full transition-all"
                          style={{ width: `${(paidInstallments / totalInstallments) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Full Payment Badge */}
                {item.paymentType === "full" && (
                  <div className="bg-success/10 rounded-lg p-3 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-success" />
                    <div>
                      <p className="font-medium text-success">ชำระเต็มจำนวนเรียบร้อย</p>
                      <p className="text-xs text-muted-foreground">ไม่มียอดค้างชำระ</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Cart payment plan preview; real checkout is gated until Stripe and student sign-in are confirmed. */}
      <Dialog open={showCheckoutDialog} onOpenChange={setShowCheckoutDialog}>
        <DialogContent className="bg-card max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              สรุปรายการและเลือกแผนชำระ
            </DialogTitle>
            <DialogDescription>
              ตรวจสอบรายวิชาและยอดก่อนดำเนินการ
            </DialogDescription>
          </DialogHeader>
          
          {!!cart.length && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border divide-y divide-border">
                {cart.map(item => (
                  <div key={`checkout-${item.courseId}-${item.subjectId}`} className="flex justify-between gap-4 p-3 text-sm">
                    <span><span className="font-semibold">{item.subjectName}</span><span className="block text-xs text-muted-foreground">{item.courseName}</span></span>
                    <span className="font-semibold whitespace-nowrap">฿{item.price.toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between p-3 font-bold"><span>ยอดรวม</span><span className="text-primary">฿{cartTotal.toLocaleString()}</span></div>
              </div>

              <RadioGroup value={paymentOption} onValueChange={value => {
                setPaymentOption(value as PaymentOption);
                if (value === "installment3") setInstallmentCount(3);
                if (value === "installment6") setInstallmentCount(6);
              }} className="grid sm:grid-cols-3 gap-3">
                {([
                  { value: "full", title: "ชำระครั้งเดียว", note: "ชำระยอดรวมทั้งหมด" },
                  { value: "installment3", title: "ผ่อน 3 งวด", note: "แบ่งชำระ 3 เดือน" },
                  { value: "installment6", title: "ผ่อน 6 งวด", note: "แบ่งชำระ 6 เดือน" },
                ] as const).map(option => (
                  <Label key={option.value} htmlFor={`cart-${option.value}`} className={`flex gap-3 items-start p-3 rounded-xl border-2 cursor-pointer ${paymentOption === option.value ? "border-primary bg-primary/5" : "border-border"}`}>
                    <RadioGroupItem value={option.value} id={`cart-${option.value}`} className="mt-1" />
                    <span><span className="block font-semibold">{option.title}</span><span className="text-xs text-muted-foreground">{option.note}</span></span>
                  </Label>
                ))}
              </RadioGroup>

              {paymentOption !== "full" && (
                <div className="space-y-3 rounded-xl border border-border p-4">
                  <p className="font-semibold">วิธีแบ่งยอด</p>
                  <RadioGroup value={installmentGrouping} onValueChange={value => setInstallmentGrouping(value as InstallmentGrouping)} className="grid sm:grid-cols-2 gap-3">
                    <Label htmlFor="combined-plan" className={`flex gap-3 items-center p-3 rounded-lg border cursor-pointer ${installmentGrouping === "combined" ? "border-primary bg-primary/5" : "border-border"}`}>
                      <RadioGroupItem id="combined-plan" value="combined" /><span>ผ่อนรวมทั้งตะกร้า</span>
                    </Label>
                    <Label htmlFor="subject-plan" className={`flex gap-3 items-center p-3 rounded-lg border cursor-pointer ${installmentGrouping === "subject" ? "border-primary bg-primary/5" : "border-border"}`}>
                      <RadioGroupItem id="subject-plan" value="subject" /><span>แยกผ่อนรายวิชา</span>
                    </Label>
                  </RadioGroup>
                  <p className="text-xs text-muted-foreground">กำหนดชำระแต่ละงวดจะเป็นไปตามรอบที่ Mentor ตั้งค่า</p>
                </div>
              )}

              <div className="rounded-xl bg-muted/40 border border-border p-4 space-y-3">
                <h4 className="font-semibold">กำหนดชำระตัวอย่าง</h4>
                {paymentOption === "full" ? (
                  <div className="flex justify-between font-semibold"><span>ชำระครั้งเดียว</span><span className="text-primary">฿{cartTotal.toLocaleString()}</span></div>
                ) : installmentGrouping === "combined" ? (
                  <div className="space-y-2">
                    {installmentAmounts(cartTotal, installmentCount).map((amount, index) => (
                      <div key={index} className="flex justify-between text-sm"><span>งวดที่ {index + 1}{index === 0 ? " · ชำระก่อนเริ่มเรียน" : ""}</span><span className="font-semibold">฿{amount.toLocaleString()}</span></div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map(item => (
                      <div key={`installment-${item.courseId}-${item.subjectId}`} className="border-b last:border-0 border-border pb-2 last:pb-0">
                        <p className="text-sm font-semibold">{item.subjectName} · ฿{item.price.toLocaleString()}</p>
                        <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                          {installmentAmounts(item.price, installmentCount).map((amount, index) => <span key={index} className="rounded bg-background p-2 text-center">งวด {index + 1}<br /><b>฿{amount.toLocaleString()}</b></span>)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 font-bold"><span>ยอดรวมตามแผน</span><span>฿{cartTotal.toLocaleString()}</span></div>
              </div>
              <p className="text-xs text-muted-foreground">หน้านี้เป็นตัวอย่างตะกร้า ยังไม่มีการตัดเงินหรือสร้างการลงทะเบียนจริง</p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowCheckoutDialog(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleCheckoutAttempt} disabled={!cart.length}>
              <CreditCard className="h-4 w-4 mr-2" />
              ชำระผ่าน Stripe
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </StudentLayout>
  );
}
