import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

const hoursSchema = z.array(
  z.object({
    dayOfWeek: z.number().int().min(0).max(6),
    openTime: z.string().regex(/^\d{2}:\d{2}$/),
    closeTime: z.string().regex(/^\d{2}:\d{2}$/),
    isClosed: z.boolean(),
  })
);

export async function GET() {
  try {
    await requireAuth();
    const hours = await prisma.businessHours.findMany({
      orderBy: { dayOfWeek: "asc" },
    });
    return ok(hours);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const list = hoursSchema.parse(await request.json());
    const results = [];
    for (const item of list) {
      const updated = await prisma.businessHours.upsert({
        where: { dayOfWeek: item.dayOfWeek },
        update: {
          openTime: item.openTime,
          closeTime: item.closeTime,
          isClosed: item.isClosed,
        },
        create: item,
      });
      results.push(updated);
    }
    return ok(results);
  } catch (err) {
    return handleApiError(err);
  }
}
