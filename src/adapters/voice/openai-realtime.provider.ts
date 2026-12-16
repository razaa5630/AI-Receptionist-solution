import {
  OutboundCallParams,
  ProviderConnectionStatus,
  VoiceProviderAdapter,
} from "./voice-provider.interface";

export class OpenAIRealtimeProvider implements VoiceProviderAdapter {
  readonly name = "OPENAI_REALTIME";

  isConfigured(): boolean {
    return false;
  }

  async getConnectionStatus(): Promise<ProviderConnectionStatus> {
    return {
      provider: this.name,
      connected: false,
      status: "NOT_CONNECTED",
      details:
        "OpenAI Realtime adapter ready; Vapi is currently the primary provider.",
    };
  }

  async syncAssistant() {
    return {
      synced: false,
      error: "OpenAI Realtime provider is not active",
    };
  }

  async initiateOutboundCall(_params: OutboundCallParams) {
    return {
      initiated: false,
      error: "OpenAI Realtime provider is not active",
    };
  }

  async transferCall() {
    return {
      transferred: false,
      error: "OpenAI Realtime provider is not active",
    };
  }

  async endCall() {
    return {
      ended: false,
      error: "OpenAI Realtime provider is not active",
    };
  }
}
