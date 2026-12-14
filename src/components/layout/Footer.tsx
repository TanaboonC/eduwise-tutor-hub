import { Link } from "react-router-dom";
import { Heart, Mail, Phone, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-card border-t border-border">
      <div className="container py-12">
        <div className="grid gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-soft">
                <span className="text-xl">🐛</span>
              </div>
              <div>
                <h3 className="font-bold text-foreground">EduWise</h3>
                <p className="text-xs text-muted-foreground">by Early Worm Tutor</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              แพลตฟอร์มการเรียนรู้ที่ช่วยดูแลความก้าวหน้าของนักเรียนและจัดการการสอนอย่างเป็นระบบ
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">ลิงก์ด่วน</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/" className="hover:text-primary transition-colors">หน้าแรก</Link></li>
              <li><Link to="/student" className="hover:text-primary transition-colors">ระบบนักเรียน</Link></li>
              <li><Link to="/about" className="hover:text-primary transition-colors">เกี่ยวกับเรา</Link></li>
              <li><Link to="/contact" className="hover:text-primary transition-colors">ติดต่อเรา</Link></li>
            </ul>
          </div>

          {/* Modules */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">เมนูนักเรียน</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/student/profile" className="hover:text-primary transition-colors">ข้อมูลส่วนตัว</Link></li>
              <li><Link to="/student/courses" className="hover:text-primary transition-colors">คอร์สเรียนและการเข้าเรียน</Link></li>
              <li><Link to="/student/exams" className="hover:text-primary transition-colors">ศูนย์สอบ</Link></li>
              <li><Link to="/student/rewards" className="hover:text-primary transition-colors">รางวัล</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h4 className="font-semibold text-foreground">ช่องทางติดต่อ</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                contact@earlywormtutor.com
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                +66 2-XXX-XXXX
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-primary mt-0.5" />
                <span>กรุงเทพฯ ประเทศไทย</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © 2024 EduWise by Early Worm Tutor. สงวนลิขสิทธิ์
          </p>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            สร้างด้วย <Heart className="h-4 w-4 text-destructive fill-destructive" /> เพื่อการศึกษา
          </p>
        </div>
      </div>
    </footer>
  );
}
