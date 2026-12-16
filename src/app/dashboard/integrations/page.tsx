"use client";

import React, { useEffect, useState } from "react";
import { Plug } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface IntegrationItem {
  id: string;
  type: string;
  name: string;
  status: string;
  lastError?: string;
}

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [envStatus, setEnvStatus] = useState<Record<string, boolean>>({});

  async function load() {
    const res = await fetch("/api/integrations");
    const j = await res.json();
    if (j.success) {
      setIntegrations(j.data.integrations || []);
      setEnvStatus(j.data.envStatus || {});
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function connectGoogle() {
    const res = await fetch("/api/integrations/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "GOOGLE_CALENDAR" }),
    });
    const j = await res.json();
    if (j.success && j.data.authUrl) {
      window.location.href = j.data.authUrl;
    } else {
      alert(j.error || "Configure Google OAuth credentials in .env first.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
        <p className="text-sm text-slate-500">
          Real connection status for OpenAI, Vapi, Twilio, Google Calendar, Email, and WhatsApp
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {integrations.map((integ) => {
          const envKeyMap: Record<string, string> = {
            OPENAI: "openai",
            VAPI: "vapi",
            TWILIO: "twilio",
            GOOGLE_CALENDAR: "googleCalendar",
            EMAIL: "email",
            WHATSAPP: "whatsapp",
          };
          const envConfigured = envStatus[envKeyMap[integ.type]];
          const effectiveConnected =
            integ.status === "CONNECTED" || (integ.type !== "GOOGLE_CALENDAR" && envConfigured);

          return (
            <Card key={integ.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Plug className="h-4 w-4 text-indigo-600" />
                  {integ.name}
                </CardTitle>
                <Badge variant={effectiveConnected ? "success" : "warning"}>
                  {effectiveConnected ? "CONNECTED" : "NOT CONNECTED"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-slate-500">
                <p>
                  {effectiveConnected
                    ? "Credentials configured and active."
                    : "Required API credentials are not configured in environment."}
                </p>
                {integ.type === "GOOGLE_CALENDAR" && !effectiveConnected && (
                  <Button size="sm" onClick={connectGoogle}>
                    Connect OAuth
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
