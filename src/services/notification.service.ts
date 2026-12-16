import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

export class NotificationService {
  static isEmailConfigured(): boolean {
    return Boolean(process.env.EMAIL_API_KEY || process.env.SMTP_HOST);
  }

  static isWhatsAppConfigured(): boolean {
    return Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    );
  }

  static async sendEmail(params: {
    to: string;
    subject: string;
    html: string;
    type?: string;
  }): Promise<{ sent: boolean; error?: string }> {
    const record = await prisma.notification.create({
      data: {
        type: params.type || "EMAIL_NOTIFICATION",
        channel: "EMAIL",
        recipient: params.to,
        subject: params.subject,
        content: params.html,
        status: "PENDING",
      },
    });

    if (!this.isEmailConfigured()) {
      await prisma.notification.update({
        where: { id: record.id },
        data: {
          status: "FAILED",
          error: "Email provider not configured",
        },
      });
      return { sent: false, error: "Email provider not configured" };
    }

    try {
      if (process.env.EMAIL_API_KEY && !process.env.SMTP_HOST) {
        // Resend API
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.EMAIL_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || "receptionist@example.com",
            to: [params.to],
            subject: params.subject,
            html: params.html,
          }),
        });
        if (!res.ok) {
          throw new Error(`Resend API error: ${res.status}`);
        }
      } else {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });
        await transporter.sendMail({
          from: process.env.EMAIL_FROM || "receptionist@example.com",
          to: params.to,
          subject: params.subject,
          html: params.html,
        });
      }

      await prisma.notification.update({
        where: { id: record.id },
        data: { status: "SENT", sentAt: new Date() },
      });
      return { sent: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Email send failed";
      await prisma.notification.update({
        where: { id: record.id },
        data: { status: "FAILED", error: msg },
      });
      return { sent: false, error: msg };
    }
  }

  static async sendWhatsAppMessage(params: {
    to: string;
    body: string;
    type?: string;
  }): Promise<{ sent: boolean; error?: string }> {
    const record = await prisma.notification.create({
      data: {
        type: params.type || "WHATSAPP_NOTIFICATION",
        channel: "WHATSAPP",
        recipient: params.to,
        content: params.body,
        status: "PENDING",
      },
    });

    if (!this.isWhatsAppConfigured()) {
      await prisma.notification.update({
        where: { id: record.id },
        data: { status: "FAILED", error: "WhatsApp Cloud API not configured" },
      });
      return { sent: false, error: "WhatsApp Cloud API not configured" };
    }

    try {
      const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${phoneId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: params.to.replace(/[^\d]/g, ""),
            type: "text",
            text: { body: params.body },
          }),
        }
      );
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`WhatsApp API ${res.status}: ${txt}`);
      }

      await prisma.notification.update({
        where: { id: record.id },
        data: { status: "SENT", sentAt: new Date() },
      });
      return { sent: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "WhatsApp send failed";
      await prisma.notification.update({
        where: { id: record.id },
        data: { status: "FAILED", error: msg },
      });
      return { sent: false, error: msg };
    }
  }

  static async sendBookingConfirmation(appointmentId: string) {
    const appt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { customer: true, service: true, staff: true },
    });
    if (!appt) throw new Error("Appointment not found");

    const company = await prisma.companyProfile.findFirst();
    const companyName = company?.name || "Our Company";

    const results: { email?: boolean; whatsapp?: boolean; errors: string[] } = {
      errors: [],
    };

    const formattedTime = appt.startTime.toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    if (appt.customer.email) {
      const emailRes = await this.sendEmail({
        to: appt.customer.email,
        subject: `Appointment Confirmed — ${companyName}`,
        type: "BOOKING_CONFIRMATION",
        html: `<p>Hi ${appt.customer.name},</p>
<p>Your appointment for <strong>${appt.title}</strong> with <strong>${companyName}</strong> is confirmed for <strong>${formattedTime}</strong>.</p>
${appt.staff ? `<p>Staff: ${appt.staff.name}</p>` : ""}
<p>Thank you!</p>`,
      });
      results.email = emailRes.sent;
      if (emailRes.error) results.errors.push(emailRes.error);
    }

    if (appt.customer.phone && this.isWhatsAppConfigured()) {
      const waRes = await this.sendWhatsAppMessage({
        to: appt.customer.phone,
        type: "BOOKING_CONFIRMATION",
        body: `Hi ${appt.customer.name}, your ${appt.title} appointment with ${companyName} is confirmed for ${formattedTime}.`,
      });
      results.whatsapp = waRes.sent;
      if (waRes.error) results.errors.push(waRes.error);
    }

    if (results.email || results.whatsapp) {
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { confirmationSentAt: new Date() },
      });
    }

    return results;
  }
}
