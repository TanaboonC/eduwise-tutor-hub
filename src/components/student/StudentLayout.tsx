import { ReactNode } from "react";
import { Layout } from "@/components/layout/Layout";
import { StudentSidebar } from "./StudentSidebar";

interface StudentLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
  /** ปุ่มทางลัดที่แสดงมุมขวาบนของหน้า */
  actions?: ReactNode;
}

export function StudentLayout({ children, title, description, actions }: StudentLayoutProps) {
  return (
    <Layout>
      <div className="container py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <StudentSidebar />
          <div className="flex-1 min-w-0">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground">{title}</h1>
                {description && <p className="text-muted-foreground mt-1">{description}</p>}
              </div>
              {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
            </div>
            {children}
          </div>
        </div>
      </div>
    </Layout>
  );
}
