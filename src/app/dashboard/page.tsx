import { EmptyState } from "@/components/empty-state";
import Link from "next/link";

const stages = [
  { label: "In conversation", value: "04", color: "mint", width: "71%" },
  { label: "Applications sent", value: "05", color: "blue", width: "56%" },
  { label: "Getting ready", value: "03", color: "amber", width: "38%" },
];

export default function DashboardPage() {
  return <div className="dashboard-page">
    <section className="welcome-row"><div><div className="eyebrow"><span className="status-dot" /> SUNDAY, NOVEMBER 29</div><h1 className="dashboard-title">A good day to make <em>progress.</em></h1><p className="dashboard-intro">Your search has a rhythm. Here’s where things stand today.</p></div><Link className="button button-primary" href="/dashboard/pipeline"><span>＋</span> Capture an opportunity</Link></section>
    <section className="dashboard-grid" aria-label="Workspace overview">
      <article className="panel pipeline-panel" id="pipeline"><div className="panel-heading"><div><span className="panel-kicker">APPLICATIONS</span><h2>Your pipeline</h2></div><Link className="small-link" href="/dashboard/pipeline">View pipeline <span>→</span></Link></div><div className="pipeline-summary"><div><strong>12</strong><span>active opportunities</span></div><div className="ring-large"><b>68</b><small>%</small></div></div>{stages.map((stage)=><div className="overview-stage" key={stage.label}><span className={`stage-dot dot-${stage.color}`} /><span className="stage-label">{stage.label}</span><b>{stage.value}</b><div className="stage-bar"><i style={{width:stage.width}} /></div></div>)}<div className="panel-footnote"><span>✳</span> You’ve got this. Keep your next step small.</div></article>
      <article className="panel momentum-panel"><div className="panel-heading"><div><span className="panel-kicker">YOUR MOMENTUM</span><h2>Showing up counts.</h2></div><span className="panel-spark">✳</span></div><p className="momentum-copy">You’ve taken <b>8 meaningful steps</b> this week. Each one brings the next opportunity closer.</p><div className="week-bars" aria-label="Weekly activity chart">{[35,54,42,78,60,91,48].map((height,i)=><div className={`week-day${i===5?" today":""}`} key={i}><i style={{height:`${height}%`}}/><span>{["M","T","W","T","F","S","S"][i]}</span></div>)}</div><div className="momentum-caption"><span className="tiny-check">✓</span> Three days in a row — nice work.</div></article>
      <article className="panel upcoming-panel" id="upcoming"><div className="panel-heading"><div><span className="panel-kicker">COMING UP</span><h2>Keep the conversation going.</h2></div><span className="calendar-icon">◷</span></div><EmptyState title="Your calendar has room" description="Add an interview or reminder and your next steps will show up here." action="Add a reminder" actionHref="/dashboard/upcoming" /></article>
      <article className="panel coach-panel" id="contacts"><div className="panel-heading"><div><span className="panel-kicker">A NOTE FOR YOU</span><h2>Progress is rarely a straight line.</h2></div></div><p className="coach-quote">“A thoughtful follow-up, a better question, a little more preparation. Those small moments are how confidence grows.”</p><div className="coach-signoff"><span className="coach-avatar">✳</span><span><b>Your career companion</b><small>Here when you need a hand</small></span></div></article>
      <article className="panel next-step-panel" id="documents"><div className="next-step-icon">✦</div><div><span className="panel-kicker">A SIMPLE NEXT STEP</span><h2>Make space for what’s next.</h2><p>Keep your resume and job-search notes together so you’re ready when the right role appears.</p></div><Link className="round-arrow" href="/dashboard/documents" aria-label="Open documents">↗</Link></article>
    </section>
    <p className="preview-note">Preview workspace · Sample figures are illustrative until you sign in and add your data.</p>
  </div>;
}
