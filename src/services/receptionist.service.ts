import OpenAI from "openai";
import { prisma } from "@/lib/db";
import { CompanyService } from "./company.service";
import { KnowledgeProcessingService } from "./knowledge.service";
import { AI_TOOL_DEFINITIONS, ToolExecutionService } from "./tool-execution.service";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export class ReceptionistService {
  static async buildSystemPrompt(userQuery?: string): Promise<string> {
    const [companyCtx, receptionist, voiceConfig] = await Promise.all([
      CompanyService.getFullCompanyContext(),
      prisma.receptionistProfile.findFirst(),
      prisma.voiceConfiguration.findFirst(),
    ]);

    const { profile, services, hours, holidays, policies, faqs, staff } =
      companyCtx;

    const ragResults = userQuery
      ? await KnowledgeProcessingService.searchKnowledge(userQuery, 4)
      : [];

    const hoursSummary = hours
      .map((h) =>
        h.isClosed
          ? `${DAY_NAMES[h.dayOfWeek]}: Closed`
          : `${DAY_NAMES[h.dayOfWeek]}: ${h.openTime} - ${h.closeTime}`
      )
      .join("\n");

    const servicesSummary = services
      .map(
        (s) =>
          `- [ID: ${s.id}] ${s.name}: ${s.price ? `$${s.price} (${s.priceType})` : "Quote"} | ${s.durationMinutes} mins${s.description ? ` — ${s.description}` : ""}`
      )
      .join("\n");

    const policiesSummary = policies
      .map((p) => `- ${p.title} (${p.category}): ${p.content}`)
      .join("\n");

    const faqsSummary = faqs
      .map((f) => `Q: ${f.question}\nA: ${f.answer}`)
      .join("\n\n");

    const staffSummary = staff
      .map(
        (st) =>
          `- [ID: ${st.id}] ${st.name} (${st.roleTitle}) | Bookable: ${st.isAvailableForBooking} | Handoff: ${st.isAvailableForHandoff}`
      )
      .join("\n");

    const ragSection =
      ragResults.length > 0
        ? `\nRELEVANT KNOWLEDGE BASE EXCERPTS:\n${ragResults
            .map((r) => `[Source: ${r.title}] ${r.content}`)
            .join("\n---\n")}`
        : "";

    return `You are ${receptionist?.name || "Ava"}, the dedicated AI Receptionist for ${profile?.name || "the company"}.

IDENTITY & DISCLOSURE:
${receptionist?.aiDisclosureEnabled ? `Always disclose that you are an AI assistant when asked or when appropriate: "${receptionist.aiDisclosureText}"` : ""}
Personality: ${receptionist?.personality || "Professional, warm, and helpful"}
Tone: ${receptionist?.tone || "PROFESSIONAL_FRIENDLY"}
Language: ${voiceConfig?.language || receptionist?.language || "en-US"}

STRICT GROUNDING & SAFETY RULES:
1. NEVER invent company facts, prices, hours, policies, or staff availability.
2. NEVER confirm an appointment, cancellation, or callback unless the backend tool returns success.
3. Always use the provided backend tools to check availability, create/update customers, create leads, book/reschedule/cancel appointments, or initiate human handoff.
4. If you cannot answer a question from verified company data or the knowledge base, offer to transfer to human staff or create a callback request.

COMPANY INFORMATION:
Name: ${profile?.name || "Not set"}
Industry: ${profile?.industry || "Not set"}
Description: ${profile?.description || "Not set"}
Phone: ${profile?.phone || "Not set"}
Email: ${profile?.email || "Not set"}
Website: ${profile?.website || "Not set"}
Address: ${[profile?.address, profile?.city, profile?.state, profile?.postalCode, profile?.country].filter(Boolean).join(", ") || "Not set"}
Timezone: ${profile?.timezone || "America/New_York"}

BUSINESS HOURS:
${hoursSummary || "Not configured"}

UPCOMING HOLIDAYS:
${holidays.map((h) => `- ${h.name}: ${h.date.toISOString().slice(0, 10)}`).join("\n") || "None"}

SERVICES & PRICING:
${servicesSummary || "No active services configured"}

STAFF:
${staffSummary || "No staff configured"}

COMPANY POLICIES:
${policiesSummary || "None"}

FAQs:
${faqsSummary || "None"}
${ragSection}

CUSTOM INSTRUCTIONS:
${receptionist?.customInstructions || "Assist callers politely and efficiently."}`;
  }

  static async processMessage(params: {
    message: string;
    history?: Array<{ role: "user" | "assistant"; content: string }>;
    conversationId?: string;
    callId?: string;
    source?: string;
  }): Promise<{
    reply: string;
    toolsExecuted: Array<{ name: string; success: boolean }>;
  }> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return {
        reply:
          "OpenAI API is not configured yet. Please add OPENAI_API_KEY in your environment settings to enable AI Receptionist responses.",
        toolsExecuted: [],
      };
    }

    const voiceConfig = await prisma.voiceConfiguration.findFirst();
    const systemPrompt = await this.buildSystemPrompt(params.message);
    const client = new OpenAI({ apiKey });

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...(params.history || []).map((h) => ({
        role: h.role,
        content: h.content,
      })),
      { role: "user", content: params.message },
    ];

    const toolsExecuted: Array<{ name: string; success: boolean }> = [];

    // Up to 5 tool-calling turns
    for (let step = 0; step < 5; step++) {
      const completion = await client.chat.completions.create({
        model: voiceConfig?.aiModel || "gpt-4o-mini",
        messages,
        tools: AI_TOOL_DEFINITIONS,
        tool_choice: "auto",
        temperature: 0.3,
      });

      const choice = completion.choices[0];
      const msg = choice.message;

      if (!msg.tool_calls || msg.tool_calls.length === 0) {
        return {
          reply: msg.content || "How else may I assist you?",
          toolsExecuted,
        };
      }

      messages.push(msg);

      for (const tc of msg.tool_calls) {
        let parsedArgs: unknown = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments || "{}");
        } catch {
          parsedArgs = {};
        }

        const res = await ToolExecutionService.executeTool(
          tc.function.name,
          parsedArgs,
          {
            conversationId: params.conversationId,
            callId: params.callId,
            source: params.source,
          }
        );

        toolsExecuted.push({ name: tc.function.name, success: res.success });

        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(res),
        });
      }
    }

    return {
      reply:
        "I have processed your request. Is there anything else I can help you with?",
      toolsExecuted,
    };
  }
}
