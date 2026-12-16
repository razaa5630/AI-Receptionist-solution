"use client";

import React, { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function EmailPage() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    fetch("/api/integrations")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setConnected(Boolean(j.data.envStatus?.email));
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Email Notifications</h1>
          <p className="text-sm text-slate-500">
            Automated booking confirmations, 24h reminders, and daily reports
          </p>
        </div>
        <Badge variant={connected ? "success" : "warning"}>
          {connected ? "CONNECTED" : "NOT CONNECTED"}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-indigo-600" />
            Provider Status
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600 dark:text-slate-300">
          {connected
            ? "Email provider is configured and ready to send booking confirmations and reminders."
            : "Email provider is NOT CONNECTED. Configure EMAIL_API_KEY (Resend) or SMTP_HOST/SMTP_USER/SMTP_PASS in your server environment."}
        </CardContent>
      </Card>
    </div>
  );
}
