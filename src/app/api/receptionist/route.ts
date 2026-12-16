import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { recordAuditLog } from "@/lib/security/audit";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  personality: z.string().optional(),
  tone: z.string().optional(),
  language: z.string().optional(),
  greeting: z.string().optional(),
  customInstructions: z.string().nullable().optional(),
  fallbackMessage: z.string().optional(),
  handoffMessage: z.string().optional(),
  aiDisclosureEnabled: z.boolean().optional(),
  aiDisclosureText: z.string().optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const profile = await prisma.receptionistProfile.findFirst();
    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = updateSchema.parse(await request.json());

    const existing = await prisma.receptionistProfile.findFirst();
    const updated = existing
      ? await prisma.receptionistProfile.update({
          where: { id: existing.id },
          data: body,
        })
      : await prisma.receptionistProfile.create({ data: body });

    await recordAuditLog({
      actorId: user.userId,
      actorEmail: user.email,
      action: "RECEPTIONIST_UPDATED",
      resource: "ReceptionistProfile",
      resourceId: updated.id,
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
