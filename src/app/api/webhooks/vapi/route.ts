import { NextResponse } from "next/server";
import { WebhookService } from "@/services/webhook.service";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureValid = WebhookService.verifyVapiSignature(request, rawBody);

    if (!signatureValid && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody || "{}") as Record<string, unknown>;
    const result = await WebhookService.processVapiWebhook(
      payload,
      signatureValid
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error("Vapi webhook error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook error" },
      { status: 500 }
    );
  }
}
