import Link from "next/link";

export function EmptyState({ title, description, action, actionHref }: { title: string; description: string; action?: string; actionHref?: string }) {
  return <div className="empty-state"><span className="empty-state-mark">✳</span><h3>{title}</h3><p>{description}</p>{action && actionHref && <Link className="button button-quiet" href={actionHref}>{action}<span aria-hidden="true">→</span></Link>}</div>;
}
