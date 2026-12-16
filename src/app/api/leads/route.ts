import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { LeadService } from "@/services/lead.service";

const createLeadSchema = z.object({
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  title: z.string().min(1),
  interestedService: z.string().nullable().optional(),
  estimatedValue: z.number().nonnegative().nullable().optional(),
  source: z.string().optional(),
  notes: z.string().nullable().optional(),
  assignedStaffId: z.string().nullable().optional(),
});

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const leads = await prisma.lead.findMany({
      where: status ? { status: status as never } : undefined,
      include: { customer: true, assignedStaff: true },
      orderBy: { createdAt: "desc" },
    });
    return ok(leads);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = createLeadSchema.parse(await request.json());
    const lead = await LeadService.createLead(body);
    return ok(lead, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
