import { prisma } from "@/lib/db";

export class CompanyService {
  static async getFullCompanyContext() {
    const [profile, services, hours, holidays, policies, faqs, staff] =
      await Promise.all([
        prisma.companyProfile.findFirst(),
        prisma.businessService.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
        }),
        prisma.businessHours.findMany({ orderBy: { dayOfWeek: "asc" } }),
        prisma.businessHoliday.findMany({ orderBy: { date: "asc" } }),
        prisma.businessPolicy.findMany({
          where: { isActive: true },
          orderBy: { category: "asc" },
        }),
        prisma.fAQ.findMany({
          where: { isActive: true },
          orderBy: { category: "asc" },
        }),
        prisma.staffMember.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
        }),
      ]);

    return {
      profile,
      services,
      hours,
      holidays,
      policies,
      faqs,
      staff,
    };
  }

  static async updateCompanyProfile(data: {
    name?: string;
    logoUrl?: string | null;
    industry?: string | null;
    description?: string | null;
    website?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
    timezone?: string;
    allowedDomains?: string[];
  }) {
    const existing = await prisma.companyProfile.findFirst();
    if (!existing) {
      return prisma.companyProfile.create({
        data: {
          name: data.name || "My Company",
          ...data,
        },
      });
    }
    return prisma.companyProfile.update({
      where: { id: existing.id },
      data,
    });
  }

  static async isBusinessOpenNow(targetDate = new Date()): Promise<{
    isOpen: boolean;
    reason: string;
    todayHours?: { openTime: string; closeTime: string; isClosed: boolean };
  }> {
    const dayOfWeek = targetDate.getDay();
    const dateOnly = targetDate.toISOString().slice(0, 10);

    const holidays = await prisma.businessHoliday.findMany();
    for (const h of holidays) {
      const hDate = h.date.toISOString().slice(0, 10);
      if (hDate === dateOnly) {
        return { isOpen: false, reason: `Closed for holiday: ${h.name}` };
      }
    }

    const hours = await prisma.businessHours.findUnique({
      where: { dayOfWeek },
    });

    if (!hours || hours.isClosed) {
      return {
        isOpen: false,
        reason: "Closed today per regular business hours",
        todayHours: hours ?? undefined,
      };
    }

    const hhmm = targetDate.toTimeString().slice(0, 5);
    const isOpen = hhmm >= hours.openTime && hhmm <= hours.closeTime;
    return {
      isOpen,
      reason: isOpen
        ? `Open (${hours.openTime} - ${hours.closeTime})`
        : `Outside business hours (${hours.openTime} - ${hours.closeTime})`,
      todayHours: {
        openTime: hours.openTime,
        closeTime: hours.closeTime,
        isClosed: hours.isClosed,
      },
    };
  }
}
