import { prisma } from "@/lib/db";
import { VoiceProviderAdapter } from "./voice-provider.interface";
import { VapiProvider } from "./vapi.provider";
import { RetellProvider } from "./retell.provider";
import { OpenAIRealtimeProvider } from "./openai-realtime.provider";

export async function getActiveVoiceProvider(): Promise<VoiceProviderAdapter> {
  const config = await prisma.voiceConfiguration.findFirst();
  const providerName = config?.provider || "VAPI";

  switch (providerName) {
    case "RETELL":
      return new RetellProvider();
    case "OPENAI_REALTIME":
      return new OpenAIRealtimeProvider();
    case "VAPI":
    default:
      return new VapiProvider();
  }
}
