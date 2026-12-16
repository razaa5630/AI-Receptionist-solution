import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const calls = await prisma.call.findMany({
      where: status ? { status: status as never } : undefined,
      include: {
        customer: { select: { id: true, name: true, phone: true, email: true } },
        transcripts: { orderBy: { timestamp: "asc" }, take: 50 },
        recordings: true,
      },
      orderBy: { startedAt: "desc" },
      take: 100,
    });

    return ok(calls);
  } catch (err) {
    return handleApiError(err);
  }
}
