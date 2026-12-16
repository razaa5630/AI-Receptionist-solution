"use client";

import React, { useEffect, useState } from "react";
import { Headphones } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface CallbackItem {
  id: string;
  callerName: string;
  callerPhone: string;
  reason: string;
  urgency: string;
  preferredTime?: string;
  status: string;
  createdAt: string;
}

export default function HandoffPage() {
  const [callbacks, setCallbacks] = useState<CallbackItem[]>([]);

  async function load() {
    const res = await fetch("/api/handoff");
    const j = await res.json();
    if (j.success) setCallbacks(j.data.callbacks || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function markCompleted(id: string) {
    await fetch("/api/handoff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "COMPLETED" }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Human Handoff &amp; Callbacks</h1>
        <p className="text-sm text-slate-500">
          Escalations, callback requests, and staff takeover alerts
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Headphones className="h-5 w-5 text-indigo-600" />
            Callback &amp; Escalation Queue ({callbacks.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {callbacks.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No callback or handoff requests yet.
            </p>
          ) : (
            callbacks.map((cb) => (
              <div
                key={cb.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div>
                  <div className="text-sm font-semibold">
                    {cb.callerName} ({cb.callerPhone})
                  </div>
                  <div className="text-xs text-slate-500">{cb.reason}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={cb.urgency === "URGENT" ? "danger" : "warning"}>
                    {cb.urgency}
                  </Badge>
                  <Badge variant={cb.status === "COMPLETED" ? "success" : "info"}>
                    {cb.status}
                  </Badge>
                  {cb.status !== "COMPLETED" && (
                    <Button size="sm" onClick={() => markCompleted(cb.id)}>
                      Mark Completed
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
