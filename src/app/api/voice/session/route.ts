import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { ReceptionistService } from "@/services/receptionist.service";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`voice-session:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  const company = await prisma.companyProfile.findFirst();
  const origin = request.headers.get("origin") || request.headers.get("referer") || "";

  // Restrict widget usage to authorized company domains when configured
  if (company?.allowedDomains && company.allowedDomains.length > 0 && origin) {
    try {
      const host = new URL(origin).hostname;
      const isAllowed = company.allowedDomains.some(
        (d) => host === d || host.endsWith(`.${d}`)
      );
      if (!isAllowed) {
        return NextResponse.json(
          { success: false, error: `Domain ${host} is not authorized for this widget` },
          { status: 403 }
        );
      }
    } catch {
      // Ignore malformed origin header
    }
  }

  const publicKey = process.env.VAPI_PUBLIC_KEY || null;
  const assistantId = process.env.VAPI_ASSISTANT_ID || null;
  const [receptionist, voiceConfig] = await Promise.all([
    prisma.receptionistProfile.findFirst(),
    prisma.voiceConfiguration.findFirst(),
  ]);

  if (!publicKey) {
    return NextResponse.json({
      success: true,
      data: {
        connected: false,
        status: "NOT_CONNECTED",
        error: "VAPI_PUBLIC_KEY is not configured",
        companyName: company?.name || "Company",
        receptionistName: receptionist?.name || "Ava",
      },
    });
  }

  const systemPrompt = await ReceptionistService.buildSystemPrompt();

  // Create a web voice conversation record
  const conversation = await prisma.conversation.create({
    data: {
      channel: "WEB_VOICE",
      status: "ACTIVE",
    },
  });

  return NextResponse.json({
    success: true,
    data: {
      connected: true,
      status: "CONNECTED",
      publicKey,
      assistantId,
      conversationId: conversation.id,
      companyName: company?.name || "Company",
      receptionistName: receptionist?.name || "Ava",
      greeting:
        receptionist?.greeting ||
        "Hello! How can I help you today?",
      voiceConfig: {
        voiceProvider: voiceConfig?.voiceProvider || "11labs",
        voiceId: voiceConfig?.voiceId || "21m00Tcm4TlvDq8ikWAM",
        aiModel: voiceConfig?.aiModel || "gpt-4o-mini",
        language: voiceConfig?.language || "en-US",
      },
      systemPrompt,
    },
  });
}
