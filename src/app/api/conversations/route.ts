import { z } from "zod";
import { AdminRole, SenderType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { HandoffService } from "@/services/handoff.service";

const actionSchema = z.object({
  conversationId: z.string().min(1),
  action: z.enum(["PAUSE_AI", "RESUME_AI", "SEND_STAFF_MESSAGE"]),
  message: z.string().optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const conversations = await prisma.conversation.findMany({
      include: {
        customer: true,
        assignedStaff: true,
        messages: { orderBy: { createdAt: "asc" }, take: 50 },
      },
      orderBy: { updatedAt: "desc" },
      take: 50,
    });
    return ok(conversations);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = actionSchema.parse(await request.json());

    if (body.action === "PAUSE_AI") {
      const updated = await HandoffService.setAiPaused(body.conversationId, true);
      return ok(updated);
    }

    if (body.action === "RESUME_AI") {
      const updated = await HandoffService.setAiPaused(
        body.conversationId,
        false
      );
      return ok(updated);
    }

    if (body.action === "SEND_STAFF_MESSAGE" && body.message) {
      const msg = await prisma.message.create({
        data: {
          conversationId: body.conversationId,
          senderType: SenderType.STAFF,
          content: body.message,
        },
      });
      await HandoffService.setAiPaused(body.conversationId, true);
      return ok(msg, 201);
    }

    return ok({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
