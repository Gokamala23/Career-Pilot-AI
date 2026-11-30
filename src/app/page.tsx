import Link from "next/link";

const highlights = [
  { number: "01", title: "A clear pipeline", text: "Know which roles need research, an application, or a follow-up." },
  { number: "02", title: "Your career context", text: "Keep your profile, resume versions, and job requirements together." },
  { number: "03", title: "Shared momentum", text: "Work with a coach in a workspace with clear ownership and roles." },
];

export default function HomePage() {
  return (
    <main className="landing">
      <nav className="topbar" aria-label="Main navigation">
        <Link className="brand" href="/">Career<span>Pilot</span><i>AI</i></Link>
        <div className="topbar-actions"><Link href="#features">How it works</Link><Link className="button button-quiet" href="/login">Sign in</Link></div>
      </nav>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" /> YOUR CAREER, WITH A PLAN</div>
          <h1>Make your next move<br /><em>with confidence.</em></h1>
          <p className="hero-lede">One thoughtful workspace for your job search. Track opportunities, prepare for every conversation, and keep your momentum visible.</p>
          <div className="hero-actions"><Link className="button button-primary" href="/register">Create your workspace <span aria-hidden="true">↗</span></Link><Link className="text-link" href="/login">I already have an account <span aria-hidden="true">→</span></Link></div>
          <div className="hero-note"><span className="avatar-stack"><i>J</i><i>M</i><i>A</i></span><span>Built for candidates and the people in their corner.</span></div>
        </div>
        <div className="hero-art" aria-label="Illustration of an organized application pipeline">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="hero-card card-main">
            <div className="card-head"><span className="tiny-label">YOUR PIPELINE</span><span className="more">•••</span></div>
            <div className="progress-row"><div><strong>12</strong><span>active roles</span></div><div className="progress-ring"><b>68</b><small>%</small></div></div>
            <div className="pipeline-line"><span className="stage-dot dot-green"/><span className="stage-name">In conversation</span><b>04</b><i style={{width:"72%"}} /></div>
            <div className="pipeline-line"><span className="stage-dot dot-blue"/><span className="stage-name">Applications sent</span><b>05</b><i style={{width:"56%"}} /></div>
            <div className="pipeline-line"><span className="stage-dot dot-amber"/><span className="stage-name">Getting ready</span><b>03</b><i style={{width:"39%"}} /></div>
            <div className="card-foot"><span className="spark">✳</span> Your search is moving forward <span>↗</span></div>
          </div>
          <div className="floating-card interview-card"><span className="calendar-icon">◷</span><div><small>NEXT UP</small><b>Product interview</b><span>Tomorrow · 10:30 AM</span></div><span className="mini-arrow">↗</span></div>
          <div className="floating-card fit-card"><span className="fit-score">86</span><div><small>ROLE FIT</small><b>Strong alignment</b><span>4 skills in common</span></div></div>
          <div className="art-caption"><span>✳</span> A little more clarity, every day.</div>
        </div>
      </section>
      <section className="feature-strip" id="features">
        {highlights.map((item) => <article className="feature" key={item.number}><span className="feature-number">{item.number}</span><div><h2>{item.title}</h2><p>{item.text}</p></div><span className="feature-arrow">↗</span></article>)}
      </section>
      <footer className="landing-footer"><span>CareerPilot AI</span><span>A calmer way to move your career forward.</span><span>Made for your next chapter <b>✳</b></span></footer>
    </main>
  );
}
