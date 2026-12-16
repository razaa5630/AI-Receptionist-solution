import { JobStatus, Prisma } from "@prisma/client";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "@/lib/db";

let redisConnection: IORedis | null = null;
let defaultQueue: Queue | null = null;

function getQueue(): Queue | null {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) return null;
  try {
    if (!redisConnection) {
      redisConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    }
    if (!defaultQueue) {
      defaultQueue = new Queue("ai-receptionist-jobs", {
        connection: redisConnection as never,
      });
    }
    return defaultQueue;
  } catch {
    return null;
  }
}

export class BackgroundJobService {
  static async enqueueJob(params: {
    jobType: string;
    payload: Record<string, unknown>;
    idempotencyKey?: string;
    delayMs?: number;
  }) {
    if (params.idempotencyKey) {
      const existing = await prisma.backgroundJob.findUnique({
        where: { idempotencyKey: params.idempotencyKey },
      });
      if (existing) return existing;
    }

    const scheduledFor = params.delayMs
      ? new Date(Date.now() + params.delayMs)
      : new Date();

    const jobRecord = await prisma.backgroundJob.create({
      data: {
        jobType: params.jobType,
        queueName: "ai-receptionist-jobs",
        payload: params.payload as Prisma.InputJsonValue,
        idempotencyKey: params.idempotencyKey ?? null,
        status: JobStatus.PENDING,
        scheduledFor,
      },
    });

    const queue = getQueue();
    if (queue) {
      await queue.add(
        params.jobType,
        { jobId: jobRecord.id, ...params.payload },
        {
          jobId: jobRecord.id,
          delay: params.delayMs,
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
        }
      );
    }

    return jobRecord;
  }
}
