import { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { NotificationService } from "./notification.service";

export class ReminderService {
  static async processUpcomingAppointmentReminders() {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const dueAppointments = await prisma.appointment.findMany({
      where: {
        startTime: { gte: now, lte: in24Hours },
        reminderSentAt: null,
        status: {
          in: [
            AppointmentStatus.SCHEDULED,
            AppointmentStatus.CONFIRMED,
            AppointmentStatus.RESCHEDULED,
          ],
        },
      },
      include: { customer: true, service: true },
    });

    let sentCount = 0;
    for (const appt of dueAppointments) {
      if (appt.customer.email) {
        const res = await NotificationService.sendEmail({
          to: appt.customer.email,
          subject: `Appointment Reminder: ${appt.title}`,
          type: "REMINDER",
          html: `<p>Hi ${appt.customer.name},</p>
<p>This is a friendly reminder for your <strong>${appt.title}</strong> appointment on <strong>${appt.startTime.toLocaleString()}</strong>.</p>`,
        });
        if (res.sent) {
          await prisma.appointment.update({
            where: { id: appt.id },
            data: { reminderSentAt: new Date() },
          });
          sentCount++;
        }
      }
    }

    return { checked: dueAppointments.length, sent: sentCount };
  }
}
