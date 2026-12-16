import { Worker } from "bullmq";
import IORedis from "ioredis";
import { JobStatus } from "@prisma/client";
import { prisma } from "../lib/db";
import { NotificationService } from "../services/notification.service";
import { ReminderService } from "../services/reminder.service";
import { KnowledgeProcessingService } from "../services/knowledge.service";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6380";
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

const worker = new Worker(
  "ai-receptionist-jobs",
  async (job) => {
    const jobId = job.data?.jobId as string | undefined;
    if (jobId) {
      await prisma.backgroundJob.update({
        where: { id: jobId },
        data: {
          status: JobStatus.PROCESSING,
          startedAt: new Date(),
          attempts: { increment: 1 },
        },
      });
    }

    try {
      switch (job.name) {
        case "MISSED_CALL_FOLLOWUP": {
          const fromNumber = String(job.data.fromNumber || "");
          await prisma.notification.create({
            data: {
              type: "MISSED_CALL",
              channel: "IN_APP",
              recipient: "STAFF",
              subject: `Missed Call Follow-up: ${fromNumber}`,
              content: `A call from ${fromNumber} was missed. Follow-up queued.`,
              status: "SENT",
              sentAt: new Date(),
            },
          });
          if (fromNumber && NotificationService.isWhatsAppConfigured()) {
            await NotificationService.sendWhatsAppMessage({
              to: fromNumber,
              type: "MISSED_CALL",
              body: "We noticed we missed your call. Reply here or call us back anytime and our AI receptionist will be happy to help!",
            });
          }
          break;
        }
        case "APPOINTMENT_REMINDER": {
          await ReminderService.processUpcomingAppointmentReminders();
          break;
        }
        case "KNOWLEDGE_REINDEX": {
          if (job.data.documentId) {
            await KnowledgeProcessingService.reindexDocument(
              String(job.data.documentId)
            );
          }
          break;
        }
        case "DAILY_REPORT": {
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          const [calls, appointments, leads] = await Promise.all([
            prisma.call.count({ where: { startedAt: { gte: todayStart } } }),
            prisma.appointment.count({
              where: { createdAt: { gte: todayStart } },
            }),
            prisma.lead.count({ where: { createdAt: { gte: todayStart } } }),
          ]);
          const company = await prisma.companyProfile.findFirst();
          if (company?.email) {
            await NotificationService.sendEmail({
              to: company.email,
              subject: `Daily AI Receptionist Report — ${company.name}`,
              type: "DAILY_REPORT",
              html: `<h3>Daily Summary</h3><ul><li>Calls: ${calls}</li><li>Appointments Booked: ${appointments}</li><li>New Leads: ${leads}</li></ul>`,
            });
          }
          break;
        }
      }

      if (jobId) {
        await prisma.backgroundJob.update({
          where: { id: jobId },
          data: { status: JobStatus.COMPLETED, completedAt: new Date() },
        });
      }
    } catch (err) {
      if (jobId) {
        await prisma.backgroundJob.update({
          where: { id: jobId },
          data: {
            status: JobStatus.FAILED,
            lastError: err instanceof Error ? err.message : "Job failed",
          },
        });
      }
      throw err;
    }
  },
  { connection: connection as never }
);

worker.on("completed", (job) => {
  console.log(`[Worker] Completed job ${job.id} (${job.name})`);
});

worker.on("failed", (job, err) => {
  console.error(`[Worker] Failed job ${job?.id} (${job?.name}):`, err);
});

console.log("AI Receptionist background worker started.");
