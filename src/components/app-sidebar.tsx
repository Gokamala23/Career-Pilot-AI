import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: "◫", active: true },
  { label: "Pipeline", href: "/dashboard/pipeline", icon: "▥" },
  { label: "Contacts", href: "/dashboard/contacts", icon: "♧" },
  { label: "Upcoming", href: "/dashboard/upcoming", icon: "◷" },
  { label: "Documents", href: "/dashboard/documents", icon: "▤" },
  { label: "Assistant", href: "/dashboard/assistant", icon: "✦" },
  { label: "Analytics", href: "/dashboard/analytics", icon: "▥" },
  { label: "Your profile", href: "/dashboard/profile", icon: "◎" },
];

export function AppSidebar({ name, email }: { name?: string | null; email?: string | null }) {
  return (
    <aside className="app-sidebar">
      <Link className="brand sidebar-brand" href="/">Career<span>Pilot</span><i>AI</i></Link>
      <div className="workspace-switcher"><span className="workspace-mark">C</span><span><b>Career workspace</b><small>Personal space</small></span><span className="switcher-caret">⌄</span></div>
      <div className="side-section-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Workspace navigation">
        {navigation.map((item) => <Link key={item.label} className={`side-nav-item${item.active ? " active" : ""}`} href={item.href}><span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}{item.label === "Pipeline" && <span className="nav-count">12</span>}</Link>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="coach-card"><span className="coach-star">✳</span><b>A steady step forward</b><p>Small, focused actions add up. Your plan is taking shape.</p></div>
      <div className="profile-link"><span className="profile-avatar">{(name || email || "U").slice(0, 1).toUpperCase()}</span><span><b>{name || "CareerPilot member"}</b><small>{email || "Candidate profile"}</small></span><SignOutButton /></div>
    </aside>
  );
}
