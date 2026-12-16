import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { normalizeEmail, normalizePhone } from "@/lib/utils";

const patchCustomerSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional().or(z.literal("")),
  address: z.string().nullable().optional(),
  requirements: z.string().nullable().optional(),
  interestedServices: z.array(z.string()).optional(),
  status: z.string().optional(),
  notes: z.string().nullable().optional(),
  consentToCall: z.boolean().optional(),
  optOutCalling: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await context.params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        calls: { orderBy: { startedAt: "desc" } },
        conversations: { orderBy: { startedAt: "desc" } },
        appointments: { orderBy: { startTime: "desc" }, include: { service: true, staff: true } },
        leads: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!customer) return fail("Customer not found", 404);
    return ok(customer);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const { id } = await context.params;
    const body = patchCustomerSchema.parse(await request.json());

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        ...body,
        email: body.email === "" ? null : body.email,
        normalizedPhone:
          body.phone !== undefined ? normalizePhone(body.phone) : undefined,
        normalizedEmail:
          body.email !== undefined
            ? normalizeEmail(body.email === "" ? null : body.email)
            : undefined,
        optOutAt: body.optOutCalling ? new Date() : undefined,
      },
    });
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
