import { CallDirection, CallStatus, LeadStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const days = Math.min(Number(searchParams.get("days") || 30), 365);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const now = new Date();

    const [
      incomingCalls,
      outgoingCalls,
      answeredCalls,
      missedCalls,
      aiHandledCalls,
      humanTransfers,
      totalConversations,
      totalCustomers,
      newLeads,
      qualifiedLeads,
      appointmentsBooked,
      upcomingAppointments,
      avgStats,
      recentCalls,
      recentJobs,
    ] = await Promise.all([
      prisma.call.count({
        where: { direction: CallDirection.INBOUND, startedAt: { gte: since } },
      }),
      prisma.call.count({
        where: { direction: CallDirection.OUTBOUND, startedAt: { gte: since } },
      }),
      prisma.call.count({
        where: {
          status: { in: [CallStatus.COMPLETED, CallStatus.IN_PROGRESS] },
          startedAt: { gte: since },
        },
      }),
      prisma.call.count({
        where: { status: CallStatus.MISSED, startedAt: { gte: since } },
      }),
      prisma.call.count({
        where: {
          aiHandled: true,
          transferredToHuman: false,
          startedAt: { gte: since },
        },
      }),
      prisma.call.count({
        where: { transferredToHuman: true, startedAt: { gte: since } },
      }),
      prisma.conversation.count({ where: { startedAt: { gte: since } } }),
      prisma.customer.count(),
      prisma.lead.count({
        where: { status: LeadStatus.NEW, createdAt: { gte: since } },
      }),
      prisma.lead.count({
        where: { status: LeadStatus.QUALIFIED, createdAt: { gte: since } },
      }),
      prisma.appointment.count({ where: { createdAt: { gte: since } } }),
      prisma.appointment.count({
        where: {
          startTime: { gte: now },
          status: { in: ["SCHEDULED", "CONFIRMED", "RESCHEDULED"] },
        },
      }),
      prisma.call.aggregate({
        where: { startedAt: { gte: since } },
        _avg: { durationSeconds: true, responseTimeMs: true },
        _sum: { durationSeconds: true },
      }),
      prisma.call.findMany({
        where: { startedAt: { gte: since } },
        select: { startedAt: true, status: true, durationSeconds: true },
        orderBy: { startedAt: "asc" },
      }),
      prisma.backgroundJob.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
    ]);

    const totalCalls = incomingCalls + outgoingCalls;
    const aiResolutionRate =
      totalCalls > 0 ? Math.round((aiHandledCalls / totalCalls) * 100) : 0;

    return ok({
      kpis: {
        incomingCalls,
        outgoingCalls,
        answeredCalls,
        missedCalls,
        aiHandledCalls,
        humanTransfers,
        totalConversations,
        totalCustomers,
        newLeads,
        qualifiedLeads,
        appointmentsBooked,
        upcomingAppointments,
        avgCallDurationSeconds: Math.round(avgStats._avg.durationSeconds || 0),
        avgResponseTimeMs: Math.round(avgStats._avg.responseTimeMs || 0),
        aiResolutionRate,
        voiceUsageMinutes: Math.round((avgStats._sum.durationSeconds || 0) / 60),
      },
      recentCalls,
      recentJobs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
