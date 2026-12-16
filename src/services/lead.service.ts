import { LeadStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CustomerService } from "./customer.service";

export class LeadService {
  static async createLead(data: {
    customerId?: string;
    customerName?: string;
    phone?: string | null;
    email?: string | null;
    title: string;
    interestedService?: string | null;
    estimatedValue?: number | null;
    source?: string;
    notes?: string | null;
    assignedStaffId?: string | null;
  }) {
    let customerId = data.customerId;
    if (!customerId) {
      const customer = await CustomerService.upsertCustomer({
        name: data.customerName || "New Lead",
        phone: data.phone,
        email: data.email,
        interestedServices: data.interestedService
          ? [data.interestedService]
          : [],
        source: data.source || "AI_RECEPTIONIST",
      });
      customerId = customer.id;
    }

    return prisma.lead.create({
      data: {
        customerId,
        title: data.title,
        status: LeadStatus.NEW,
        source: data.source || "AI_RECEPTIONIST",
        interestedService: data.interestedService ?? null,
        estimatedValue: data.estimatedValue ?? null,
        assignedStaffId: data.assignedStaffId ?? null,
        notes: data.notes ?? null,
      },
      include: {
        customer: true,
        assignedStaff: true,
      },
    });
  }

  static async updateLead(
    id: string,
    data: {
      status?: LeadStatus;
      interestedService?: string | null;
      estimatedValue?: number | null;
      assignedStaffId?: string | null;
      followUpAt?: Date | null;
      notes?: string | null;
    }
  ) {
    return prisma.lead.update({
      where: { id },
      data,
      include: {
        customer: true,
        assignedStaff: true,
      },
    });
  }
}
