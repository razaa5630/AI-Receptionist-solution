import { google } from "googleapis";
import { prisma } from "@/lib/db";
import { decryptJson, encryptJson } from "@/lib/security/encryption";

interface StoredGoogleTokens {
  access_token?: string;
  refresh_token?: string;
  expiry_date?: number;
}

export class GoogleCalendarAdapter {
  static isConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET &&
        process.env.GOOGLE_REDIRECT_URI
    );
  }

  static getOAuthClient() {
    if (!this.isConfigured()) {
      throw new Error("Google Calendar OAuth credentials are not configured");
    }
    return new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  static getAuthUrl(): string {
    const client = this.getOAuthClient();
    return client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [
        "https://www.googleapis.com/auth/calendar",
        "https://www.googleapis.com/auth/calendar.events",
        "https://www.googleapis.com/auth/userinfo.email",
      ],
    });
  }

  static async handleOAuthCallback(code: string) {
    const client = this.getOAuthClient();
    const { tokens } = await client.getToken(code);
    client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: client });
    const userInfo = await oauth2.userinfo.get();

    const encryptedTokens = encryptJson(tokens as Record<string, unknown>);
    await prisma.calendarConnection.upsert({
      where: { provider: "GOOGLE_CALENDAR" },
      update: {
        encryptedTokens,
        accountEmail: userInfo.data.email || null,
        calendarId: "primary",
        calendarName: "Primary Calendar",
        status: "CONNECTED",
        lastSyncedAt: new Date(),
        lastError: null,
      },
      create: {
        provider: "GOOGLE_CALENDAR",
        encryptedTokens,
        accountEmail: userInfo.data.email || null,
        calendarId: "primary",
        calendarName: "Primary Calendar",
        status: "CONNECTED",
        lastSyncedAt: new Date(),
      },
    });

    await prisma.integration.upsert({
      where: { type: "GOOGLE_CALENDAR" },
      update: { status: "CONNECTED", lastCheckedAt: new Date(), lastError: null },
      create: {
        type: "GOOGLE_CALENDAR",
        name: "Google Calendar",
        status: "CONNECTED",
        lastCheckedAt: new Date(),
      },
    });
  }

  private static async getAuthorizedCalendar() {
    const conn = await prisma.calendarConnection.findUnique({
      where: { provider: "GOOGLE_CALENDAR" },
    });
    if (!conn || conn.status !== "CONNECTED" || !conn.encryptedTokens) {
      return null;
    }
    if (!this.isConfigured()) return null;

    const tokens = decryptJson<StoredGoogleTokens>(conn.encryptedTokens);
    const client = this.getOAuthClient();
    client.setCredentials(tokens);

    return {
      calendar: google.calendar({ version: "v3", auth: client }),
      calendarId: conn.calendarId || "primary",
      fallbackPolicy: conn.fallbackPolicy,
    };
  }

  static async listBusySlots(startTime: Date, endTime: Date) {
    const ctx = await this.getAuthorizedCalendar();
    if (!ctx) return { connected: false, busy: [] as Array<{ start: string; end: string }> };

    const res = await ctx.calendar.freebusy.query({
      requestBody: {
        timeMin: startTime.toISOString(),
        timeMax: endTime.toISOString(),
        items: [{ id: ctx.calendarId }],
      },
    });

    const busy =
      res.data.calendars?.[ctx.calendarId]?.busy?.map((b) => ({
        start: b.start || "",
        end: b.end || "",
      })) || [];

    return { connected: true, busy };
  }

  static async createEvent(params: {
    summary: string;
    description?: string;
    startTime: Date;
    endTime: Date;
    attendeeEmail?: string | null;
  }): Promise<{ synced: boolean; eventId?: string; error?: string }> {
    const ctx = await this.getAuthorizedCalendar();
    if (!ctx) {
      return { synced: false, error: "Google Calendar not connected" };
    }

    try {
      const event = await ctx.calendar.events.insert({
        calendarId: ctx.calendarId,
        requestBody: {
          summary: params.summary,
          description: params.description,
          start: { dateTime: params.startTime.toISOString() },
          end: { dateTime: params.endTime.toISOString() },
          ...(params.attendeeEmail
            ? { attendees: [{ email: params.attendeeEmail }] }
            : {}),
        },
      });
      return { synced: true, eventId: event.data.id || undefined };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google Calendar error";
      return { synced: false, error: msg };
    }
  }

  static async updateEvent(
    eventId: string,
    params: { summary?: string; startTime: Date; endTime: Date }
  ): Promise<{ synced: boolean; error?: string }> {
    const ctx = await this.getAuthorizedCalendar();
    if (!ctx) return { synced: false, error: "Google Calendar not connected" };

    try {
      await ctx.calendar.events.patch({
        calendarId: ctx.calendarId,
        eventId,
        requestBody: {
          ...(params.summary ? { summary: params.summary } : {}),
          start: { dateTime: params.startTime.toISOString() },
          end: { dateTime: params.endTime.toISOString() },
        },
      });
      return { synced: true };
    } catch (err) {
      return {
        synced: false,
        error: err instanceof Error ? err.message : "Failed to update event",
      };
    }
  }

  static async cancelEvent(eventId: string): Promise<{ synced: boolean; error?: string }> {
    const ctx = await this.getAuthorizedCalendar();
    if (!ctx) return { synced: false, error: "Google Calendar not connected" };

    try {
      await ctx.calendar.events.delete({
        calendarId: ctx.calendarId,
        eventId,
      });
      return { synced: true };
    } catch (err) {
      return {
        synced: false,
        error: err instanceof Error ? err.message : "Failed to delete event",
      };
    }
  }
}
