import { redirect } from "next/navigation";
import { CandidateProfileForm } from "@/components/candidate-profile-form";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=%2Fdashboard%2Fprofile");
  const profile = await db.candidateProfile.findUnique({ where: { userId: session.user.id } });
  return <div className="dashboard-page"><section className="profile-heading"><div className="eyebrow"><span className="status-dot" /> YOUR CAREER PROFILE</div><h1 className="dashboard-title">A clearer picture of <em>you.</em></h1><p className="dashboard-intro">Update your experience and the skills you want your workspace to keep in mind.</p></section><section className="panel profile-panel"><CandidateProfileForm initialProfile={profile} mode="profile" /></section></div>;
}
