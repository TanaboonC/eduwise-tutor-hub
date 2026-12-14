import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, User, BookOpen, FileText, ClipboardList, Gift } from "lucide-react";
import { cn } from "@/lib/utils";

const studentNavItems = [
  { name: "แดชบอร์ด", path: "/student/dashboard", icon: LayoutDashboard },
  { name: "ข้อมูลส่วนตัว", path: "/student/profile", icon: User },
  { name: "คอร์สเรียนและการเข้าเรียน", path: "/student/courses", icon: BookOpen },
  { name: "ข้อสอบ", path: "/student/exams", icon: FileText },
  { name: "ลงทะเบียนเรียน", path: "/student/registration", icon: ClipboardList },
  { name: "รางวัล", path: "/student/rewards", icon: Gift },
];

export function StudentSubmenu() {
  const location = useLocation();

  return (
    <nav className="w-full bg-[#3f3029] shadow-md">
      <div className="container">
        <div className="flex items-center gap-1 overflow-x-auto py-2">
          {studentNavItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap",
                location.pathname === item.path
                  ? "bg-white/20 text-white"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
