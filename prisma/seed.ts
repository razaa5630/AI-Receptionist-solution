import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1. Default Admin User
  const adminEmail = "admin@company.local";
  const existingAdmin = await prisma.adminUser.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("Admin@123456", 12);
    await prisma.adminUser.create({
      data: {
        email: adminEmail,
        name: "Company Administrator",
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
    });
  }

  // 2. Default Company Profile (single-company)
  const existingCompany = await prisma.companyProfile.findFirst();
  if (!existingCompany) {
    await prisma.companyProfile.create({
      data: {
        name: "Apex Dental & Wellness Clinic",
        industry: "Healthcare & Wellness",
        description:
          "A dedicated modern dental and wellness clinic providing preventive care, consultations, and specialized treatments.",
        website: "https://example.com",
        email: "hello@example.com",
        phone: "+1-555-0100",
        address: "100 Main Street, Suite 200",
        city: "New York",
        state: "NY",
        postalCode: "10001",
        country: "USA",
        timezone: "America/New_York",
        allowedDomains: ["localhost", "127.0.0.1"],
      },
    });
  }

  // 3. Business Hours (Mon-Fri 09:00-17:00, Sat 10:00-14:00, Sun closed)
  const defaultHours = [
    { dayOfWeek: 0, openTime: "09:00", closeTime: "17:00", isClosed: true },
    { dayOfWeek: 1, openTime: "09:00", closeTime: "17:00", isClosed: false },
    { dayOfWeek: 2, openTime: "09:00", closeTime: "17:00", isClosed: false },
    { dayOfWeek: 3, openTime: "09:00", closeTime: "17:00", isClosed: false },
    { dayOfWeek: 4, openTime: "09:00", closeTime: "17:00", isClosed: false },
    { dayOfWeek: 5, openTime: "09:00", closeTime: "17:00", isClosed: false },
    { dayOfWeek: 6, openTime: "10:00", closeTime: "14:00", isClosed: false },
  ];

  for (const h of defaultHours) {
    await prisma.businessHours.upsert({
      where: { dayOfWeek: h.dayOfWeek },
      update: {},
      create: h,
    });
  }

  // 4. Default Receptionist Profile
  const existingReceptionist = await prisma.receptionistProfile.findFirst();
  if (!existingReceptionist) {
    await prisma.receptionistProfile.create({
      data: {
        name: "Ava",
        personality:
          "Professional, warm, empathetic, concise, and accurate. Always verify details before confirming bookings.",
        tone: "PROFESSIONAL_FRIENDLY",
        language: "en-US",
        greeting:
          "Thank you for calling! This is Ava, your AI receptionist. How may I help you today?",
        customInstructions:
          "Always check business hours and availability using backend tools before confirming any appointment. Never invent pricing or policies.",
        aiDisclosureEnabled: true,
        aiDisclosureText: "I am the company's AI receptionist.",
      },
    });
  }

  // 5. Default Voice Configuration
  const existingVoice = await prisma.voiceConfiguration.findFirst();
  if (!existingVoice) {
    await prisma.voiceConfiguration.create({
      data: {
        provider: "VAPI",
        assistantId: process.env.VAPI_ASSISTANT_ID || null,
        voiceId: "21m00Tcm4TlvDq8ikWAM",
        voiceProvider: "11labs",
        voiceGender: "FEMALE",
        accent: "American",
        language: "en-US",
        aiModel: "gpt-4o-mini",
        speakingSpeed: 1.0,
        responseDelaySeconds: 0.4,
        interruptionSensitivity: 0.5,
        maxCallDurationSeconds: 900,
        recordingConsentRequired: true,
      },
    });
  }

  // 6. Voice Provider Connections (honest NOT_CONNECTED unless configured)
  const providers = [
    { provider: "VAPI", isPrimary: true, hasKey: Boolean(process.env.VAPI_API_KEY) },
    { provider: "RETELL", isPrimary: false, hasKey: false },
    { provider: "OPENAI_REALTIME", isPrimary: false, hasKey: false },
  ];
  for (const p of providers) {
    await prisma.voiceProviderConnection.upsert({
      where: { provider: p.provider },
      update: {},
      create: {
        provider: p.provider,
        isPrimary: p.isPrimary,
        status: p.hasKey ? "CONNECTED" : "NOT_CONNECTED",
      },
    });
  }

  // 7. Integrations (honest status based on env)
  const integrations = [
    { type: "OPENAI", name: "OpenAI API", connected: Boolean(process.env.OPENAI_API_KEY) },
    { type: "VAPI", name: "Vapi Voice AI", connected: Boolean(process.env.VAPI_API_KEY) },
    { type: "TWILIO", name: "Twilio Telephony", connected: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) },
    { type: "GOOGLE_CALENDAR", name: "Google Calendar", connected: false },
    { type: "EMAIL", name: "Email Provider", connected: Boolean(process.env.EMAIL_API_KEY) },
    { type: "WHATSAPP", name: "WhatsApp Cloud API", connected: Boolean(process.env.WHATSAPP_ACCESS_TOKEN) },
  ];

  for (const integ of integrations) {
    await prisma.integration.upsert({
      where: { type: integ.type },
      update: {},
      create: {
        type: integ.type,
        name: integ.name,
        status: integ.connected ? "CONNECTED" : "NOT_CONNECTED",
      },
    });
  }

  // 8. Calendar Connection record
  await prisma.calendarConnection.upsert({
    where: { provider: "GOOGLE_CALENDAR" },
    update: {},
    create: {
      provider: "GOOGLE_CALENDAR",
      status: "NOT_CONNECTED",
      fallbackPolicy: "BOOK_LOCAL_AND_NOTIFY",
    },
  });

  // 9. Sample Services & Staff if empty
  const serviceCount = await prisma.businessService.count();
  if (serviceCount === 0) {
    await prisma.businessService.createMany({
      data: [
        {
          name: "Initial Consultation",
          description: "Comprehensive 30-minute consultation and assessment.",
          category: "Consultation",
          price: 75.0,
          priceType: "FIXED",
          durationMinutes: 30,
        },
        {
          name: "Standard Follow-Up",
          description: "Follow-up visit and progress review.",
          category: "Follow-Up",
          price: 50.0,
          priceType: "FIXED",
          durationMinutes: 30,
        },
        {
          name: "Full Wellness Package",
          description: "Complete 60-minute diagnostic and treatment plan.",
          category: "Packages",
          price: 180.0,
          priceType: "FIXED",
          durationMinutes: 60,
        },
      ],
    });
  }

  const staffCount = await prisma.staffMember.count();
  if (staffCount === 0) {
    await prisma.staffMember.createMany({
      data: [
        {
          name: "Dr. Sarah Jenkins",
          roleTitle: "Lead Specialist",
          email: "sarah.jenkins@example.com",
          phone: "+1-555-0101",
          transferNumber: "+1-555-0101",
          isAvailableForBooking: true,
          isAvailableForHandoff: true,
        },
        {
          name: "Marcus Vance",
          roleTitle: "Front Desk Manager",
          email: "marcus.vance@example.com",
          phone: "+1-555-0102",
          transferNumber: "+1-555-0102",
          isAvailableForBooking: false,
          isAvailableForHandoff: true,
        },
      ],
    });
  }

  console.log("Database seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
