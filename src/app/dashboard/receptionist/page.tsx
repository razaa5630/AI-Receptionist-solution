"use client";

import React, { useEffect, useState } from "react";
import { Bot, Send, Save } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";

export default function ReceptionistPage() {
  const [form, setForm] = useState({
    name: "Ava",
    personality: "",
    tone: "PROFESSIONAL_FRIENDLY",
    language: "en-US",
    greeting: "",
    customInstructions: "",
    aiDisclosureEnabled: true,
    aiDisclosureText: "",
  });
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [testInput, setTestInput] = useState("");
  const [chatHistory, setChatHistory] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    fetch("/api/receptionist")
      .then((r) => r.json())
      .then((j) => {
        if (j.success && j.data) {
          setForm({
            name: j.data.name || "Ava",
            personality: j.data.personality || "",
            tone: j.data.tone || "PROFESSIONAL_FRIENDLY",
            language: j.data.language || "en-US",
            greeting: j.data.greeting || "",
            customInstructions: j.data.customInstructions || "",
            aiDisclosureEnabled: Boolean(j.data.aiDisclosureEnabled),
            aiDisclosureText: j.data.aiDisclosureText || "",
          });
        }
      });
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    const res = await fetch("/api/receptionist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const j = await res.json();
    setStatusMsg(
      j.success ? "Receptionist settings saved." : j.error || "Save failed"
    );
    setSaving(false);
  }

  async function sendTestMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!testInput.trim()) return;
    const msg = testInput.trim();
    setTestInput("");
    setTesting(true);
    const nextHistory = [...chatHistory, { role: "user" as const, content: msg }];
    setChatHistory(nextHistory);

    const res = await fetch("/api/receptionist/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, history: chatHistory }),
    });
    const j = await res.json();
    setChatHistory([
      ...nextHistory,
      {
        role: "assistant",
        content: j.success ? j.data.reply : j.error || "Error",
      },
    ]);
    setTesting(false);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>AI Receptionist Personality &amp; Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            {statusMsg && (
              <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {statusMsg}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Receptionist Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Tone</Label>
                <Select
                  value={form.tone}
                  onChange={(e) => setForm({ ...form, tone: e.target.value })}
                >
                  <option value="PROFESSIONAL">Professional</option>
                  <option value="FRIENDLY">Friendly</option>
                  <option value="PROFESSIONAL_FRIENDLY">
                    Professional &amp; Friendly
                  </option>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Greeting Message</Label>
              <Textarea
                value={form.greeting}
                onChange={(e) => setForm({ ...form, greeting: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Personality</Label>
              <Textarea
                value={form.personality}
                onChange={(e) =>
                  setForm({ ...form, personality: e.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Custom Instructions</Label>
              <Textarea
                value={form.customInstructions}
                onChange={(e) =>
                  setForm({ ...form, customInstructions: e.target.value })
                }
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.aiDisclosureEnabled}
                onChange={(e) =>
                  setForm({ ...form, aiDisclosureEnabled: e.target.checked })
                }
              />
              Disclose AI identity when appropriate
            </label>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Receptionist"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-indigo-600" />
            Test AI Receptionist Engine
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-4">
          <div className="h-80 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            {chatHistory.length === 0 ? (
              <p className="text-center text-xs text-slate-400">
                Test how {form.name} responds using your live company profile,
                knowledge base, and 17 backend tools.
              </p>
            ) : (
              chatHistory.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-3.5 py-2.5 text-sm ${
                    m.role === "user"
                      ? "ml-auto max-w-[85%] bg-indigo-600 text-white"
                      : "mr-auto max-w-[85%] bg-white text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100"
                  }`}
                >
                  {m.content}
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendTestMessage} className="flex gap-2">
            <Input
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Ask about hours, services, or book an appointment..."
            />
            <Button type="submit" disabled={testing}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
