# Integration Setup Guide

All external integrations are optional until configured. Unconfigured integrations display `NOT CONNECTED` in the dashboard and never simulate success.

## 1. PostgreSQL + pgvector & Redis (Required)
Run via Docker Compose:
```bash
docker compose up -d
```
Set `DATABASE_URL`, `DIRECT_URL`, and `REDIS_URL` in `.env`.

## 2. OpenAI API (Required for AI Brain & RAG Embeddings)
- Obtain an API key from https://platform.openai.com/api-keys
- Set `OPENAI_API_KEY=sk-...`

## 3. Vapi Voice AI (Required for Phone AI & Website Voice)
- Create an account at https://vapi.ai
- Set `VAPI_API_KEY` (private server key — never exposed to browser)
- Set `VAPI_PUBLIC_KEY` (public key for `@vapi-ai/web` widget)
- Set `VAPI_ASSISTANT_ID` and `VAPI_PHONE_NUMBER_ID` (or configure via Voice Studio)
- Set `VAPI_WEBHOOK_SECRET` and point Vapi Server URL to `https://<your-domain>/api/webhooks/vapi`

## 4. Twilio (Optional — Telephony Number Connectivity)
- Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- Point Twilio webhook to `https://<your-domain>/api/webhooks/telephony`

## 5. Google Calendar API (Optional — Appointment Sync)
- Create OAuth 2.0 credentials in Google Cloud Console
- Enable Google Calendar API
- Add redirect URI: `${APP_URL}/api/integrations/google-calendar/callback`
- Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`

## 6. Email Provider (Optional — Confirmations & Reports)
- Set `EMAIL_API_KEY` (Resend) or SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).

## 7. WhatsApp Cloud API (Optional)
- Set `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` from Meta Developer Portal.
