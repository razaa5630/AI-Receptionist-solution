import { CallChannel, CallDirection, CallStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CustomerService } from "./customer.service";
import { getActiveVoiceProvider } from "@/adapters/voice/voice-provider.factory";
import { BackgroundJobService } from "./background-job.service";

export class CallEventService {
  static async verifyOutboundEligibility(params: {
    toNumber: string;
    customerId?: string;
  }): Promise<{ eligible: boolean; reason?: string; customerId?: string }> {
    const customer = params.customerId
      ? await prisma.customer.findUnique({ where: { id: params.customerId } })
      : await CustomerService.findMatchingCustomer({ phone: params.toNumber });

    if (customer) {
      if (customer.optOutCalling) {
        return {
          eligible: false,
          reason: "Customer has opted out of outbound calls",
          customerId: customer.id,
        };
      }
      if (!customer.consentToCall) {
        return {
          eligible: false,
          reason: "Customer has not granted calling consent",
          customerId: customer.id,
        };
      }
    }

    // Check calling time restrictions
    const voiceConfig = await prisma.voiceConfiguration.findFirst();
    if (voiceConfig) {
      const nowHHMM = new Date().toTimeString().slice(0, 5);
      if (
        nowHHMM < voiceConfig.callingHoursStart ||
        nowHHMM > voiceConfig.callingHoursEnd
      ) {
        return {
          eligible: false,
          reason: `Outbound calls are restricted to ${voiceConfig.callingHoursStart} - ${voiceConfig.callingHoursEnd}`,
          customerId: customer?.id,
        };
      }
    }

    return { eligible: true, customerId: customer?.id };
  }

  static async initiateOutboundCall(params: {
    toNumber: string;
    customerId?: string;
    customerName?: string;
    reason?: string;
  }) {
    const eligibility = await this.verifyOutboundEligibility({
      toNumber: params.toNumber,
      customerId: params.customerId,
    });

    if (!eligibility.eligible) {
      throw new Error(eligibility.reason || "Outbound call not permitted");
    }

    const provider = await getActiveVoiceProvider();
    const res = await provider.initiateOutboundCall({
      toNumber: params.toNumber,
      customerId: eligibility.customerId,
      customerName: params.customerName,
      reason: params.reason,
    });

    if (!res.initiated) {
      throw new Error(res.error || "Failed to initiate outbound call");
    }

    const call = await prisma.call.create({
      data: {
        providerCallId: res.providerCallId ?? null,
        provider: provider.name,
        direction: CallDirection.OUTBOUND,
        channel: CallChannel.PHONE,
        status: CallStatus.RINGING,
        toNumber: params.toNumber,
        customerId: eligibility.customerId ?? null,
        metadata: params.reason ? { reason: params.reason } : undefined,
      },
    });

    return call;
  }

  static async recordCallStart(params: {
    providerCallId: string;
    provider?: string;
    direction?: CallDirection;
    channel?: CallChannel;
    fromNumber?: string;
    toNumber?: string;
  }) {
    const customer = params.fromNumber
      ? await CustomerService.findMatchingCustomer({ phone: params.fromNumber })
      : null;

    const existing = await prisma.call.findUnique({
      where: { providerCallId: params.providerCallId },
    });

    if (existing) {
      return prisma.call.update({
        where: { id: existing.id },
        data: { status: CallStatus.IN_PROGRESS, answeredAt: new Date() },
      });
    }

    return prisma.call.create({
      data: {
        providerCallId: params.providerCallId,
        provider: params.provider || "VAPI",
        direction: params.direction || CallDirection.INBOUND,
        channel: params.channel || CallChannel.PHONE,
        status: CallStatus.IN_PROGRESS,
        fromNumber: params.fromNumber ?? null,
        toNumber: params.toNumber ?? null,
        customerId: customer?.id ?? null,
        answeredAt: new Date(),
      },
    });
  }

  static async appendTranscript(params: {
    providerCallId: string;
    speaker: string;
    text: string;
  }) {
    const call = await prisma.call.findUnique({
      where: { providerCallId: params.providerCallId },
    });
    if (!call) return null;

    return prisma.callTranscript.create({
      data: {
        callId: call.id,
        speaker: params.speaker,
        text: params.text,
      },
    });
  }

  static async recordCallEnd(params: {
    providerCallId: string;
    endedReason?: string;
    summary?: string;
    durationSeconds?: number;
    recordingUrl?: string;
    cost?: number;
  }) {
    const call = await prisma.call.findUnique({
      where: { providerCallId: params.providerCallId },
    });
    if (!call) return null;

    const isMissed =
      params.endedReason === "customer-did-not-answer" ||
      params.endedReason === "no-answer" ||
      params.endedReason === "voicemail" ||
      (params.durationSeconds !== undefined &&
        params.durationSeconds < 3 &&
        call.direction === CallDirection.INBOUND);

    const status = call.transferredToHuman
      ? CallStatus.TRANSFERRED
      : isMissed
        ? CallStatus.MISSED
        : CallStatus.COMPLETED;

    const updated = await prisma.call.update({
      where: { id: call.id },
      data: {
        status,
        endedAt: new Date(),
        durationSeconds: params.durationSeconds ?? call.durationSeconds,
        summary: params.summary ?? call.summary,
        endedReason: params.endedReason ?? null,
        cost:
          params.cost !== undefined
            ? new Prisma.Decimal(params.cost)
            : undefined,
      },
    });

    if (params.recordingUrl) {
      await prisma.callRecording.create({
        data: {
          callId: call.id,
          storageUrl: params.recordingUrl,
          durationSeconds: params.durationSeconds ?? 0,
          consentObtained: true,
        },
      });
    }

    if (isMissed && call.fromNumber) {
      await BackgroundJobService.enqueueJob({
        jobType: "MISSED_CALL_FOLLOWUP",
        payload: { callId: call.id, fromNumber: call.fromNumber },
        idempotencyKey: `missed-call-${call.id}`,
      });
    }

    return updated;
  }
}
