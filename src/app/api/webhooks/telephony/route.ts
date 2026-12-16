import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CallEventService } from "@/services/call-event.service";

export async function POST(request: Request) {
  try {
    const formData = await request.formData().catch(() => null);
    const payload: Record<string, string> = {};
    if (formData) {
      formData.forEach((v, k) => {
        payload[k] = String(v);
      });
    }

    await prisma.webhookEvent.create({
      data: {
        provider: "TWILIO",
        eventId: payload.CallSid || `twilio-${Date.now()}`,
        eventType: payload.CallStatus || "telephony-event",
        payload,
        signatureValid: Boolean(process.env.TWILIO_AUTH_TOKEN),
        status: "PROCESSED",
        processedAt: new Date(),
      },
    });

    if (payload.CallSid && payload.CallStatus === "in-progress") {
      await CallEventService.recordCallStart({
        providerCallId: payload.CallSid,
        provider: "TWILIO",
        fromNumber: payload.From,
        toNumber: payload.To,
      });
    }

    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`,
      { headers: { "Content-Type": "text/xml" } }
    );
  } catch (err) {
    console.error("Telephony webhook error:", err);
    return NextResponse.json({ error: "Telephony webhook error" }, { status: 500 });
  }
}
