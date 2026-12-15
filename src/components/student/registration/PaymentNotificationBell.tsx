import { useState } from "react";
import { AlertTriangle, Bell, Clock3, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type PaymentNotification = {
  id: string;
  tone: "due" | "soon";
  title: string;
  /** ชื่อรายการที่จะแสดงในหน้าชำระเงิน */
  payTitle: string;
  payDetail: string;
  amount: number;
  meta: string;
  secondaryAction: "cancel" | "details";
  read: boolean;
};

type PaymentNotificationBellProps = {
  notifications: PaymentNotification[];
  onMarkAllRead: () => void;
  onPay: (notification: PaymentNotification) => void;
  onCancelSubject: (notification: PaymentNotification) => void;
  onViewDetails: (notification: PaymentNotification) => void;
};

export function PaymentNotificationBell({
  notifications,
  onMarkAllRead,
  onPay,
  onCancelSubject,
  onViewDetails,
}: PaymentNotificationBellProps) {
  const [open, setOpen] = useState(false);
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative shrink-0">
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-11 w-11 bg-card"
            aria-label={`การแจ้งเตือน ยังไม่ได้อ่าน ${unreadCount} รายการ`}
          >
            <Bell className="h-5 w-5 text-warning" fill="currentColor" />
          </Button>
        </PopoverTrigger>
        {unreadCount > 0 && (
          <span className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground shadow-sm">
            {unreadCount}
          </span>
        )}
      </div>
      <PopoverContent align="end" className="w-[400px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl bg-card p-0">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h3 className="text-lg font-bold text-foreground">การแจ้งเตือน</h3>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="font-semibold text-sage-dark"
              disabled={!unreadCount}
              onClick={onMarkAllRead}
            >
              อ่านทั้งหมดแล้ว
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="ปิดการแจ้งเตือน" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {notifications.length ? (
          <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
            {notifications.map((notification) => (
              <li key={notification.id} className={`flex gap-3 px-5 py-4 ${notification.read ? "" : "bg-primary/10"}`}>
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${notification.tone === "due" ? "bg-destructive/15 text-destructive" : "bg-warning/20 text-warning"}`}
                >
                  {notification.tone === "due" ? <AlertTriangle className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug text-foreground">{notification.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    ฿{notification.amount.toLocaleString()} · {notification.meta}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => run(() => onPay(notification))}>
                      ชำระเลย
                    </Button>
                    {notification.secondaryAction === "cancel" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => run(() => onCancelSubject(notification))}
                      >
                        ยกเลิกวิชา
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" className="font-semibold text-sage-dark" onClick={() => run(() => onViewDetails(notification))}>
                        ดูรายละเอียด
                      </Button>
                    )}
                  </div>
                </div>
                {!notification.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-sage-dark" aria-label="ยังไม่ได้อ่าน" />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">ไม่มีการแจ้งเตือนค้างอยู่</p>
        )}
        <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          หากชำระไม่ทันวันรับชำระวันสุดท้าย กรุณาติดต่อพี่ Mentor ทาง LINE
        </p>
      </PopoverContent>
    </Popover>
  );
}
