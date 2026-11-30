import Link from "next/link";
import { NotificationBell } from "@/components/notification-bell";

export function AppNavbar() {
  return <header className="app-navbar"><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>Overview</strong></div><div className="navbar-actions"><button className="icon-button search-shortcut" type="button" aria-label="Search">⌕<span>Search</span><kbd>⌘ K</kbd></button><NotificationBell /><span className="navbar-divider" /><Link className="navbar-help" href="#help">Help & guidance <span>↗</span></Link><details className="mobile-menu"><summary aria-label="Open workspace navigation">☰</summary><nav aria-label="Workspace navigation"><Link href="/dashboard">Overview</Link><Link href="/dashboard/pipeline">Pipeline</Link><Link href="/dashboard/contacts">Contacts</Link><Link href="/dashboard/upcoming">Upcoming</Link><Link href="/dashboard/documents">Documents</Link><Link href="/dashboard/assistant">Assistant</Link><Link href="/dashboard/analytics">Analytics</Link></nav></details></div></header>;
}
