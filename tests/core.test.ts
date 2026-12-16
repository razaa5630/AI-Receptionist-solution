import { describe, expect, it } from "vitest";
import { encryptSecret, decryptSecret, encryptJson, decryptJson } from "../src/lib/security/encryption";
import { signSessionToken, verifySessionToken, hashPassword, verifyPassword } from "../src/lib/security/auth";
import { checkRateLimit } from "../src/lib/security/rate-limit";
import { normalizeEmail, normalizePhone, formatDuration } from "../src/lib/utils";
import { chunkText } from "../src/services/knowledge.service";
import { AI_TOOL_DEFINITIONS } from "../src/services/tool-execution.service";
import { WebhookService } from "../src/services/webhook.service";

describe("Security & Encryption", () => {
  it("encrypts and decrypts secrets with AES-256-GCM", () => {
    const secret = "sk-test-secret-12345";
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it("encrypts and decrypts JSON payloads", () => {
    const payload = { access_token: "abc", refresh_token: "xyz" };
    const encrypted = encryptJson(payload);
    expect(decryptJson(encrypted)).toEqual(payload);
  });

  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("StrongPass!123");
    expect(await verifyPassword("StrongPass!123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("signs and verifies session tokens", () => {
    const token = signSessionToken({
      userId: "user-1",
      email: "admin@company.local",
      name: "Admin",
      role: "ADMIN",
    });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("user-1");
    expect(verified?.role).toBe("ADMIN");
    expect(verifySessionToken(token + "tamper")).toBeNull();
  });

  it("enforces rate limiting", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10000).allowed).toBe(false);
  });
});

describe("CRM Normalization & Knowledge Chunking", () => {
  it("normalizes phone numbers and emails for deduplication", () => {
    expect(normalizePhone("(555) 123-4567")).toBe("+15551234567");
    expect(normalizePhone("+44 20 7946 0958")).toBe("+442079460958");
    expect(normalizeEmail("  User@Example.COM ")).toBe("user@example.com");
    expect(formatDuration(125)).toBe("2:05");
  });

  it("chunks long knowledge documents with overlap", () => {
    const text = "Sentence one. ".repeat(150);
    const chunks = chunkText(text, 500, 50);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((c) => c.length <= 500)).toBe(true);
  });
});

describe("AI Receptionist Tools & Webhooks", () => {
  it("exposes all 17 required backend AI tools", () => {
    expect(AI_TOOL_DEFINITIONS.length).toBe(17);
    const names = AI_TOOL_DEFINITIONS.map((t) => t.function.name);
    expect(names).toContain("get_company_information");
    expect(names).toContain("check_appointment_availability");
    expect(names).toContain("create_appointment");
    expect(names).toContain("request_human_handoff");
    expect(names).toContain("send_booking_confirmation");
  });

  it("verifies Vapi webhook secret header when configured", () => {
    process.env.VAPI_WEBHOOK_SECRET = "test-vapi-secret";
    const validReq = new Request("http://localhost/api/webhooks/vapi", {
      method: "POST",
      headers: { "x-vapi-secret": "test-vapi-secret" },
    });
    const invalidReq = new Request("http://localhost/api/webhooks/vapi", {
      method: "POST",
      headers: { "x-vapi-secret": "wrong" },
    });
    expect(WebhookService.verifyVapiSignature(validReq, "{}")).toBe(true);
    expect(WebhookService.verifyVapiSignature(invalidReq, "{}")).toBe(false);
    delete process.env.VAPI_WEBHOOK_SECRET;
  });
});
