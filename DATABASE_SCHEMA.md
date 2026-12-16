# Database Schema Documentation

Database: PostgreSQL 16 with `pgvector` extension, managed via Prisma ORM (`prisma/schema.prisma`).

## Core Models (31 Models)
1. **AdminUser** — Admin/staff login accounts (`email`, `passwordHash`, `role`, `isActive`, `lastLoginAt`).
2. **StaffMember** — Company staff directory (`name`, `role`, `email`, `phone`, `transferNumber`, `calendarId`, `isAvailableForBooking`, `isAvailableForHandoff`).
3. **CompanyProfile** — Single-company identity (`name`, `logoUrl`, `industry`, `description`, `website`, `email`, `phone`, `address`, `city`, `state`, `country`, `timezone`).
4. **BusinessService** — Services/products offered (`name`, `description`, `category`, `price`, `priceType`, `durationMinutes`, `isActive`).
5. **BusinessHours** — Weekly schedule (`dayOfWeek`, `openTime`, `closeTime`, `isClosed`).
6. **BusinessHoliday** — Holiday closures (`name`, `date`, `isRecurring`, `notes`).
7. **BusinessPolicy** — Company policies (`title`, `category`, `content`, `isActive`).
8. **ReceptionistProfile** — AI persona (`name`, `personality`, `tone`, `language`, `greeting`, `customInstructions`, `fallbackMessage`, `handoffMessage`, `aiDisclosureEnabled`).
9. **VoiceConfiguration** — Voice studio settings (`provider`, `voiceId`, `voiceGender`, `accent`, `language`, `aiModel`, `speakingSpeed`, `interruptionSensitivity`, `maxCallDurationSeconds`, `recordingConsentRequired`, `transferNumber`).
10. **VoiceProviderConnection** — Encrypted provider credentials & connection status (`provider`, `encryptedCredentials`, `status`, `lastCheckedAt`, `metadata`).
11. **PhoneNumber** — Connected phone numbers (`number`, `provider`, `providerPhoneId`, `friendlyName`, `inboundEnabled`, `outboundEnabled`, `transferNumber`, `status`).
12. **Call** — Phone/web call records (`providerCallId`, `direction`, `channel`, `status`, `fromNumber`, `toNumber`, `customerId`, `startedAt`, `endedAt`, `durationSeconds`, `summary`, `sentiment`, `aiHandled`, `transferredToHuman`, `cost`).
13. **CallTranscript** — Utterance-level transcript entries (`callId`, `speaker`, `text`, `timestamp`, `confidence`).
14. **CallRecording** — Recording metadata & restricted access URL (`callId`, `providerRecordingId`, `url`, `durationSeconds`, `consentObtained`).
15. **Conversation** — Unified conversation thread across phone, web voice, chat, WhatsApp (`channel`, `status`, `customerId`, `aiPaused`, `assignedStaffId`, `summary`, `startedAt`, `endedAt`).
16. **Message** — Messages within a conversation (`conversationId`, `senderType`, `content`, `toolCalls`, `metadata`).
17. **Customer** — CRM customer record (`name`, `phone`, `normalizedPhone`, `email`, `normalizedEmail`, `address`, `requirements`, `interestedServices`, `source`, `status`, `optOutCalling`, `consentToCall`).
18. **Lead** — Sales/service lead (`customerId`, `title`, `status`, `source`, `interestedService`, `estimatedValue`, `assignedStaffId`, `followUpAt`, `notes`).
19. **Appointment** — Scheduled bookings (`customerId`, `serviceId`, `staffId`, `startTime`, `endTime`, `status`, `notes`, `googleEventId`, `calendarSyncStatus`, `reminderSentAt`).
20. **CalendarConnection** — Google Calendar OAuth tokens (encrypted) and selected calendar (`provider`, `calendarId`, `calendarName`, `encryptedTokens`, `status`, `fallbackPolicy`).
21. **KnowledgeDocument** — Uploaded/ingested knowledge sources (`title`, `sourceType`, `sourceUrl`, `fileName`, `mimeType`, `status`, `errorMessage`, `chunkCount`, `lastIndexedAt`).
22. **KnowledgeChunk** — Text chunks with `Unsupported("vector(1536)")` embedding column for `pgvector` similarity search.
23. **FAQ** — Manually managed FAQs (`question`, `answer`, `category`, `isActive`).
24. **Integration** — External integration configs (`type`, `name`, `status`, `encryptedConfig`, `settings`, `lastSyncedAt`).
25. **Notification** — Internal & external notifications (`type`, `channel`, `recipient`, `subject`, `content`, `status`, `sentAt`, `error`).
26. **Task** — Follow-up tasks for staff (`title`, `description`, `dueAt`, `status`, `priority`, `assignedStaffId`, `customerId`, `leadId`).
27. **CallbackRequest** — Human callback requests (`customerId`, `callerName`, `callerPhone`, `reason`, `urgency`, `preferredTime`, `status`, `assignedStaffId`).
28. **BackgroundJob** — Durable job tracking (`jobType`, `queueName`, `payload`, `idempotencyKey`, `status`, `attempts`, `maxAttempts`, `lastError`, `scheduledFor`, `completedAt`).
29. **WebhookEvent** — Incoming webhook log & idempotency (`provider`, `eventId`, `eventType`, `payload`, `signatureValid`, `status`, `error`, `processedAt`).
30. **AuditLog** — Security & admin action audit trail (`actorId`, `actorEmail`, `action`, `resource`, `resourceId`, `details`, `ipAddress`).
31. **SystemSetting** — Key-value system settings (`key`, `value`, `category`, `isEncrypted`).
