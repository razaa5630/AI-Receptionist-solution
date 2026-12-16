import { prisma } from "@/lib/db";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await context.params;
    const call = await prisma.call.findUnique({
      where: { id },
      include: {
        customer: true,
        transcripts: { orderBy: { timestamp: "asc" } },
        recordings: true,
      },
    });
    if (!call) return fail("Call not found", 404);
    return ok(call);
  } catch (err) {
    return handleApiError(err);
  }
}
