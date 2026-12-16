import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

const staffSchema = z.object({
  name: z.string().min(1),
  roleTitle: z.string().min(1),
  email: z.string().email().nullable().optional().or(z.literal("")),
  phone: z.string().nullable().optional(),
  transferNumber: z.string().nullable().optional(),
  calendarId: z.string().nullable().optional(),
  isAvailableForBooking: z.boolean().optional(),
  isAvailableForHandoff: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const staff = await prisma.staffMember.findMany({
      orderBy: { name: "asc" },
    });
    return ok(staff);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN]);
    const body = staffSchema.parse(await request.json());
    const created = await prisma.staffMember.create({
      data: {
        name: body.name,
        roleTitle: body.roleTitle,
        email: body.email === "" ? null : (body.email ?? null),
        phone: body.phone ?? null,
        transferNumber: body.transferNumber ?? null,
        calendarId: body.calendarId ?? null,
        isAvailableForBooking: body.isAvailableForBooking ?? true,
        isAvailableForHandoff: body.isAvailableForHandoff ?? true,
      },
    });
    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) throw new Error("Staff id is required");
    await prisma.staffMember.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
