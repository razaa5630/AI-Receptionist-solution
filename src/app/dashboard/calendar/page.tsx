"use client";

import React, { useEffect, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

export default function CalendarPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Array<{ startTime: string; endTime: string }>>([]);
  const [calStatus, setCalStatus] = useState<{
    status: string;
    accountEmail?: string;
    oauthConfigured?: boolean;
  } | null>(null);

  async function checkSlots(targetDate: string) {
    const res = await fetch(`/api/appointments/availability?date=${targetDate}`);
    const j = await res.json();
    if (j.success) setSlots(j.data.slots || []);
  }

  useEffect(() => {
    checkSlots(date);
    fetch("/api/integrations")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setCalStatus(j.data.calendar);
      });
  }, [date]);

  async function connectGoogleCalendar() {
    const res = await fetch("/api/integrations/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "GOOGLE_CALENDAR" }),
    });
    const j = await res.json();
    if (j.success && j.data.authUrl) {
      window.location.href = j.data.authUrl;
    } else {
      alert(j.error || "Google Calendar OAuth credentials are not configured.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendar &amp; Availability</h1>
          <p className="text-sm text-slate-500">
            Check real-time open slots and manage Google Calendar synchronization
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={calStatus?.status === "CONNECTED" ? "success" : "warning"}>
            Google Calendar: {calStatus?.status || "NOT_CONNECTED"}
          </Badge>
          <Button onClick={connectGoogleCalendar}>Connect Google Calendar</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-indigo-600" />
            Available Slots for {date}
          </CardTitle>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-44"
          />
        </CardHeader>
        <CardContent>
          {slots.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No available slots for this date (closed or fully booked).
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {slots.map((s) => (
                <div
                  key={s.startTime}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium dark:border-slate-800"
                >
                  <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  {new Date(s.startTime).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  –{" "}
                  {new Date(s.endTime).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
