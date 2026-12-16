import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ReceptionistService } from "./receptionist.service";
import { AI_TOOL_DEFINITIONS, ToolExecutionService } from "./tool-execution.service";
import { CallEventService } from "./call-event.service";

export class WebhookService {
  static verifyVapiSignature(request: Request, rawBody: string): boolean {
    const secret = process.env.VAPI_WEBHOOK_SECRET;
    if (!secret) {
      // Allow in local dev when secret is not configured, but mark appropriately
      return process.env.NODE_ENV !== "production";
    }

    const headerSecret = request.headers.get("x-vapi-secret");
    if (headerSecret && headerSecret === secret) {
      return true;
    }

    const sig = request.headers.get("x-vapi-signature");
    if (sig) {
      const expected = crypto
        .createHmac("sha256", secret)
        .update(rawBody)
        .digest("hex");
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    }

    return false;
  }

  static async processVapiWebhook(
    payload: Record<string, unknown>,
    signatureValid: boolean
  ): Promise<Record<string, unknown>> {
    const message = (payload.message as Record<string, unknown>) || payload;
    const eventType = String(message.type || payload.type || "unknown");
    const callObj = (message.call as Record<string, unknown>) || {};
    const providerCallId = callObj.id ? String(callObj.id) : undefined;
    const eventId =
      (payload.id as string) ||
      (providerCallId ? `${providerCallId}-${eventType}-${Date.now()}` : undefined);

    const webhookRecord = await prisma.webhookEvent.create({
      data: {
        provider: "VAPI",
        eventId: eventId ?? null,
        eventType,
        payload: payload as Prisma.InputJsonValue,
        signatureValid,
        status: "RECEIVED",
      },
    });

    try {
      let responseBody: Record<string, unknown> = { ok: true };

      if (eventType === "assistant-request") {
        const [systemPrompt, receptionist, voiceConfig] = await Promise.all([
          ReceptionistService.buildSystemPrompt(),
          prisma.receptionistProfile.findFirst(),
          prisma.voiceConfiguration.findFirst(),
        ]);

        const appUrl =
          process.env.APP_URL ||
          process.env.NEXT_PUBLIC_APP_URL ||
          "http://localhost:3000";

        responseBody = {
          assistant: {
            name: receptionist?.name || "Ava",
            firstMessage:
              receptionist?.greeting ||
              "Thank you for calling! How may I assist you today?",
            maxDurationSeconds: voiceConfig?.maxCallDurationSeconds || 900,
            serverUrl: `${appUrl}/api/webhooks/vapi`,
            model: {
              provider: "openai",
              model: voiceConfig?.aiModel || "gpt-4o-mini",
              messages: [{ role: "system", content: systemPrompt }],
              tools: AI_TOOL_DEFINITIONS.map((t) => ({
                type: "function",
                function: t.function,
                server: { url: `${appUrl}/api/webhooks/vapi` },
              })),
            },
            voice: {
              provider: voiceConfig?.voiceProvider || "11labs",
              voiceId: voiceConfig?.voiceId || "21m00Tcm4TlvDq8ikWAM",
            },
          },
        };
      } else if (eventType === "tool-calls") {
        const toolCallList =
          (message.toolCallList as Array<{
            id: string;
            name?: string;
            arguments?: unknown;
            function?: { name: string; arguments?: unknown };
          }>) || [];

        const results = [];
        for (const tc of toolCallList) {
          const name = tc.name || tc.function?.name || "";
          let args = tc.arguments ?? tc.function?.arguments ?? {};
          if (typeof args === "string") {
            try {
              args = JSON.parse(args);
            } catch {
              args = {};
            }
          }
          const execRes = await ToolExecutionService.executeTool(name, args, {
            source: "PHONE_AI",
          });
          results.push({
            toolCallId: tc.id,
            result: JSON.stringify(execRes),
          });
        }
        responseBody = { results };
      } else if (eventType === "status-update") {
        const status = String(message.status || "");
        if (providerCallId && status === "in-progress") {
          const customerObj = (callObj.customer as Record<string, unknown>) || {};
          await CallEventService.recordCallStart({
            providerCallId,
            fromNumber: customerObj.number ? String(customerObj.number) : undefined,
          });
        }
      } else if (eventType === "transcript") {
        if (providerCallId && message.transcript) {
          await CallEventService.appendTranscript({
            providerCallId,
            speaker:
              message.role === "assistant" || message.role === "bot"
                ? "AI"
                : "CUSTOMER",
            text: String(message.transcript),
          });
        }
      } else if (eventType === "end-of-call-report") {
        if (providerCallId) {
          await CallEventService.recordCallEnd({
            providerCallId,
            endedReason: message.endedReason
              ? String(message.endedReason)
              : undefined,
            summary: message.summary ? String(message.summary) : undefined,
            durationSeconds:
              typeof message.durationSeconds === "number"
                ? Math.round(message.durationSeconds)
                : undefined,
            recordingUrl: message.recordingUrl
              ? String(message.recordingUrl)
              : undefined,
            cost: typeof message.cost === "number" ? message.cost : undefined,
          });
        }
      }

      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: "PROCESSED", processedAt: new Date() },
      });

      return responseBody;
    } catch (err) {
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: {
          status: "FAILED",
          error: err instanceof Error ? err.message : "Webhook processing error",
        },
      });
      throw err;
    }
  }
}
