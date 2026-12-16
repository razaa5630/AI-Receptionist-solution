import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { CustomerService } from "@/services/customer.service";

const createCustomerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional().or(z.literal("")),
  address: z.string().nullable().optional(),
  requirements: z.string().nullable().optional(),
  interestedServices: z.array(z.string()).optional(),
  source: z.string().optional(),
  notes: z.string().nullable().optional(),
});

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q");

    const customers = q
      ? await CustomerService.searchCustomers(q)
      : await prisma.customer.findMany({
          include: {
            _count: { select: { calls: true, appointments: true, leads: true } },
          },
          orderBy: { updatedAt: "desc" },
          take: 100,
        });

    return ok(customers);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = createCustomerSchema.parse(await request.json());
    const customer = await CustomerService.upsertCustomer({
      ...body,
      email: body.email === "" ? null : body.email,
    });
    return ok(customer, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
