export function EmptyState({ title, description, action }: { title: string; description: string; action?: string }) {
  return <div className="empty-state"><span className="empty-state-mark">✳</span><h3>{title}</h3><p>{description}</p>{action && <button className="button button-quiet" type="button">{action}<span aria-hidden="true">→</span></button>}</div>;
}
