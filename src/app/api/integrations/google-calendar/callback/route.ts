import { NextResponse } from "next/server";
import { GoogleCalendarAdapter } from "@/adapters/calendar/google-calendar.adapter";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const appUrl =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  if (error || !code) {
    return NextResponse.redirect(
      `${appUrl}/dashboard/integrations?error=${encodeURIComponent(error || "Missing OAuth code")}`
    );
  }

  try {
    await GoogleCalendarAdapter.handleOAuthCallback(code);
    return NextResponse.redirect(
      `${appUrl}/dashboard/integrations?connected=google-calendar`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth callback failed";
    return NextResponse.redirect(
      `${appUrl}/dashboard/integrations?error=${encodeURIComponent(msg)}`
    );
  }
}
