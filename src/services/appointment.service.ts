import { AppointmentStatus, CalendarSyncStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { GoogleCalendarAdapter } from "@/adapters/calendar/google-calendar.adapter";
import { CustomerService } from "./customer.service";

export class AppointmentService {
  static async checkAvailability(params: {
    date: string; // YYYY-MM-DD
    serviceId?: string | null;
    staffId?: string | null;
    durationMinutes?: number;
  }) {
    const dateObj = new Date(`${params.date}T00:00:00`);
    if (Number.isNaN(dateObj.getTime())) {
      throw new Error("Invalid date format. Expected YYYY-MM-DD");
    }

    // Check holidays
    const holidays = await prisma.businessHoliday.findMany();
    const isHoliday = holidays.find(
      (h) => h.date.toISOString().slice(0, 10) === params.date
    );
    if (isHoliday) {
      return {
        date: params.date,
        available: false,
        reason: `Closed for holiday: ${isHoliday.name}`,
        slots: [] as Array<{ startTime: string; endTime: string }>,
      };
    }

    const dayOfWeek = dateObj.getDay();
    const hours = await prisma.businessHours.findUnique({
      where: { dayOfWeek },
    });
    if (!hours || hours.isClosed) {
      return {
        date: params.date,
        available: false,
        reason: "Closed on this day",
        slots: [] as Array<{ startTime: string; endTime: string }>,
      };
    }

    let duration = params.durationMinutes || 30;
    if (params.serviceId) {
      const service = await prisma.businessService.findUnique({
        where: { id: params.serviceId },
      });
      if (service) duration = service.durationMinutes;
    }

    const [openH, openM] = hours.openTime.split(":").map(Number);
    const [closeH, closeM] = hours.closeTime.split(":").map(Number);

    const dayStart = new Date(`${params.date}T00:00:00.000Z`);
    const dayEnd = new Date(`${params.date}T23:59:59.999Z`);

    const existingAppointments = await prisma.appointment.findMany({
      where: {
        startTime: { gte: dayStart, lte: dayEnd },
        status: {
          in: [
            AppointmentStatus.SCHEDULED,
            AppointmentStatus.CONFIRMED,
            AppointmentStatus.RESCHEDULED,
          ],
        },
        ...(params.staffId ? { staffId: params.staffId } : {}),
      },
    });

    const gcalBusy = await GoogleCalendarAdapter.listBusySlots(dayStart, dayEnd);

    const slots: Array<{ startTime: string; endTime: string }> = [];
    let cursorMinutes = openH * 60 + openM;
    const endMinutes = closeH * 60 + closeM;

    while (cursorMinutes + duration <= endMinutes) {
      const sh = Math.floor(cursorMinutes / 60)
        .toString()
        .padStart(2, "0");
      const sm = (cursorMinutes % 60).toString().padStart(2, "0");
      const eh = Math.floor((cursorMinutes + duration) / 60)
        .toString()
        .padStart(2, "0");
      const em = ((cursorMinutes + duration) % 60).toString().padStart(2, "0");

      const slotStart = new Date(`${params.date}T${sh}:${sm}:00.000Z`);
      const slotEnd = new Date(`${params.date}T${eh}:${em}:00.000Z`);

      const overlapsDb = existingAppointments.some(
        (a) => a.startTime < slotEnd && a.endTime > slotStart
      );

      const overlapsGcal = gcalBusy.busy.some((b) => {
        const bStart = new Date(b.start);
        const bEnd = new Date(b.end);
        return bStart < slotEnd && bEnd > slotStart;
      });

      if (!overlapsDb && !overlapsGcal) {
        slots.push({
          startTime: slotStart.toISOString(),
          endTime: slotEnd.toISOString(),
        });
      }

      cursorMinutes += 30;
    }

    return {
      date: params.date,
      available: slots.length > 0,
      durationMinutes: duration,
      slots,
    };
  }

  static async createAppointment(data: {
    customerId?: string;
    customerName?: string;
    customerPhone?: string | null;
    customerEmail?: string | null;
    serviceId?: string | null;
    staffId?: string | null;
    title?: string;
    startTime: Date;
    endTime?: Date;
    notes?: string | null;
  }) {
    let customerId = data.customerId;
    let customerEmail = data.customerEmail;

    if (!customerId) {
      const customer = await CustomerService.upsertCustomer({
        name: data.customerName || "Appointment Customer",
        phone: data.customerPhone,
        email: data.customerEmail,
        source: "APPOINTMENT",
      });
      customerId = customer.id;
      customerEmail = customer.email;
    }

    let durationMinutes = 30;
    let serviceName = "Appointment";
    if (data.serviceId) {
      const svc = await prisma.businessService.findUnique({
        where: { id: data.serviceId },
      });
      if (svc) {
        durationMinutes = svc.durationMinutes;
        serviceName = svc.name;
      }
    }

    const startTime = new Date(data.startTime);
    const endTime = data.endTime
      ? new Date(data.endTime)
      : new Date(startTime.getTime() + durationMinutes * 60_000);

    if (endTime <= startTime) {
      throw new Error("End time must be after start time");
    }

    // Serializable transaction to prevent double booking
    const appointment = await prisma.$transaction(
      async (tx) => {
        const conflicting = await tx.appointment.findFirst({
          where: {
            status: {
              in: [
                AppointmentStatus.SCHEDULED,
                AppointmentStatus.CONFIRMED,
                AppointmentStatus.RESCHEDULED,
              ],
            },
            ...(data.staffId ? { staffId: data.staffId } : {}),
            AND: [
              { startTime: { lt: endTime } },
              { endTime: { gt: startTime } },
            ],
          },
        });

        if (conflicting) {
          throw new Error(
            "Requested time slot conflicts with an existing appointment"
          );
        }

        return tx.appointment.create({
          data: {
            customerId: customerId!,
            serviceId: data.serviceId ?? null,
            staffId: data.staffId ?? null,
            title: data.title || serviceName,
            startTime,
            endTime,
            status: AppointmentStatus.CONFIRMED,
            notes: data.notes ?? null,
            calendarSyncStatus: CalendarSyncStatus.PENDING,
          },
          include: {
            customer: true,
            service: true,
            staff: true,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    // Sync to Google Calendar if connected
    const calConn = await prisma.calendarConnection.findUnique({
      where: { provider: "GOOGLE_CALENDAR" },
    });

    if (calConn && calConn.status === "CONNECTED") {
      const gcalRes = await GoogleCalendarAdapter.createEvent({
        summary: `${appointment.title} — ${appointment.customer.name}`,
        description: appointment.notes || undefined,
        startTime,
        endTime,
        attendeeEmail: customerEmail,
      });

      return prisma.appointment.update({
        where: { id: appointment.id },
        data: {
          googleEventId: gcalRes.eventId ?? null,
          calendarSyncStatus: gcalRes.synced
            ? CalendarSyncStatus.SYNCED
            : CalendarSyncStatus.FAILED,
        },
        include: { customer: true, service: true, staff: true },
      });
    }

    return prisma.appointment.update({
      where: { id: appointment.id },
      data: {
        calendarSyncStatus: CalendarSyncStatus.NOT_CONNECTED,
      },
      include: { customer: true, service: true, staff: true },
    });
  }

  static async rescheduleAppointment(
    appointmentId: string,
    newStartTime: Date,
    newEndTime?: Date
  ) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
    if (!existing) throw new Error("Appointment not found");

    const durationMs =
      existing.endTime.getTime() - existing.startTime.getTime();
    const startTime = new Date(newStartTime);
    const endTime = newEndTime
      ? new Date(newEndTime)
      : new Date(startTime.getTime() + durationMs);

    const updated = await prisma.$transaction(
      async (tx) => {
        const conflict = await tx.appointment.findFirst({
          where: {
            id: { not: appointmentId },
            status: {
              in: [
                AppointmentStatus.SCHEDULED,
                AppointmentStatus.CONFIRMED,
                AppointmentStatus.RESCHEDULED,
              ],
            },
            ...(existing.staffId ? { staffId: existing.staffId } : {}),
            AND: [
              { startTime: { lt: endTime } },
              { endTime: { gt: startTime } },
            ],
          },
        });
        if (conflict) {
          throw new Error("New time slot conflicts with an existing appointment");
        }
        return tx.appointment.update({
          where: { id: appointmentId },
          data: {
            startTime,
            endTime,
            status: AppointmentStatus.RESCHEDULED,
          },
          include: { customer: true, service: true, staff: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if (updated.googleEventId) {
      await GoogleCalendarAdapter.updateEvent(updated.googleEventId, {
        startTime,
        endTime,
      });
    }

    return updated;
  }

  static async cancelAppointment(appointmentId: string, reason?: string) {
    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
    if (!existing) throw new Error("Appointment not found");

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: AppointmentStatus.CANCELLED,
        notes: reason
          ? `${existing.notes ? existing.notes + "\n" : ""}Cancelled: ${reason}`
          : existing.notes,
      },
      include: { customer: true, service: true, staff: true },
    });

    if (updated.googleEventId) {
      await GoogleCalendarAdapter.cancelEvent(updated.googleEventId);
    }

    return updated;
  }
}
