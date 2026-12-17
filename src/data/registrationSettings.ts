import { useSyncExternalStore } from "react";
import type { Promotion } from "@/lib/subscription";

/**
 * ค่าที่ Mentor ตั้ง (โปรโมชั่น โค้ดส่วนลด วันตัดรอบ วันเตือน) ใช้ร่วมกับหน้านักเรียน
 * ต้นแบบ: เก็บในหน่วยความจำของหน้าเว็บเท่านั้น รีเฟรชแล้วกลับเป็นค่าตัวอย่าง
 */
export type CourseCycleSetting = { cutoffDay: number; reminderDays: number };

type Settings = {
  promotions: Promotion[];
  courses: Record<string, CourseCycleSetting>;
};

export const defaultCycleSetting: CourseCycleSetting = { cutoffDay: 3, reminderDays: 7 };

let state: Settings = {
  promotions: [
    { id: "1", name: "สมัครครบ 3 วิชา ลด 10%", courseId: "2", minSubjects: 3, discountType: "percent", discountValue: 10, isActive: true },
    { id: "2", name: "สมัคร 2 วิชาขึ้นไป ลด 300 บาท", courseId: "1", minSubjects: 2, discountType: "amount", discountValue: 300, isActive: true },
    { id: "3", name: "โค้ดต้อนรับสมาชิกใหม่", courseId: "1", minSubjects: 1, discountType: "amount", discountValue: 200, isActive: true, code: "EARLY200" },
    { id: "4", name: "โค้ดต้อนรับสมาชิกใหม่", courseId: "2", minSubjects: 1, discountType: "amount", discountValue: 200, isActive: true, code: "EARLY200" },
  ],
  courses: {
    "1": { cutoffDay: 3, reminderDays: 7 },
    "2": { cutoffDay: 3, reminderDays: 7 },
  },
};

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const updateRegistrationSettings = (update: (current: Settings) => Settings) => {
  state = update(state);
  listeners.forEach((listener) => listener());
};

export const useRegistrationSettings = () => useSyncExternalStore(subscribe, () => state);

export const cycleSettingOf = (settings: Settings, courseId: string | number) => settings.courses[String(courseId)] ?? defaultCycleSetting;
