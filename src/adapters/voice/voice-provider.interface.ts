export interface ProviderConnectionStatus {
  provider: string;
  connected: boolean;
  status: "CONNECTED" | "NOT_CONNECTED" | "ERROR";
  details?: string;
  phoneNumbers?: Array<{
    id: string;
    number: string;
    name?: string;
    status: string;
  }>;
}

export interface OutboundCallParams {
  toNumber: string;
  fromPhoneNumberId?: string;
  assistantId?: string;
  customerId?: string;
  customerName?: string;
  reason?: string;
}

export interface VoiceProviderAdapter {
  readonly name: string;
  isConfigured(): boolean;
  getConnectionStatus(): Promise<ProviderConnectionStatus>;
  syncAssistant(config: {
    name: string;
    systemPrompt: string;
    greeting: string;
    voiceId: string;
    voiceProvider: string;
    language: string;
    aiModel: string;
    maxDurationSeconds: number;
    serverUrl: string;
  }): Promise<{ synced: boolean; assistantId?: string; error?: string }>;
  initiateOutboundCall(
    params: OutboundCallParams
  ): Promise<{ initiated: boolean; providerCallId?: string; error?: string }>;
  transferCall(
    providerCallId: string,
    destinationNumber: string
  ): Promise<{ transferred: boolean; error?: string }>;
  endCall(providerCallId: string): Promise<{ ended: boolean; error?: string }>;
}
