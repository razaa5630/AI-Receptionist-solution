"use client";

import React, { useEffect, useState } from "react";
import { Activity, PhoneForwarded, RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface LiveCall {
  id: string;
  fromNumber?: string;
  toNumber?: string;
  status: string;
  startedAt: string;
  transferredToHuman: boolean;
  customer?: { name: string };
  transcripts: Array<{ id: string; speaker: string; text: string }>;
}

export default function LiveCallsPage() {
  const [calls, setCalls] = useState<LiveCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  async function fetchLive() {
    const res = await fetch("/api/voice/calls?status=IN_PROGRESS");
    const j = await res.json();
    if (j.success) setCalls(j.data);
    setLoading(false);
  }

  useEffect(() => {
    fetchLive();
    const timer = setInterval(fetchLive, 5000);
    return () => clearInterval(timer);
  }, []);

  async function transferCall(id: string) {
    const res = await fetch(`/api/voice/calls/${id}/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const j = await res.json();
    setMsg(j.success ? "Call transferred to human staff." : j.error);
    fetchLive();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Calls</h1>
          <p className="text-sm text-slate-500">
            Real-time active calls via provider webhooks (auto-refreshes every 5s)
          </p>
        </div>
        <Button variant="outline" onClick={fetchLive}>
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      {msg && (
        <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {msg}
        </div>
      )}

      {loading ? (
        <Card className="h-40 animate-pulse" />
      ) : calls.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Activity className="mb-3 h-8 w-8 text-slate-400" />
            <div className="text-sm font-medium">No Active Calls Right Now</div>
            <p className="mt-1 text-xs text-slate-500">
              Incoming and outgoing calls will appear here in real time.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {calls.map((c) => (
            <Card key={c.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>
                    {c.customer?.name || c.fromNumber || c.toNumber || "Active Call"}
                  </CardTitle>
                  <div className="text-xs text-slate-500">
                    Started {new Date(c.startedAt).toLocaleTimeString()}
                  </div>
                </div>
                <Badge variant="success">{c.status}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950">
                  {c.transcripts.length === 0 ? (
                    <span className="text-slate-400">Waiting for transcript...</span>
                  ) : (
                    c.transcripts.map((t) => (
                      <div key={t.id}>
                        <span className="font-semibold">{t.speaker}: </span>
                        {t.text}
                      </div>
                    ))
                  )}
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => transferCall(c.id)}
                >
                  <PhoneForwarded className="h-4 w-4" />
                  Transfer to Human Staff
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
