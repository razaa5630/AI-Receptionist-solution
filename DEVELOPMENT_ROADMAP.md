# Development Roadmap

## Phase 1: Workspace Inspection & Architecture (Completed)
- Inspect environment, runtimes, and workspace.
- Create architecture, roadmap, schema, integration, status, and testing documentation.

## Phase 2: Project Foundation, Auth, Database & Company Settings
- Initialize Next.js App Router + TypeScript + Tailwind CSS + Framer Motion + Lucide icons.
- Set up Docker Compose for PostgreSQL (`pgvector/pgvector:pg16`) and Redis.
- Define full Prisma schema (31 models) + pgvector extension + seed script.
- Implement authentication (`/api/auth/login`, `/logout`, `/session`), AES-256-GCM encryption, RBAC, rate limiting, and audit logging.
- Build Company Configuration API & UI (`/api/company`, `/dashboard/settings`, `/dashboard/staff`).

## Phase 3: AI Receptionist Engine & Instruction System
- Build `ReceptionistService` to compile dynamic system instructions from CompanyProfile, BusinessHours, Services, Policies, FAQs, and ReceptionistProfile.
- Integrate OpenAI API with function calling and AI identity disclosure rules.
- Build `/api/receptionist` and `/api/receptionist/test`.

## Phase 4: Business Knowledge Base & RAG
- Support PDF, DOCX, TXT, CSV, XLSX, Website URLs, and manual FAQs.
- Implement text extraction, chunking, OpenAI embeddings, and PostgreSQL `pgvector` storage/retrieval.
- Build `/api/knowledge/upload`, `/api/knowledge`, `/api/knowledge/[id]`, and `/dashboard/knowledge`.

## Phase 5: Phone AI Receptionist (Vapi)
- Implement `VoiceProvider` abstraction and `VapiProvider` using `@vapi-ai/server-sdk`.
- Implement inbound/outbound call flows with consent, opt-out, and calling-time restrictions.
- Build `/api/webhooks/vapi`, `/api/webhooks/telephony`, `/api/voice/calls/**`, `/dashboard/voice-studio`, `/dashboard/phone`, `/dashboard/live-calls`, and `/dashboard/calls`.

## Phase 6: Website Voice Assistant (Vapi Web SDK)
- Implement `POST /api/voice/session` with domain allowlist & short-lived public config.
- Build floating `<VoiceWidget />` using `@vapi-ai/web` with waveform animation, mic permissions, live transcript, and conversation persistence.

## Phase 7: AI Action & Function Calling Engine
- Implement all 17 validated backend tools with Zod schemas, execution logging, and transactional safety.

## Phase 8: Appointments & Google Calendar
- Implement transactional appointment booking with `SELECT FOR UPDATE` / serializable conflict checks.
- Integrate official Google Calendar OAuth2 and event sync with explicit fallback policy.

## Phase 9: Company CRM & Lead Management
- Implement normalized phone/email customer deduplication, lead pipeline stages, notes, reminders, and CSV export.

## Phase 10: Human Handoff
- Implement escalation triggers, call transfer, callback requests, chat takeover, and AI pause/resume.

## Phase 11: Admin Dashboard & Analytics
- Build all 21 sidebar sections with real database queries, Recharts visualizations, date filters, dark/light mode, and CSV export.

## Phase 12: Direct Backend Automation & Notifications
- Implement BullMQ + Redis workers and DB-backed `BackgroundJob` records for reminders, missed-call follow-ups, daily reports, and document processing.

## Phase 13: Security, Testing & Verification
- Write automated tests (Vitest + API integration tests) covering auth, company config, RAG, appointments, double-booking, CRM, webhooks, and security.
- Verify production build (`npm.cmd run build`) and update `TESTING_REPORT.md`.
