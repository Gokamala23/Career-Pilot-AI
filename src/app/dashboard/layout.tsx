import type { ReactNode } from "react";
import { AppNavbar } from "@/components/app-navbar";
import { AppSidebar } from "@/components/app-sidebar";
import { auth } from "@/server/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  return <div className="app-frame"><AppSidebar name={session?.user?.name} email={session?.user?.email} /><div className="app-main"><AppNavbar /><main>{children}</main></div></div>;
}
