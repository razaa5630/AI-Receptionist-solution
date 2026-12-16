import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/security/auth";
import { getActiveVoiceProvider } from "@/adapters/voice/voice-provider.factory";
import { ReceptionistService } from "@/services/receptionist.service";

const voiceConfigSchema = z.object({
  provider: z.enum(["VAPI", "RETELL", "OPENAI_REALTIME"]).optional(),
  assistantId: z.string().nullable().optional(),
  voiceId: z.string().optional(),
  voiceProvider: z.string().optional(),
  voiceGender: z.string().nullable().optional(),
  accent: z.string().nullable().optional(),
  language: z.string().optional(),
  aiModel: z.string().optional(),
  speakingSpeed: z.number().min(0.5).max(2.0).optional(),
  responseDelaySeconds: z.number().min(0).max(5).optional(),
  interruptionSensitivity: z.number().min(0).max(1).optional(),
  maxCallDurationSeconds: z.number().int().min(60).max(3600).optional(),
  recordingConsentRequired: z.boolean().optional(),
  recordingConsentMessage: z.string().optional(),
  transferNumber: z.string().nullable().optional(),
  callingHoursStart: z.string().optional(),
  callingHoursEnd: z.string().optional(),
  syncToProvider: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAuth();
    const [config, provider] = await Promise.all([
      prisma.voiceConfiguration.findFirst(),
      getActiveVoiceProvider(),
    ]);
    const connectionStatus = await provider.getConnectionStatus();
    return ok({ config, connectionStatus });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAuth([AdminRole.ADMIN, AdminRole.STAFF]);
    const body = voiceConfigSchema.parse(await request.json());
    const { syncToProvider, ...data } = body;

    const existing = await prisma.voiceConfiguration.findFirst();
    const updated = existing
      ? await prisma.voiceConfiguration.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.voiceConfiguration.create({ data });

    let syncResult = null;
    if (syncToProvider) {
      const [provider, receptionist, systemPrompt] = await Promise.all([
        getActiveVoiceProvider(),
        prisma.receptionistProfile.findFirst(),
        ReceptionistService.buildSystemPrompt(),
      ]);
      const appUrl =
        process.env.APP_URL ||
        process.env.NEXT_PUBLIC_APP_URL ||
        "http://localhost:3000";

      syncResult = await provider.syncAssistant({
        name: receptionist?.name || "AI Receptionist",
        systemPrompt,
        greeting:
          receptionist?.greeting ||
          "Thank you for calling! How may I assist you today?",
        voiceId: updated.voiceId,
        voiceProvider: updated.voiceProvider,
        language: updated.language,
        aiModel: updated.aiModel,
        maxDurationSeconds: updated.maxCallDurationSeconds,
        serverUrl: appUrl,
      });

      if (syncResult.synced && syncResult.assistantId) {
        await prisma.voiceConfiguration.update({
          where: { id: updated.id },
          data: { assistantId: syncResult.assistantId },
        });
      }
    }

    return ok({ config: updated, syncResult });
  } catch (err) {
    return handleApiError(err);
  }
}
