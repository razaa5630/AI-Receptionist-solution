import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { recordAuditLog } from "@/lib/security/audit";
import { CompanyService } from "@/services/company.service";

const updateCompanySchema = z.object({
  name: z.string().min(1).optional(),
  logoUrl: z.string().nullable().optional(),
  industry: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  email: z.string().email().nullable().optional().or(z.literal("")),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  postalCode: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  timezone: z.string().optional(),
  allowedDomains: z.array(z.string()).optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const context = await CompanyService.getFullCompanyContext();
    return ok(context);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = updateCompanySchema.parse(await request.json());

    const updated = await CompanyService.updateCompanyProfile({
      ...body,
      email: body.email === "" ? null : body.email,
    });

    await recordAuditLog({
      actorId: user.userId,
      actorEmail: user.email,
      action: "COMPANY_PROFILE_UPDATED",
      resource: "CompanyProfile",
      resourceId: updated.id,
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
