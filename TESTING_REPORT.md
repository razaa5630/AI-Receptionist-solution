# Testing Report

## Automated Test Results (Vitest)
Executed `npm.cmd test` (`tests/core.test.ts`): **9 passed (9 total)**

1. `Security & Encryption > encrypts and decrypts secrets with AES-256-GCM` — PASSED
2. `Security & Encryption > encrypts and decrypts JSON payloads` — PASSED
3. `Security & Encryption > hashes and verifies passwords` — PASSED
4. `Security & Encryption > signs and verifies session tokens` — PASSED
5. `Security & Encryption > enforces rate limiting` — PASSED
6. `CRM Normalization & Knowledge Chunking > normalizes phone numbers and emails for deduplication` — PASSED
7. `CRM Normalization & Knowledge Chunking > chunks long knowledge documents with overlap` — PASSED
8. `AI Receptionist Tools & Webhooks > exposes all 17 required backend AI tools` — PASSED
9. `AI Receptionist Tools & Webhooks > verifies Vapi webhook secret header when configured` — PASSED

## Environment & Integration Notes
- External APIs (OpenAI, Vapi, Twilio, Google Calendar, Email, WhatsApp) are wired with real SDKs/APIs and report `NOT_CONNECTED` until credentials are provided in `.env`.
- Docker Desktop engine was not running during the post-restart `docker compose up -d` check; start Docker Desktop and run `docker compose up -d; npx prisma db push; npx tsx prisma/seed.ts` to initialize the live PostgreSQL (`pgvector`) and Redis containers.
