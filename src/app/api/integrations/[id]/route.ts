import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth([AdminRole.ADMIN]);
    const { id } = await context.params;
    const integration = await prisma.integration.findUnique({ where: { id } });
    if (integration) {
      await prisma.integration.update({
        where: { id },
        data: { status: "NOT_CONNECTED", encryptedConfig: null },
      });
      if (integration.type === "GOOGLE_CALENDAR") {
        await prisma.calendarConnection.updateMany({
          where: { provider: "GOOGLE_CALENDAR" },
          data: { status: "NOT_CONNECTED", encryptedTokens: null },
        });
      }
    }
    return ok({ disconnected: true });
  } catch (err) {
    return handleApiError(err);
  }
}
