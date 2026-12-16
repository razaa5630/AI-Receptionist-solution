import { VapiClient } from "@vapi-ai/server-sdk";
import {
  OutboundCallParams,
  ProviderConnectionStatus,
  VoiceProviderAdapter,
} from "./voice-provider.interface";
import { AI_TOOL_DEFINITIONS } from "@/services/tool-execution.service";

export class VapiProvider implements VoiceProviderAdapter {
  readonly name = "VAPI";

  private getApiKey(): string | null {
    return process.env.VAPI_API_KEY || null;
  }

  isConfigured(): boolean {
    return Boolean(this.getApiKey());
  }

  private getClient(): VapiClient {
    const token = this.getApiKey();
    if (!token) {
      throw new Error("VAPI_API_KEY is not configured");
    }
    return new VapiClient({ token });
  }

  async getConnectionStatus(): Promise<ProviderConnectionStatus> {
    if (!this.isConfigured()) {
      return {
        provider: this.name,
        connected: false,
        status: "NOT_CONNECTED",
        details: "VAPI_API_KEY is not configured in environment variables.",
      };
    }

    try {
      const client = this.getClient();
      const numbers = await client.phoneNumbers.list();
      return {
        provider: this.name,
        connected: true,
        status: "CONNECTED",
        details: `Connected to Vapi (${numbers.length} phone number(s) found)`,
        phoneNumbers: numbers.map((n) => ({
          id: n.id,
          number: "number" in n && typeof n.number === "string" ? n.number : n.id,
          name: "name" in n && typeof n.name === "string" ? n.name : undefined,
          status: "CONNECTED",
        })),
      };
    } catch (err) {
      return {
        provider: this.name,
        connected: false,
        status: "ERROR",
        details:
          err instanceof Error ? err.message : "Failed to connect to Vapi API",
      };
    }
  }

  async syncAssistant(config: {
    name: string;
    systemPrompt: string;
    greeting: string;
    voiceId: string;
    voiceProvider: string;
    language: string;
    aiModel: string;
    maxDurationSeconds: number;
    serverUrl: string;
  }): Promise<{ synced: boolean; assistantId?: string; error?: string }> {
    if (!this.isConfigured()) {
      return { synced: false, error: "VAPI_API_KEY is not configured" };
    }

    try {
      const client = this.getClient();
      const existingId = process.env.VAPI_ASSISTANT_ID;

      const toolsPayload = AI_TOOL_DEFINITIONS.map((t) => ({
        type: "function" as const,
        function: t.function,
        server: { url: `${config.serverUrl}/api/webhooks/vapi` },
      }));

      const assistantBody = {
        name: config.name,
        firstMessage: config.greeting,
        maxDurationSeconds: config.maxDurationSeconds,
        serverUrl: `${config.serverUrl}/api/webhooks/vapi`,
        model: {
          provider: "openai" as const,
          model: config.aiModel,
          messages: [{ role: "system" as const, content: config.systemPrompt }],
          tools: toolsPayload,
        },
        voice: {
          provider: (config.voiceProvider || "11labs") as "11labs",
          voiceId: config.voiceId,
        },
      };

      if (existingId) {
        const updated = await client.assistants.update(
          existingId,
          assistantBody as never
        );
        return { synced: true, assistantId: updated.id };
      }

      const created = await client.assistants.create(assistantBody as never);
      return { synced: true, assistantId: created.id };
    } catch (err) {
      return {
        synced: false,
        error: err instanceof Error ? err.message : "Failed to sync assistant",
      };
    }
  }

  async initiateOutboundCall(
    params: OutboundCallParams
  ): Promise<{ initiated: boolean; providerCallId?: string; error?: string }> {
    if (!this.isConfigured()) {
      return { initiated: false, error: "VAPI_API_KEY is not configured" };
    }

    const phoneNumberId =
      params.fromPhoneNumberId || process.env.VAPI_PHONE_NUMBER_ID;
    const assistantId = params.assistantId || process.env.VAPI_ASSISTANT_ID;

    if (!phoneNumberId || !assistantId) {
      return {
        initiated: false,
        error:
          "VAPI_PHONE_NUMBER_ID and VAPI_ASSISTANT_ID are required for outbound calls",
      };
    }

    try {
      const client = this.getClient();
      const call = await client.calls.create({
        phoneNumberId,
        assistantId,
        customer: {
          number: params.toNumber,
          name: params.customerName,
        },
      });
      const callId = "id" in call ? call.id : undefined;
      return { initiated: true, providerCallId: callId };
    } catch (err) {
      return {
        initiated: false,
        error: err instanceof Error ? err.message : "Outbound call failed",
      };
    }
  }

  async transferCall(
    providerCallId: string,
    destinationNumber: string
  ): Promise<{ transferred: boolean; error?: string }> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return { transferred: false, error: "VAPI_API_KEY is not configured" };
    }

    try {
      // Fetch call to get controlUrl if available, or use Vapi call control endpoint
      const client = this.getClient();
      const call = await client.calls.get(providerCallId);
      const controlUrl = (call as unknown as { monitor?: { controlUrl?: string } })
        ?.monitor?.controlUrl;

      if (!controlUrl) {
        return {
          transferred: false,
          error: "Call controlUrl not available for live transfer",
        };
      }

      const res = await fetch(controlUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          type: "transfer",
          destination: {
            type: "number",
            number: destinationNumber,
          },
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        return { transferred: false, error: `Transfer failed: ${text}` };
      }

      return { transferred: true };
    } catch (err) {
      return {
        transferred: false,
        error: err instanceof Error ? err.message : "Transfer error",
      };
    }
  }

  async endCall(
    providerCallId: string
  ): Promise<{ ended: boolean; error?: string }> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return { ended: false, error: "VAPI_API_KEY is not configured" };
    }
    try {
      const client = this.getClient();
      const call = await client.calls.get(providerCallId);
      const controlUrl = (call as unknown as { monitor?: { controlUrl?: string } })
        ?.monitor?.controlUrl;
      if (!controlUrl) {
        return { ended: false, error: "Call controlUrl not available" };
      }
      const res = await fetch(controlUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ type: "end-call" }),
      });
      return { ended: res.ok };
    } catch (err) {
      return {
        ended: false,
        error: err instanceof Error ? err.message : "Failed to end call",
      };
    }
  }
}
