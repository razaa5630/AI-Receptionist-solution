"use client";

import React, { useEffect, useState } from "react";
import { Mic, RefreshCw, Save } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
} from "@/components/ui/primitives";
import { VoiceWidget } from "@/components/voice/VoiceWidget";

export default function VoiceStudioPage() {
  const [config, setConfig] = useState({
    provider: "VAPI",
    voiceId: "21m00Tcm4TlvDq8ikWAM",
    voiceProvider: "11labs",
    voiceGender: "FEMALE",
    accent: "American",
    language: "en-US",
    aiModel: "gpt-4o-mini",
    speakingSpeed: 1.0,
    responseDelaySeconds: 0.4,
    interruptionSensitivity: 0.5,
    maxCallDurationSeconds: 900,
    recordingConsentRequired: true,
    transferNumber: "",
  });
  const [connStatus, setConnStatus] = useState<{
    connected: boolean;
    status: string;
    details?: string;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/voice/config");
    const j = await res.json();
    if (j.success) {
      if (j.data.config) {
        setConfig((prev) => ({
          ...prev,
          ...j.data.config,
          transferNumber: j.data.config.transferNumber || "",
        }));
      }
      setConnStatus(j.data.connectionStatus);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveSettings(syncToProvider: boolean) {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/voice/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...config, syncToProvider }),
    });
    const j = await res.json();
    if (j.success) {
      if (syncToProvider && j.data.syncResult) {
        setMessage(
          j.data.syncResult.synced
            ? `Saved & synced assistant (${j.data.syncResult.assistantId})`
            : `Saved locally; provider sync error: ${j.data.syncResult.error}`
        );
      } else {
        setMessage("Voice Studio settings saved.");
      }
    } else {
      setMessage(j.error || "Failed to save settings");
    }
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Voice Studio</h1>
          <p className="text-sm text-slate-500">
            Configure your primary voice provider, AI model, voice parameters,
            and test web voice
          </p>
        </div>

        <Badge
          variant={
            connStatus?.connected
              ? "success"
              : connStatus?.status === "ERROR"
                ? "danger"
                : "warning"
          }
        >
          {connStatus?.status || "CHECKING"}
        </Badge>
      </div>

      {connStatus?.details && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          {connStatus.details}
        </div>
      )}

      {message && (
        <div className="rounded-xl bg-indigo-50 px-4 py-3 text-xs text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {message}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-indigo-600" />
            Voice &amp; Assistant Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Primary Provider</Label>
            <Select
              value={config.provider}
              onChange={(e) => setConfig({ ...config, provider: e.target.value })}
            >
              <option value="VAPI">Vapi (Primary)</option>
              <option value="RETELL">Retell (Adapter)</option>
              <option value="OPENAI_REALTIME">OpenAI Realtime (Adapter)</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>AI Model</Label>
            <Select
              value={config.aiModel}
              onChange={(e) => setConfig({ ...config, aiModel: e.target.value })}
            >
              <option value="gpt-4o-mini">gpt-4o-mini</option>
              <option value="gpt-4o">gpt-4o</option>
              <option value="gpt-4.1-mini">gpt-4.1-mini</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Language</Label>
            <Input
              value={config.language}
              onChange={(e) => setConfig({ ...config, language: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Voice Provider</Label>
            <Select
              value={config.voiceProvider}
              onChange={(e) =>
                setConfig({ ...config, voiceProvider: e.target.value })
              }
            >
              <option value="11labs">ElevenLabs</option>
              <option value="openai">OpenAI TTS</option>
              <option value="playht">PlayHT</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Voice ID</Label>
            <Input
              value={config.voiceId}
              onChange={(e) => setConfig({ ...config, voiceId: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Human Transfer Number</Label>
            <Input
              value={config.transferNumber}
              onChange={(e) =>
                setConfig({ ...config, transferNumber: e.target.value })
              }
              placeholder="+15551234567"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Speaking Speed ({config.speakingSpeed}x)</Label>
            <Input
              type="number"
              step="0.1"
              min="0.5"
              max="2.0"
              value={config.speakingSpeed}
              onChange={(e) =>
                setConfig({ ...config, speakingSpeed: Number(e.target.value) })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label>Max Call Duration (sec)</Label>
            <Input
              type="number"
              value={config.maxCallDurationSeconds}
              onChange={(e) =>
                setConfig({
                  ...config,
                  maxCallDurationSeconds: Number(e.target.value),
                })
              }
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={config.recordingConsentRequired}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    recordingConsentRequired: e.target.checked,
                  })
                }
              />
              Require Recording Consent
            </label>
          </div>
        </CardContent>
        <div className="flex flex-wrap gap-3 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
          <Button onClick={() => saveSettings(false)} disabled={saving}>
            <Save className="h-4 w-4" />
            Save Settings
          </Button>
          <Button
            variant="secondary"
            onClick={() => saveSettings(true)}
            disabled={saving}
          >
            <RefreshCw className="h-4 w-4" />
            Save &amp; Sync Assistant to Provider
          </Button>
        </div>
      </Card>

      <VoiceWidget />
    </div>
  );
}
