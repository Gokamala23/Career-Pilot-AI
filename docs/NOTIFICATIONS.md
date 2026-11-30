# Notifications and scheduled reminders

Notifications are stored for their target `userId` and workspace. The workspace shell bell loads only the signed-in user's latest 50 notifications and unread count. Marking one or all as read persists `readAt` in PostgreSQL.

The daily `/api/cron/notifications` route uses a bearer token and fails closed with HTTP 503 when `CRON_SECRET` is unset and HTTP 401 when the token is invalid. `vercel.json` schedules it at 08:00 UTC daily. Set the same high-entropy `CRON_SECRET` in the deployment environment so the Vercel cron request can authenticate.

The cron creates reminders for applications with no stage change for 14 days, interviews 24–48 hours away, and open tasks due within 24 hours. Applications in Accepted, Rejected, Withdrawn, or Archived do not receive stale reminders; interviews and tasks linked to Archived applications are excluded. A nullable unique `dedupeKey` identifies each stale interval, interview schedule, or task due date. PostgreSQL `createMany(skipDuplicates)` makes reruns and concurrent cron invocations idempotent, including after the user has read a notification.

This implementation provides in-app notifications only. It does not claim email, push, SMS, or other delivery channels.
