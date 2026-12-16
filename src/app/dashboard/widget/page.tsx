"use client";

import React from "react";
import Link from "next/link";
import { Globe, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";
import { VoiceWidget } from "@/components/voice/VoiceWidget";

export default function WebsiteWidgetDashboardPage() {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Website Voice Widget
        </h1>
        <p className="text-sm text-slate-500">
          Embed the Vapi Web SDK voice receptionist on your company website
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-indigo-600" />
            Installation &amp; Domain Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-slate-600 dark:text-slate-300">
            The widget requests short-lived session configuration from{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              POST /api/voice/session
            </code>{" "}
            and enforces your allowed domains list from Company Settings. Private
            API keys are never sent to the browser.
          </p>

          <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-200">
{`<iframe
  src="${origin}/widget"
  allow="microphone"
  style="position:fixed;bottom:0;right:0;width:420px;height:620px;border:none;z-index:9999;"
></iframe>`}
          </pre>

          <Link
            href="/widget"
            target="_blank"
            className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Open Standalone Widget Preview <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </CardContent>
      </Card>

      <VoiceWidget />
    </div>
  );
}
