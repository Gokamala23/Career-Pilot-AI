"use client";

import { useEffect, useState } from "react";

type Notice = { id: string; type: string; title: string; body: string | null; readAt: string | null; createdAt: string; workspace: { name: string } };
export function NotificationBell() {
  const [items, setItems] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => { void refresh(); }, []);
  async function refresh() {
    try { const response = await fetch("/api/notifications"); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Notifications could not be loaded."); setItems(data.notifications); setUnread(data.unreadCount); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Notifications could not be loaded."); }
  }
  async function markRead(id: string) {
    try { const response = await fetch(`/api/notifications/${id}`, { method: "PATCH" }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setItems((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item)); setUnread((current) => Math.max(0, current - 1)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Notification could not be updated."); }
  }
  async function markAllRead() {
    try { const response = await fetch("/api/notifications/read-all", { method: "POST" }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() }))); setUnread(0); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Notifications could not be updated."); }
  }
  return <details className="notification-menu"><summary className="icon-button notification-button" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} title="Notifications">♧{unread > 0 && <i />}{unread > 0 && <span className="notification-count">{unread > 99 ? "99+" : unread}</span>}</summary><section className="notification-popover" aria-label="Notifications"><header><b>Notifications</b>{unread > 0 && <button type="button" className="text-button" onClick={() => void markAllRead()}>Mark all read</button>}</header>{error && <p className="notification-error" role="alert">{error}</p>}{items.length ? <ul>{items.map((item) => <li key={item.id} className={item.readAt ? "is-read" : "is-unread"}><button type="button" onClick={() => !item.readAt && void markRead(item.id)} aria-label={item.readAt ? item.title : `${item.title}, mark as read`}><b>{item.title}</b>{item.body && <span>{item.body}</span>}<small>{item.workspace.name} · {new Date(item.createdAt).toLocaleString()}</small></button></li>)}</ul> : <p className="notification-empty">You’re all caught up. Reminders will appear here.</p>}</section></details>;
}
