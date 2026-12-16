import { prisma } from "@/lib/db";
import { normalizeEmail, normalizePhone } from "@/lib/utils";

export class CustomerService {
  static async findMatchingCustomer(params: {
    phone?: string | null;
    email?: string | null;
  }) {
    const normalizedPhone = normalizePhone(params.phone);
    const normalizedEmail = normalizeEmail(params.email);

    if (!normalizedPhone && !normalizedEmail) return null;

    const conditions = [];
    if (normalizedPhone) conditions.push({ normalizedPhone });
    if (normalizedEmail) conditions.push({ normalizedEmail });

    return prisma.customer.findFirst({
      where: { OR: conditions },
      include: {
        leads: { orderBy: { createdAt: "desc" }, take: 5 },
        appointments: { orderBy: { startTime: "desc" }, take: 5 },
        calls: { orderBy: { startedAt: "desc" }, take: 5 },
      },
    });
  }

  static async upsertCustomer(data: {
    name?: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    requirements?: string | null;
    interestedServices?: string[];
    source?: string;
    notes?: string | null;
  }) {
    const normalizedPhone = normalizePhone(data.phone);
    const normalizedEmail = normalizeEmail(data.email);

    const existing = await this.findMatchingCustomer({
      phone: normalizedPhone,
      email: normalizedEmail,
    });

    if (existing) {
      const mergedServices = Array.from(
        new Set([
          ...(existing.interestedServices || []),
          ...(data.interestedServices || []),
        ])
      );

      return prisma.customer.update({
        where: { id: existing.id },
        data: {
          name: data.name || existing.name,
          phone: data.phone ?? existing.phone,
          normalizedPhone: normalizedPhone ?? existing.normalizedPhone,
          email: data.email ?? existing.email,
          normalizedEmail: normalizedEmail ?? existing.normalizedEmail,
          address: data.address ?? existing.address,
          requirements: data.requirements ?? existing.requirements,
          interestedServices: mergedServices,
          notes: data.notes
            ? existing.notes
              ? `${existing.notes}\n${data.notes}`
              : data.notes
            : existing.notes,
        },
      });
    }

    return prisma.customer.create({
      data: {
        name: data.name || "Unknown Caller",
        phone: data.phone ?? null,
        normalizedPhone,
        email: data.email ?? null,
        normalizedEmail,
        address: data.address ?? null,
        requirements: data.requirements ?? null,
        interestedServices: data.interestedServices || [],
        source: data.source || "AI_RECEPTIONIST",
        notes: data.notes ?? null,
      },
    });
  }

  static async searchCustomers(query: string) {
    const trimmed = query.trim();
    const normPhone = normalizePhone(trimmed);
    const normEmail = normalizeEmail(trimmed);

    return prisma.customer.findMany({
      where: {
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { phone: { contains: trimmed } },
          { email: { contains: trimmed, mode: "insensitive" } },
          ...(normPhone ? [{ normalizedPhone: normPhone }] : []),
          ...(normEmail ? [{ normalizedEmail: normEmail }] : []),
        ],
      },
      take: 10,
      orderBy: { updatedAt: "desc" },
    });
  }
}
