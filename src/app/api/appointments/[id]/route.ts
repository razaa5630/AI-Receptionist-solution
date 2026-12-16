import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { AppointmentService } from "@/services/appointment.service";

const patchSchema = z.object({
  startTime: z.string().min(1),
  endTime: z.string().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const { id } = await context.params;
    const body = patchSchema.parse(await request.json());

    const updated = await AppointmentService.rescheduleAppointment(
      id,
      new Date(body.startTime),
      body.endTime ? new Date(body.endTime) : undefined
    );
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const reason = searchParams.get("reason") || undefined;

    const cancelled = await AppointmentService.cancelAppointment(id, reason);
    return ok(cancelled);
  } catch (err) {
    return handleApiError(err);
  }
}
