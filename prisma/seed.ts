import { PrismaClient, ApplicationStage, InterviewKind, WorkspaceRole, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const roles = [
  { id: "opportunity-northstar", title: "Product Analyst", company: "Northstar Labs", location: "Bengaluru · Hybrid", stage: ApplicationStage.INTERVIEWING, score: 88, skills: ["SQL", "Experimentation"] },
  { id: "opportunity-fern", title: "Growth Analyst", company: "Fern & Co.", location: "Remote · India", stage: ApplicationStage.APPLIED, score: 82, skills: ["Analytics", "Python"] },
  { id: "opportunity-slate", title: "Business Analyst", company: "Slate Health", location: "Bengaluru · On-site", stage: ApplicationStage.APPLIED, score: 76, skills: ["SQL", "Stakeholder management"] },
  { id: "opportunity-orbit", title: "Associate Product Manager", company: "Orbit Commerce", location: "Remote · India", stage: ApplicationStage.READY_TO_APPLY, score: 73, skills: ["Product sense", "Research"] },
  { id: "opportunity-pine", title: "Data Analyst", company: "Pinecone Finance", location: "Mumbai · Hybrid", stage: ApplicationStage.RESEARCHING, score: 68, skills: ["Python", "Dashboards"] },
  { id: "opportunity-lumen", title: "Product Operations Analyst", company: "Lumen Works", location: "Remote · India", stage: ApplicationStage.CAPTURED, score: 64, skills: ["Operations", "Metrics"] },
];

async function main() {
  const interviewTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const taskTime = new Date(Date.now() + 20 * 60 * 60 * 1000);
  const passwordHash = await bcrypt.hash("demo1234", 12);
  const user = await db.user.upsert({
    where: { email: "demo@careerpilot.dev" },
    update: { name: "Demo Candidate", passwordHash },
    create: { id: "demo-candidate-user", name: "Demo Candidate", email: "demo@careerpilot.dev", passwordHash },
  });
  const workspace = await db.workspace.upsert({
    where: { slug: "demo-workspace" },
    update: { name: "Demo Career Workspace" },
    create: { id: "demo-career-workspace", name: "Demo Career Workspace", slug: "demo-workspace" },
  });
  await db.membership.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
    update: { role: WorkspaceRole.OWNER },
    create: { workspaceId: workspace.id, userId: user.id, role: WorkspaceRole.OWNER },
  });
  await db.candidateProfile.upsert({
    where: { userId: user.id },
    update: { headline: "Product & Data Analyst", skills: ["SQL", "Python", "TypeScript", "Product Analytics", "Experimentation", "PostgreSQL"], yearsExperience: 2.2, locations: ["Bengaluru", "Remote"], desiredRoles: ["Product Analyst", "Data Analyst", "Business Analyst"] },
    create: { userId: user.id, headline: "Product & Data Analyst", summary: "Product-minded analyst building reliable decisions with SQL, experimentation, and stakeholder context.", skills: ["SQL", "Python", "TypeScript", "Product Analytics", "Experimentation", "PostgreSQL"], yearsExperience: 2.2, locations: ["Bengaluru", "Remote"], desiredRoles: ["Product Analyst", "Data Analyst", "Business Analyst"], minSalary: 1400000 },
  });

  for (const [index, role] of roles.entries()) {
    const companyId = `company-${role.id}`;
    await db.company.upsert({ where: { id: companyId }, update: { name: role.company }, create: { id: companyId, workspaceId: workspace.id, name: role.company } });
    await db.jobOpportunity.upsert({
      where: { id: role.id },
      update: { title: role.title, location: role.location, requiredSkills: role.skills, companyId },
      create: { id: role.id, workspaceId: workspace.id, companyId, title: role.title, location: role.location, employmentType: "Full-time", requiredSkills: role.skills, rawInput: `${role.title} at ${role.company}` },
    });
    await db.application.upsert({
      where: { opportunityId: role.id },
      update: { stage: role.stage, fitScore: role.score },
      create: { workspaceId: workspace.id, ownerId: user.id, opportunityId: role.id, stage: role.stage, fitScore: role.score },
    });
  }

  const northstarApplication = await db.application.findUniqueOrThrow({ where: { opportunityId: "opportunity-northstar" } });

  await db.contact.upsert({
    where: { id: "contact-demo-mentor" },
    update: { name: "Ananya Rao", role: "Product Lead", companyId: "company-opportunity-northstar" },
    create: { id: "contact-demo-mentor", workspaceId: workspace.id, ownerId: user.id, companyId: "company-opportunity-northstar", name: "Ananya Rao", role: "Product Lead", relationship: "Alumni connection", nextAction: "Send a thank-you note" },
  });
  await db.interview.upsert({
    where: { id: "interview-demo-northstar" },
    update: { type: InterviewKind.BEHAVIORAL, interviewer: "Ananya Rao", scheduledAt: interviewTime },
    create: { id: "interview-demo-northstar", workspaceId: workspace.id, applicationId: northstarApplication.id, type: InterviewKind.BEHAVIORAL, scheduledAt: interviewTime, interviewer: "Ananya Rao" },
  });
  await db.task.upsert({
    where: { id: "task-demo-prep" },
    update: { title: "Prepare interview stories", status: TaskStatus.OPEN, dueAt: taskTime },
    create: { id: "task-demo-prep", workspaceId: workspace.id, ownerId: user.id, applicationId: northstarApplication.id, interviewId: "interview-demo-northstar", title: "Prepare interview stories", description: "Choose two examples about product decisions and collaboration.", dueAt: taskTime },
  });
  console.log("Seeded demo workspace", { email: user.email, workspace: workspace.name, credentials: "demo@careerpilot.dev / demo1234" });
}

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await db.$disconnect(); });
