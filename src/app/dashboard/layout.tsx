import type { ReactNode } from "react";
import { AppNavbar } from "@/components/app-navbar";
import { AppSidebar } from "@/components/app-sidebar";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className="app-frame"><AppSidebar /><div className="app-main"><AppNavbar /><main>{children}</main></div></div>;
}
