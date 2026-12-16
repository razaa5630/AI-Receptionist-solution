"use client";

import React, { useEffect, useState } from "react";
import { PhoneCall } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";

interface CallRecord {
  id: string;
  direction: string;
  channel: string;
  status: string;
  fromNumber?: string;
  toNumber?: string;
  startedAt: string;
  durationSeconds: number;
  summary?: string;
  customer?: { name: string };
  transcripts: Array<{ id: string; speaker: string; text: string }>;
}

export default function CallHistoryPage() {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [selected, setSelected] = useState<CallRecord | null>(null);

  useEffect(() => {
    fetch("/api/voice/calls")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setCalls(j.data);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Call History</h1>
        <p className="text-sm text-slate-500">
          Complete log of inbound, outbound, and web voice calls with transcripts
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PhoneCall className="h-5 w-5 text-indigo-600" />
              Recent Calls ({calls.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {calls.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No call records yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="py-2 pr-3">Caller</th>
                    <th className="py-2 pr-3">Direction</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Duration</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 pr-3 font-medium">
                        {c.customer?.name || c.fromNumber || c.toNumber || "Web Visitor"}
                      </td>
                      <td className="py-2.5 pr-3">{c.direction}</td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          variant={
                            c.status === "COMPLETED"
                              ? "success"
                              : c.status === "MISSED" || c.status === "FAILED"
                                ? "danger"
                                : "info"
                          }
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3">
                        {formatDuration(c.durationSeconds)}
                      </td>
                      <td className="py-2.5 text-slate-500">
                        {new Date(c.startedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transcript &amp; Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <p className="text-xs text-slate-400">
                Select a call to view its summary and transcript.
              </p>
            ) : (
              <div className="space-y-4">
                {selected.summary && (
                  <div className="rounded-xl bg-indigo-50 p-3 text-xs text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200">
                    <div className="mb-1 font-semibold">AI Summary</div>
                    {selected.summary}
                  </div>
                )}
                <div className="max-h-80 space-y-2 overflow-y-auto text-xs">
                  {selected.transcripts.length === 0 ? (
                    <p className="text-slate-400">No transcript entries recorded.</p>
                  ) : (
                    selected.transcripts.map((t) => (
                      <div key={t.id} className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                        <span className="font-semibold">{t.speaker}: </span>
                        {t.text}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
