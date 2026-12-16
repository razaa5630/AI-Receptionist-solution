import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { AppointmentService } from "@/services/appointment.service";

const createApptSchema = z.object({
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().nullable().optional(),
  customerEmail: z.string().nullable().optional(),
  serviceId: z.string().nullable().optional(),
  staffId: z.string().nullable().optional(),
  title: z.string().optional(),
  startTime: z.string().min(1),
  endTime: z.string().optional(),
  notes: z.string().nullable().optional(),
});

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const appointments = await prisma.appointment.findMany({
      where: status ? { status: status as never } : undefined,
      include: { customer: true, service: true, staff: true },
      orderBy: { startTime: "asc" },
    });
    return ok(appointments);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = createApptSchema.parse(await request.json());

    const created = await AppointmentService.createAppointment({
      ...body,
      startTime: new Date(body.startTime),
      endTime: body.endTime ? new Date(body.endTime) : undefined,
    });
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
