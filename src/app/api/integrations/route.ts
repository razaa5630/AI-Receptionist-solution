import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { GoogleCalendarAdapter } from "@/adapters/calendar/google-calendar.adapter";
import { NotificationService } from "@/services/notification.service";

export async function GET() {
  try {
    await requireAuth();
    const [integrations, calendarConn, voiceProviders] = await Promise.all([
      prisma.integration.findMany({ orderBy: { name: "asc" } }),
      prisma.calendarConnection.findUnique({
        where: { provider: "GOOGLE_CALENDAR" },
      }),
      prisma.voiceProviderConnection.findMany({ orderBy: { provider: "asc" } }),
    ]);

    return ok({
      integrations,
      calendar: calendarConn
        ? {
            provider: calendarConn.provider,
            status: calendarConn.status,
            accountEmail: calendarConn.accountEmail,
            calendarName: calendarConn.calendarName,
            fallbackPolicy: calendarConn.fallbackPolicy,
            oauthConfigured: GoogleCalendarAdapter.isConfigured(),
          }
        : null,
      voiceProviders,
      envStatus: {
        openai: Boolean(process.env.OPENAI_API_KEY),
        vapi: Boolean(process.env.VAPI_API_KEY),
        vapiPublic: Boolean(process.env.VAPI_PUBLIC_KEY),
        twilio: Boolean(
          process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
        ),
        googleCalendar: GoogleCalendarAdapter.isConfigured(),
        email: NotificationService.isEmailConfigured(),
        whatsapp: NotificationService.isWhatsAppConfigured(),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
