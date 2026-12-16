import {
  OutboundCallParams,
  ProviderConnectionStatus,
  VoiceProviderAdapter,
} from "./voice-provider.interface";

export class RetellProvider implements VoiceProviderAdapter {
  readonly name = "RETELL";

  isConfigured(): boolean {
    return false;
  }

  async getConnectionStatus(): Promise<ProviderConnectionStatus> {
    return {
      provider: this.name,
      connected: false,
      status: "NOT_CONNECTED",
      details: "Retell adapter ready; provider is not selected as primary.",
    };
  }

  async syncAssistant() {
    return { synced: false, error: "Retell provider is not configured" };
  }

  async initiateOutboundCall(_params: OutboundCallParams) {
    return { initiated: false, error: "Retell provider is not configured" };
  }

  async transferCall() {
    return { transferred: false, error: "Retell provider is not configured" };
  }

  async endCall() {
    return { ended: false, error: "Retell provider is not configured" };
  }
}
