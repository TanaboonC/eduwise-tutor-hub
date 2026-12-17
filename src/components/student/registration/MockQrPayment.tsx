import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle, Loader2, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type MockQrPaymentProps = {
  amount: number;
  reference: string;
  onPaid: () => void;
};

const formatCountdown = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** QR จำลองสำหรับต้นแบบ: ไม่ใช่ QR รับเงินจริง และไม่มีการตัดเงิน */
export function MockQrPayment({ amount, reference, onPaid }: MockQrPaymentProps) {
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!verifying) return;
    const timer = window.setTimeout(onPaid, 1200);
    return () => window.clearTimeout(timer);
  }, [verifying, onPaid]);

  return (
    <div className="flex flex-col items-center text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1 text-xs font-semibold text-foreground">
        <QrCode className="h-3.5 w-3.5" />
        QR จำลองสำหรับต้นแบบ ยังไม่ตัดเงินจริง
      </span>
      <div className="relative mt-4 rounded-2xl border border-border bg-white p-4 shadow-soft">
        <QRCodeSVG value={`DEMO-NOT-A-REAL-PAYMENT|${reference}|THB|${amount}`} size={208} level="M" />
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md bg-white px-2 py-1 text-xs font-bold text-neutral-900 shadow">
          ตัวอย่าง
        </span>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">ยอดที่ต้องชำระ</p>
      <p className="text-4xl font-bold text-foreground">฿{amount.toLocaleString()}</p>
      <p className="mt-1 text-xs text-muted-foreground">เลขอ้างอิง {reference}</p>
      <p className="mt-3 text-sm text-muted-foreground">
        QR นี้หมดอายุใน <span className="font-semibold text-destructive">{formatCountdown(secondsLeft)}</span> นาที
      </p>

      <ol className="mt-5 w-full space-y-2 rounded-xl bg-muted/40 p-4 text-left text-sm text-muted-foreground">
        <li className="flex gap-2"><Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />1. เปิดแอปธนาคารแล้วเลือกสแกน QR</li>
        <li className="flex gap-2"><QrCode className="mt-0.5 h-4 w-4 shrink-0 text-primary" />2. สแกน QR และตรวจสอบยอดให้ตรงกับด้านบน</li>
        <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />3. ยืนยันการชำระ ระบบจะอัปเดตสถานะให้อัตโนมัติ</li>
      </ol>

      <Button className="mt-5 w-full" size="lg" disabled={verifying} onClick={() => setVerifying(true)}>
        {verifying ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />กำลังตรวจสอบการชำระเงิน...</>
        ) : (
          <><CheckCircle className="mr-2 h-4 w-4" />จำลองการสแกนจ่ายสำเร็จ</>
        )}
      </Button>
      <p className="mt-2 text-xs text-muted-foreground">ปุ่มนี้ใช้แทนการสแกนจ่ายจริงเพื่อทดลองขั้นตอนเท่านั้น</p>
    </div>
  );
}

export type QrPaymentRequest = {
  id: string;
  title: string;
  detail: string;
  amount: number;
  /** รหัสรายวิชาที่รวมอยู่ในการชำระครั้งนี้ (ถ้าไม่ระบุใช้ id) */
  itemIds?: string[];
};

type QrPaymentDialogProps = {
  request: QrPaymentRequest | null;
  onClose: () => void;
  onPaid: (request: QrPaymentRequest) => void;
};

export function QrPaymentDialog({ request, onClose, onPaid }: QrPaymentDialogProps) {
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (request) setPaid(false);
  }, [request]);

  return (
    <Dialog open={!!request} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto bg-card">
        <DialogHeader>
          <DialogTitle>{paid ? "ชำระเงินสำเร็จ (จำลอง)" : "สแกน QR เพื่อชำระเงิน"}</DialogTitle>
          <DialogDescription>{request ? `${request.title} · ${request.detail}` : ""}</DialogDescription>
        </DialogHeader>
        {request &&
          (paid ? (
            <div className="py-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/15">
                <CheckCircle className="h-9 w-9 text-success" />
              </div>
              <p className="mt-4 text-3xl font-bold text-foreground">฿{request.amount.toLocaleString()}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                รับชำระ {request.title} แล้ว เรียนต่อได้ถึงวันตัดรอบถัดไป (ตัวอย่างนี้ยังไม่บันทึกรายการจริง)
              </p>
              <Button className="mt-5 w-full" onClick={onClose}>ปิดหน้าต่าง</Button>
            </div>
          ) : (
            <MockQrPayment
              amount={request.amount}
              reference={`EW-${request.id.toUpperCase()}`}
              onPaid={() => {
                setPaid(true);
                onPaid(request);
              }}
            />
          ))}
      </DialogContent>
    </Dialog>
  );
}
