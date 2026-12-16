import { z } from "zod";
import { LeadStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CompanyService } from "./company.service";
import { CustomerService } from "./customer.service";
import { LeadService } from "./lead.service";
import { AppointmentService } from "./appointment.service";
import { HandoffService } from "./handoff.service";
import { NotificationService } from "./notification.service";
import { KnowledgeProcessingService } from "./knowledge.service";
import { recordAuditLog } from "@/lib/security/audit";

export const AI_TOOL_DEFINITIONS = [
  {
    type: "function" as const,
    function: {
      name: "get_company_information",
      description: "Get general company details, description, contact email, phone, and website.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_business_hours",
      description: "Get weekly business hours, upcoming holidays, and whether the company is currently open.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_service_information",
      description: "Get information about services or products offered by the company, optionally filtered by name or category.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Optional service name or keyword" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_service_pricing",
      description: "Get approved pricing and duration for a specific service or all services.",
      parameters: {
        type: "object",
        properties: {
          serviceName: { type: "string", description: "Optional service name" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "search_customer",
      description: "Search for an existing customer by name, phone number, or email address.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Name, phone, or email" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "create_customer",
      description: "Create or update a customer record in the CRM.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string" },
          phone: { type: "string" },
          email: { type: "string" },
          address: { type: "string" },
          requirements: { type: "string" },
          interestedServices: { type: "array", items: { type: "string" } },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_customer",
      description: "Update an existing customer's details by customerId.",
      parameters: {
        type: "object",
        properties: {
          customerId: { type: "string" },
          name: { type: "string" },
          phone: { type: "string" },
          email: { type: "string" },
          address: { type: "string" },
          requirements: { type: "string" },
          notes: { type: "string" },
        },
        required: ["customerId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "create_lead",
      description: "Create a new CRM lead for a prospective customer.",
      parameters: {
        type: "object",
        properties: {
          customerName: { type: "string" },
          phone: { type: "string" },
          email: { type: "string" },
          title: { type: "string" },
          interestedService: { type: "string" },
          notes: { type: "string" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "update_lead",
      description: "Update a lead's status or notes.",
      parameters: {
        type: "object",
        properties: {
          leadId: { type: "string" },
          status: {
            type: "string",
            enum: ["NEW", "CONTACTED", "QUALIFIED", "FOLLOW_UP", "CONVERTED", "LOST"],
          },
          notes: { type: "string" },
        },
        required: ["leadId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "check_appointment_availability",
      description: "Check available appointment time slots for a given date (YYYY-MM-DD).",
      parameters: {
        type: "object",
        properties: {
          date: { type: "string", description: "Date in YYYY-MM-DD format" },
          serviceId: { type: "string" },
          staffId: { type: "string" },
        },
        required: ["date"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "create_appointment",
      description: "Book a confirmed appointment after checking availability.",
      parameters: {
        type: "object",
        properties: {
          customerName: { type: "string" },
          customerPhone: { type: "string" },
          customerEmail: { type: "string" },
          serviceId: { type: "string" },
          staffId: { type: "string" },
          title: { type: "string" },
          startTime: { type: "string", description: "ISO 8601 datetime" },
          notes: { type: "string" },
        },
        required: ["customerName", "startTime"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "reschedule_appointment",
      description: "Reschedule an existing appointment to a new start time.",
      parameters: {
        type: "object",
        properties: {
          appointmentId: { type: "string" },
          newStartTime: { type: "string", description: "ISO 8601 datetime" },
        },
        required: ["appointmentId", "newStartTime"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "cancel_appointment",
      description: "Cancel an existing appointment by ID.",
      parameters: {
        type: "object",
        properties: {
          appointmentId: { type: "string" },
          reason: { type: "string" },
        },
        required: ["appointmentId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "create_callback_request",
      description: "Create a callback request when staff are unavailable or the caller prefers a callback.",
      parameters: {
        type: "object",
        properties: {
          callerName: { type: "string" },
          callerPhone: { type: "string" },
          reason: { type: "string" },
          urgency: { type: "string", enum: ["LOW", "NORMAL", "HIGH", "URGENT"] },
          preferredTime: { type: "string" },
        },
        required: ["callerName", "callerPhone", "reason"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "request_human_handoff",
      description: "Escalate and transfer the conversation or call to human staff.",
      parameters: {
        type: "object",
        properties: {
          customerName: { type: "string" },
          customerPhone: { type: "string" },
          reason: { type: "string" },
          urgency: { type: "string", enum: ["NORMAL", "HIGH", "URGENT"] },
        },
        required: ["reason"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_company_location",
      description: "Get the company's physical address, city, state, country, and timezone.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "send_booking_confirmation",
      description: "Send booking confirmation email/WhatsApp for a booked appointment.",
      parameters: {
        type: "object",
        properties: {
          appointmentId: { type: "string" },
        },
        required: ["appointmentId"],
      },
    },
  },
];

const ToolSchemas = {
  get_company_information: z.object({}),
  get_business_hours: z.object({}),
  get_service_information: z.object({ query: z.string().optional() }),
  get_service_pricing: z.object({ serviceName: z.string().optional() }),
  search_customer: z.object({ query: z.string().min(1) }),
  create_customer: z.object({
    name: z.string().min(1),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    address: z.string().optional(),
    requirements: z.string().optional(),
    interestedServices: z.array(z.string()).optional(),
  }),
  update_customer: z.object({
    customerId: z.string().min(1),
    name: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    address: z.string().optional(),
    requirements: z.string().optional(),
    notes: z.string().optional(),
  }),
  create_lead: z.object({
    customerName: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    title: z.string().min(1),
    interestedService: z.string().optional(),
    notes: z.string().optional(),
  }),
  update_lead: z.object({
    leadId: z.string().min(1),
    status: z.nativeEnum(LeadStatus).optional(),
    notes: z.string().optional(),
  }),
  check_appointment_availability: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    serviceId: z.string().optional(),
    staffId: z.string().optional(),
  }),
  create_appointment: z.object({
    customerName: z.string().min(1),
    customerPhone: z.string().optional(),
    customerEmail: z.string().optional(),
    serviceId: z.string().optional(),
    staffId: z.string().optional(),
    title: z.string().optional(),
    startTime: z.string().min(1),
    notes: z.string().optional(),
  }),
  reschedule_appointment: z.object({
    appointmentId: z.string().min(1),
    newStartTime: z.string().min(1),
  }),
  cancel_appointment: z.object({
    appointmentId: z.string().min(1),
    reason: z.string().optional(),
  }),
  create_callback_request: z.object({
    callerName: z.string().min(1),
    callerPhone: z.string().min(1),
    reason: z.string().min(1),
    urgency: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
    preferredTime: z.string().optional(),
  }),
  request_human_handoff: z.object({
    customerName: z.string().optional(),
    customerPhone: z.string().optional(),
    reason: z.string().min(1),
    urgency: z.enum(["NORMAL", "HIGH", "URGENT"]).optional(),
  }),
  get_company_location: z.object({}),
  send_booking_confirmation: z.object({
    appointmentId: z.string().min(1),
  }),
};

export type ToolName = keyof typeof ToolSchemas;

export class ToolExecutionService {
  static async executeTool(
    toolName: string,
    rawArgs: unknown,
    context?: { conversationId?: string; callId?: string; source?: string }
  ): Promise<{ success: boolean; data?: unknown; error?: string }> {
    const schema = ToolSchemas[toolName as ToolName];
    if (!schema) {
      return { success: false, error: `Unknown tool: ${toolName}` };
    }

    try {
      const args = schema.parse(rawArgs ?? {});
      let result: unknown;

      switch (toolName as ToolName) {
        case "get_company_information": {
          const profile = await prisma.companyProfile.findFirst();
          const knowledge = await KnowledgeProcessingService.searchKnowledge(
            profile?.name || "company overview",
            3
          );
          result = { profile, knowledgeSnippets: knowledge };
          break;
        }
        case "get_business_hours": {
          const [hours, holidays, openStatus] = await Promise.all([
            prisma.businessHours.findMany({ orderBy: { dayOfWeek: "asc" } }),
            prisma.businessHoliday.findMany({ orderBy: { date: "asc" } }),
            CompanyService.isBusinessOpenNow(),
          ]);
          result = { openStatus, weeklyHours: hours, holidays };
          break;
        }
        case "get_service_information": {
          const { query } = args as z.infer<typeof ToolSchemas.get_service_information>;
          const services = await prisma.businessService.findMany({
            where: {
              isActive: true,
              ...(query
                ? {
                    OR: [
                      { name: { contains: query, mode: "insensitive" } },
                      { description: { contains: query, mode: "insensitive" } },
                      { category: { contains: query, mode: "insensitive" } },
                    ],
                  }
                : {}),
            },
          });
          result = services;
          break;
        }
        case "get_service_pricing": {
          const { serviceName } = args as z.infer<typeof ToolSchemas.get_service_pricing>;
          const services = await prisma.businessService.findMany({
            where: {
              isActive: true,
              ...(serviceName
                ? { name: { contains: serviceName, mode: "insensitive" } }
                : {}),
            },
            select: {
              id: true,
              name: true,
              price: true,
              currency: true,
              priceType: true,
              durationMinutes: true,
            },
          });
          result = services;
          break;
        }
        case "search_customer": {
          const { query } = args as z.infer<typeof ToolSchemas.search_customer>;
          result = await CustomerService.searchCustomers(query);
          break;
        }
        case "create_customer": {
          const parsed = args as z.infer<typeof ToolSchemas.create_customer>;
          result = await CustomerService.upsertCustomer({
            ...parsed,
            email: parsed.email || null,
            source: context?.source || "AI_RECEPTIONIST",
          });
          break;
        }
        case "update_customer": {
          const parsed = args as z.infer<typeof ToolSchemas.update_customer>;
          const { customerId, ...rest } = parsed;
          result = await prisma.customer.update({
            where: { id: customerId },
            data: {
              ...rest,
              email: rest.email || undefined,
            },
          });
          break;
        }
        case "create_lead": {
          const parsed = args as z.infer<typeof ToolSchemas.create_lead>;
          result = await LeadService.createLead({
            ...parsed,
            source: context?.source || "AI_RECEPTIONIST",
          });
          break;
        }
        case "update_lead": {
          const parsed = args as z.infer<typeof ToolSchemas.update_lead>;
          result = await LeadService.updateLead(parsed.leadId, {
            status: parsed.status,
            notes: parsed.notes,
          });
          break;
        }
        case "check_appointment_availability": {
          const parsed = args as z.infer<typeof ToolSchemas.check_appointment_availability>;
          result = await AppointmentService.checkAvailability(parsed);
          break;
        }
        case "create_appointment": {
          const parsed = args as z.infer<typeof ToolSchemas.create_appointment>;
          result = await AppointmentService.createAppointment({
            ...parsed,
            startTime: new Date(parsed.startTime),
          });
          break;
        }
        case "reschedule_appointment": {
          const parsed = args as z.infer<typeof ToolSchemas.reschedule_appointment>;
          result = await AppointmentService.rescheduleAppointment(
            parsed.appointmentId,
            new Date(parsed.newStartTime)
          );
          break;
        }
        case "cancel_appointment": {
          const parsed = args as z.infer<typeof ToolSchemas.cancel_appointment>;
          result = await AppointmentService.cancelAppointment(
            parsed.appointmentId,
            parsed.reason
          );
          break;
        }
        case "create_callback_request": {
          const parsed = args as z.infer<typeof ToolSchemas.create_callback_request>;
          result = await HandoffService.createCallbackRequest(parsed);
          break;
        }
        case "request_human_handoff": {
          const parsed = args as z.infer<typeof ToolSchemas.request_human_handoff>;
          result = await HandoffService.requestHumanHandoff({
            ...parsed,
            conversationId: context?.conversationId,
            callId: context?.callId,
          });
          break;
        }
        case "get_company_location": {
          const profile = await prisma.companyProfile.findFirst({
            select: {
              name: true,
              address: true,
              city: true,
              state: true,
              postalCode: true,
              country: true,
              timezone: true,
            },
          });
          result = profile;
          break;
        }
        case "send_booking_confirmation": {
          const { appointmentId } = args as z.infer<typeof ToolSchemas.send_booking_confirmation>;
          result = await NotificationService.sendBookingConfirmation(appointmentId);
          break;
        }
      }

      await recordAuditLog({
        action: `AI_TOOL_${toolName.toUpperCase()}`,
        resource: "AI_TOOL",
        details: { args, success: true, context },
      });

      return { success: true, data: result };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Tool execution failed";
      await recordAuditLog({
        action: `AI_TOOL_${toolName.toUpperCase()}_ERROR`,
        resource: "AI_TOOL",
        details: { error: message, context },
      });
      return { success: false, error: message };
    }
  }
}
