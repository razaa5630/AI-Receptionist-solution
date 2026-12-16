import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { CallEventService } from "@/services/call-event.service";
import { recordAuditLog } from "@/lib/security/audit";

const outboundSchema = z.object({
  toNumber: z.string().min(7),
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  reason: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = outboundSchema.parse(await request.json());

    const call = await CallEventService.initiateOutboundCall(body);

    await recordAuditLog({
      actorId: user.userId,
      actorEmail: user.email,
      action: "OUTBOUND_CALL_INITIATED",
      resource: "Call",
      resourceId: call.id,
      details: { toNumber: body.toNumber },
    });

    return ok(call, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
