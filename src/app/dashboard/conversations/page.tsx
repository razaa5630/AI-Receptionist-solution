"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, Send } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

interface Conversation {
  id: string;
  channel: string;
  status: string;
  aiPaused: boolean;
  startedAt: string;
  customer?: { name: string };
  messages: Array<{ id: string; senderType: string; content: string }>;
}

export default function ConversationsPage() {
  const [list, setList] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [reply, setReply] = useState("");

  async function load() {
    const res = await fetch("/api/conversations");
    const j = await res.json();
    if (j.success) {
      setList(j.data);
      if (selected) {
        const updated = j.data.find((c: Conversation) => c.id === selected.id);
        if (updated) setSelected(updated);
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleAi(conv: Conversation) {
    await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: conv.id,
        action: conv.aiPaused ? "RESUME_AI" : "PAUSE_AI",
      }),
    });
    load();
  }

  async function sendStaffReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: selected.id,
        action: "SEND_STAFF_MESSAGE",
        message: reply.trim(),
      }),
    });
    setReply("");
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Conversations</h1>
        <p className="text-sm text-slate-500">
          Monitor threads, pause/resume AI, or take over with a staff message
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Threads ({list.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {list.length === 0 ? (
              <p className="text-xs text-slate-400">No conversations yet.</p>
            ) : (
              list.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 cursor-pointer"
                >
                  <div>
                    <div className="font-semibold">
                      {c.customer?.name || "Visitor"}
                    </div>
                    <div className="text-slate-500">{c.channel}</div>
                  </div>
                  <Badge variant={c.aiPaused ? "warning" : "success"}>
                    {c.aiPaused ? "Human Takeover" : "AI Active"}
                  </Badge>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              {selected
                ? `Thread: ${selected.customer?.name || "Visitor"}`
                : "Select a Conversation"}
            </CardTitle>
            {selected && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleAi(selected)}
              >
                {selected.aiPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" /> Resume AI
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause AI
                  </>
                )}
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-72 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-950">
              {!selected ? (
                <p className="text-slate-400">Choose a thread on the left.</p>
              ) : selected.messages.length === 0 ? (
                <p className="text-slate-400">No messages in this thread yet.</p>
              ) : (
                selected.messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg bg-white p-2.5 shadow-sm dark:bg-slate-900"
                  >
                    <span className="font-semibold">{m.senderType}: </span>
                    {m.content}
                  </div>
                ))
              )}
            </div>

            {selected && (
              <form onSubmit={sendStaffReply} className="flex gap-2">
                <Input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Send staff message (automatically pauses AI)..."
                />
                <Button type="submit">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
