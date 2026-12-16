import { z } from "zod";
import { AdminRole, LeadStatus } from "@prisma/client";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { LeadService } from "@/services/lead.service";

const patchLeadSchema = z.object({
  status: z.nativeEnum(LeadStatus).optional(),
  interestedService: z.string().nullable().optional(),
  estimatedValue: z.number().nonnegative().nullable().optional(),
  assignedStaffId: z.string().nullable().optional(),
  followUpAt: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const { id } = await context.params;
    const body = patchLeadSchema.parse(await request.json());

    const updated = await LeadService.updateLead(id, {
      ...body,
      followUpAt: body.followUpAt ? new Date(body.followUpAt) : undefined,
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
