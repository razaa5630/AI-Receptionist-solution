"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function WhatsAppPage() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    fetch("/api/integrations")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setConnected(Boolean(j.data.envStatus?.whatsapp));
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Cloud API</h1>
          <p className="text-sm text-slate-500">
            Optional module for appointment confirmations and missed-call follow-ups
          </p>
        </div>
        <Badge variant={connected ? "success" : "warning"}>
          {connected ? "CONNECTED" : "NOT CONNECTED"}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-indigo-600" />
            Configuration Status
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600 dark:text-slate-300">
          {connected
            ? "WhatsApp Cloud API is configured and active for automated notifications."
            : "WhatsApp is NOT CONNECTED. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in your server environment to enable WhatsApp notifications."}
        </CardContent>
      </Card>
    </div>
  );
}
