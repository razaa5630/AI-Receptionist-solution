import { z } from "zod";
import { AdminRole, CallStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { getActiveVoiceProvider } from "@/adapters/voice/voice-provider.factory";
import { recordAuditLog } from "@/lib/security/audit";

const transferSchema = z.object({
  destinationNumber: z.string().min(7).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const { id } = await context.params;
    const body = transferSchema.parse(await request.json().catch(() => ({})));

    const call = await prisma.call.findUnique({ where: { id } });
    if (!call) return fail("Call not found", 404);

    const voiceConfig = await prisma.voiceConfiguration.findFirst();
    const target = body.destinationNumber || voiceConfig?.transferNumber;
    if (!target) {
      return fail("No transfer destination number configured", 400);
    }

    if (!call.providerCallId) {
      return fail("Call does not have an active providerCallId", 400);
    }

    const provider = await getActiveVoiceProvider();
    const res = await provider.transferCall(call.providerCallId, target);
    if (!res.transferred) {
      return fail(res.error || "Transfer failed", 502);
    }

    const updated = await prisma.call.update({
      where: { id: call.id },
      data: {
        transferredToHuman: true,
        transferTarget: target,
        status: CallStatus.TRANSFERRED,
      },
    });

    await recordAuditLog({
      actorId: user.userId,
      actorEmail: user.email,
      action: "CALL_TRANSFERRED",
      resource: "Call",
      resourceId: call.id,
      details: { target },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
