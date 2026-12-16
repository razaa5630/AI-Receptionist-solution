"use client";

import React, { useEffect, useState } from "react";
import { Calendar, Plus, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@/components/ui/primitives";

interface Appointment {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  status: string;
  calendarSyncStatus: string;
  customer: { name: string; phone?: string; email?: string };
  service?: { name: string };
  staff?: { name: string };
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [title, setTitle] = useState("Consultation");
  const [startTime, setStartTime] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/appointments");
    const j = await res.json();
    if (j.success) setAppointments(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function bookAppointment(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName,
        customerPhone,
        customerEmail,
        title,
        startTime: new Date(startTime).toISOString(),
      }),
    });
    const j = await res.json();
    if (j.success) {
      setMessage("Appointment booked.");
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      load();
    } else {
      setMessage(j.error || "Booking failed");
    }
  }

  async function cancelAppt(id: string) {
    await fetch(`/api/appointments/${id}?reason=Cancelled+by+admin`, {
      method: "DELETE",
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
        <p className="text-sm text-slate-500">
          Transactional booking with double-booking prevention and Google Calendar sync
        </p>
      </div>

      {message && (
        <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Book New Appointment</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={bookAppointment} className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Customer Name</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Service / Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Start Date &amp; Time</Label>
              <Input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" /> Book Appointment
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            Scheduled Appointments ({appointments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {appointments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No appointments scheduled yet.
            </p>
          ) : (
            appointments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div>
                  <div className="text-sm font-semibold">
                    {a.title} — {a.customer.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {new Date(a.startTime).toLocaleString()} –{" "}
                    {new Date(a.endTime).toLocaleTimeString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={a.status === "CANCELLED" ? "danger" : "success"}>
                    {a.status}
                  </Badge>
                  <Badge variant="neutral">Cal: {a.calendarSyncStatus}</Badge>
                  {a.status !== "CANCELLED" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => cancelAppt(a.id)}
                    >
                      <XCircle className="h-4 w-4 text-rose-500" /> Cancel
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
