"use client";

import React, { useEffect, useState } from "react";
import { Phone, PhoneOutgoing } from "lucide-react";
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

export default function PhoneConfigPage() {
  const [status, setStatus] = useState<{
    connected: boolean;
    status: string;
    details?: string;
    phoneNumbers?: Array<{
      id: string;
      number: string;
      name?: string;
      status: string;
    }>;
  } | null>(null);
  const [toNumber, setToNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [reason, setReason] = useState("");
  const [callResult, setCallResult] = useState<string | null>(null);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    fetch("/api/voice/config")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setStatus(j.data.connectionStatus);
      });
  }, []);

  async function placeOutboundCall(e: React.FormEvent) {
    e.preventDefault();
    setCalling(true);
    setCallResult(null);
    const res = await fetch("/api/voice/calls/outbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toNumber, customerName, reason }),
    });
    const j = await res.json();
    setCallResult(
      j.success
        ? `Outbound call initiated (ID: ${j.data.id})`
        : `Blocked/Error: ${j.error}`
    );
    setCalling(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Phone Configuration
          </h1>
          <p className="text-sm text-slate-500">
            Live telephony connection status, phone numbers, and authorized
            outbound calling
          </p>
        </div>
        <Badge variant={status?.connected ? "success" : "warning"}>
          {status?.status || "NOT_CONNECTED"}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-indigo-600" />
              Connected Phone Numbers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-xs text-slate-500">{status?.details}</p>
            {!status?.phoneNumbers || status.phoneNumbers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400 dark:border-slate-800">
                No connected phone numbers returned by provider.
              </div>
            ) : (
              <div className="space-y-2">
                {status.phoneNumbers.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div>
                      <div className="text-sm font-semibold">{n.number}</div>
                      <div className="text-xs text-slate-500">
                        {n.name || n.id}
                      </div>
                    </div>
                    <Badge variant="success">{n.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PhoneOutgoing className="h-5 w-5 text-indigo-600" />
              Authorized Outbound Call
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={placeOutboundCall} className="space-y-4">
              {callResult && (
                <div className="rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">
                  {callResult}
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Destination Number (E.164)</Label>
                <Input
                  value={toNumber}
                  onChange={(e) => setToNumber(e.target.value)}
                  placeholder="+15551234567"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Customer Name</Label>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Call Reason</Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Appointment confirmation"
                />
              </div>
              <Button type="submit" disabled={calling}>
                <PhoneOutgoing className="h-4 w-4" />
                {calling ? "Placing Call..." : "Place Authorized Call"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
