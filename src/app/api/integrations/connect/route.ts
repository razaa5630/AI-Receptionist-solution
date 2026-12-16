import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { encryptJson } from "@/lib/security/encryption";
import { GoogleCalendarAdapter } from "@/adapters/calendar/google-calendar.adapter";

const connectSchema = z.object({
  type: z.string().min(1),
  settings: z.record(z.unknown()).optional(),
  credentials: z.record(z.string()).optional(),
});

export async function POST(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN]);
    const body = connectSchema.parse(await request.json());

    if (body.type === "GOOGLE_CALENDAR") {
      if (!GoogleCalendarAdapter.isConfigured()) {
        return fail(
          "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI must be set in environment variables",
          400
        );
      }
      const authUrl = GoogleCalendarAdapter.getAuthUrl();
      return ok({ authUrl });
    }

    const encryptedConfig = body.credentials
      ? encryptJson(body.credentials)
      : undefined;

    const updated = await prisma.integration.upsert({
      where: { type: body.type },
      update: {
        encryptedConfig,
        settings: body.settings as never,
        lastCheckedAt: new Date(),
      },
      create: {
        type: body.type,
        name: body.type,
        status: "NOT_CONNECTED",
        encryptedConfig,
        settings: body.settings as never,
      },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
