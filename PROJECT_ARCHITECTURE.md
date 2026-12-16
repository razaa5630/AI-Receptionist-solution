# Project Architecture — Dedicated Company AI Receptionist

## 1. Overview
This is a single-company, dedicated AI Receptionist application built with Next.js App Router, TypeScript, PostgreSQL (with `pgvector`), Prisma ORM, OpenAI, Vapi (Phone AI + Website Voice), Google Calendar, and Redis/BullMQ for background jobs.

It is strictly **single-tenant** (one company per deployment), with **no SaaS multi-tenancy**, **no billing**, and **no n8n** or external automation platforms. All business logic, webhooks, RAG retrieval, CRM updates, appointment booking, and notifications run inside the application's backend.

## 2. Technology Stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui-style components, Framer Motion
- **Backend:** Next.js Route Handlers (`src/app/api/**`), Server-side Services (`src/services/**`), Provider Adapters (`src/adapters/**`)
- **Database:** PostgreSQL 16 + `pgvector` extension, Prisma ORM
- **AI & RAG:** OpenAI API (Chat Completions + Function Calling + `text-embedding-3-small` embeddings)
- **Voice:** Vapi (`@vapi-ai/server-sdk` for phone operations & assistant sync, `@vapi-ai/web` for browser widget)
- **Integrations:** Google Calendar API (`googleapis`), Twilio (optional telephony connectivity), Nodemailer/Resend (email), WhatsApp Cloud API (optional)
- **Background Jobs:** BullMQ + Redis (with `BackgroundJob` database table for tracking, retries, and idempotency)

## 3. Modular Layering
1. **Presentation Layer (`src/app/**`, `src/components/**`)**
   - Admin Dashboard (`/dashboard/**`) with sidebar navigation, dark/light mode, responsive layout.
   - Public Website Voice Widget (`/widget` and embeddable `<VoiceWidget />` component).
   - Login page (`/login`).
2. **API Layer (`src/app/api/**`)**
   - REST endpoints with Zod validation, session/RBAC authentication, rate limiting, and consistent JSON envelopes.
   - Webhook endpoints (`/api/webhooks/vapi`, `/api/webhooks/telephony`) with signature verification and `WebhookEvent` idempotency.
3. **Service Layer (`src/services/**`)**
   - `CompanyService` — Company profile, services, hours, holidays, policies, FAQs, staff.
   - `ReceptionistService` — AI personality, instruction prompt builder, OpenAI brain.
   - `KnowledgeProcessingService` — Document parsing (PDF, DOCX, TXT, CSV, XLSX, URL), chunking, embedding, pgvector similarity search.
   - `ToolExecutionService` — Validated backend execution of all 17 AI tools.
   - `AppointmentService` — Transactional booking, double-booking prevention, Google Calendar sync.
   - `CustomerService` & `LeadService` — Normalized deduplication, CRM pipeline, activity timelines.
   - `CallEventService` — Inbound/outbound call lifecycle, transcripts, recordings, analytics.
   - `HandoffService` — Human escalation, callback requests, AI pause/resume.
   - `NotificationService` & `ReminderService` — Email/WhatsApp confirmations & reminders.
   - `BackgroundJobService` — Queue dispatch and DB job tracking.
4. **Adapter Layer (`src/adapters/**`)**
   - `VoiceProvider` interface (`VapiProvider` active; `RetellProvider`, `OpenAIRealtimeProvider` interfaces/stubs ready).
   - `CalendarProvider` (`GoogleCalendarAdapter`).
   - `EmailProvider` & `WhatsAppProvider`.
5. **Security Layer (`src/lib/security/**`)**
   - AES-256-GCM encryption for stored provider credentials.
   - `bcryptjs` password hashing & HMAC-signed HTTP-only session cookies.
   - RBAC (`ADMIN`, `STAFF`, `VIEWER`) and audit logging (`AuditLog`).
