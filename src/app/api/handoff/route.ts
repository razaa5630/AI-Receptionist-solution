import { z } from "zod";
import { AdminRole, CallbackStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { HandoffService } from "@/services/handoff.service";

const createCallbackSchema = z.object({
  callerName: z.string().min(1),
  callerPhone: z.string().min(1),
  reason: z.string().min(1),
  urgency: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
  preferredTime: z.string().optional(),
});

const patchCallbackSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(CallbackStatus),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const [callbacks, notifications] = await Promise.all([
      prisma.callbackRequest.findMany({
        include: { customer: true, assignedStaff: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.findMany({
        where: { type: "HANDOFF_ALERT" },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);
    return ok({ callbacks, notifications });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = createCallbackSchema.parse(await request.json());
    const cb = await HandoffService.createCallbackRequest(body);
    return ok(cb, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = patchCallbackSchema.parse(await request.json());
    const updated = await prisma.callbackRequest.update({
      where: { id: body.id },
      data: { status: body.status, notes: body.notes },
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
