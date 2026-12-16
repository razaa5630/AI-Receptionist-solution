import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

const serviceSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  isProduct: z.boolean().optional(),
  price: z.number().nonnegative().nullable().optional(),
  currency: z.string().optional(),
  priceType: z.string().optional(),
  durationMinutes: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const services = await prisma.businessService.findMany({
      orderBy: { name: "asc" },
    });
    return ok(services);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = serviceSchema.parse(await request.json());
    const created = await prisma.businessService.create({
      data: {
        name: body.name,
        description: body.description ?? null,
        category: body.category ?? null,
        isProduct: body.isProduct ?? false,
        price: body.price ?? null,
        currency: body.currency ?? "USD",
        priceType: body.priceType ?? "FIXED",
        durationMinutes: body.durationMinutes ?? 30,
        isActive: body.isActive ?? true,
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
    if (!id) throw new Error("Service id is required");
    await prisma.businessService.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
