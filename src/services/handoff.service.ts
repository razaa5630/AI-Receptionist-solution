import { CallbackStatus, ConversationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CustomerService } from "./customer.service";

export class HandoffService {
  static async createCallbackRequest(data: {
    customerId?: string;
    callerName: string;
    callerPhone: string;
    reason: string;
    urgency?: string;
    preferredTime?: string | null;
    assignedStaffId?: string | null;
  }) {
    let customerId = data.customerId;
    if (!customerId && data.callerPhone) {
      const customer = await CustomerService.upsertCustomer({
        name: data.callerName,
        phone: data.callerPhone,
        source: "CALLBACK_REQUEST",
      });
      customerId = customer.id;
    }

    const callback = await prisma.callbackRequest.create({
      data: {
        customerId: customerId ?? null,
        callerName: data.callerName,
        callerPhone: data.callerPhone,
        reason: data.reason,
        urgency: data.urgency || "NORMAL",
        preferredTime: data.preferredTime ?? null,
        status: CallbackStatus.PENDING,
        assignedStaffId: data.assignedStaffId ?? null,
      },
      include: {
        customer: true,
        assignedStaff: true,
      },
    });

    await prisma.notification.create({
      data: {
        type: "HANDOFF_ALERT",
        channel: "IN_APP",
        recipient: "STAFF",
        subject: `Callback Request (${callback.urgency}): ${callback.callerName}`,
        content: `Phone: ${callback.callerPhone}\nReason: ${callback.reason}${callback.preferredTime ? `\nPreferred Time: ${callback.preferredTime}` : ""}`,
        status: "SENT",
        sentAt: new Date(),
      },
    });

    return callback;
  }

  static async requestHumanHandoff(params: {
    conversationId?: string;
    callId?: string;
    customerName?: string;
    customerPhone?: string;
    reason: string;
    urgency?: string;
  }) {
    // Find available staff member for handoff
    const availableStaff = await prisma.staffMember.findFirst({
      where: { isActive: true, isAvailableForHandoff: true },
      orderBy: { createdAt: "asc" },
    });

    const voiceConfig = await prisma.voiceConfiguration.findFirst();
    const transferNumber =
      availableStaff?.transferNumber ||
      availableStaff?.phone ||
      voiceConfig?.transferNumber ||
      null;

    if (params.conversationId) {
      await prisma.conversation.update({
        where: { id: params.conversationId },
        data: {
          status: ConversationStatus.PAUSED_FOR_HUMAN,
          aiPaused: true,
          assignedStaffId: availableStaff?.id ?? null,
        },
      });
    }

    if (params.callId && transferNumber) {
      await prisma.call.update({
        where: { id: params.callId },
        data: {
          transferredToHuman: true,
          transferTarget: transferNumber,
        },
      });
    }

    // Always create a callback/handoff record if staff transfer isn't immediately answered or as audit
    const callback = await this.createCallbackRequest({
      callerName: params.customerName || "Caller",
      callerPhone: params.customerPhone || "Unknown",
      reason: params.reason,
      urgency: params.urgency || "HIGH",
      assignedStaffId: availableStaff?.id ?? null,
    });

    return {
      handoffInitiated: true,
      transferAvailable: Boolean(transferNumber),
      transferNumber,
      assignedStaff: availableStaff
        ? { id: availableStaff.id, name: availableStaff.name, roleTitle: availableStaff.roleTitle }
        : null,
      callbackRequestId: callback.id,
    };
  }

  static async setAiPaused(conversationId: string, paused: boolean) {
    return prisma.conversation.update({
      where: { id: conversationId },
      data: {
        aiPaused: paused,
        status: paused
          ? ConversationStatus.PAUSED_FOR_HUMAN
          : ConversationStatus.ACTIVE,
      },
    });
  }
}
