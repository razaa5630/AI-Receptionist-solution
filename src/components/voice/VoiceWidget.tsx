"use client";

import React, { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import { AnimatePresence, motion } from "framer-motion";
import { Mic, MicOff, PhoneOff, Sparkles, Volume2, X } from "lucide-react";
import { Button, Badge } from "@/components/ui/primitives";

interface TranscriptEntry {
  speaker: "AI" | "Customer";
  text: string;
}

export function VoiceWidget({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [status, setStatus] = useState<
    "IDLE" | "CONNECTING" | "LISTENING" | "SPEAKING" | "ERROR" | "NOT_CONNECTED"
  >("IDLE");
  const [companyName, setCompanyName] = useState("Company AI");
  const [receptionistName, setReceptionistName] = useState("Ava");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const vapiRef = useRef<Vapi | null>(null);

  useEffect(() => {
    return () => {
      vapiRef.current?.stop();
    };
  }, []);

  async function startConversation() {
    setErrorMessage(null);
    setStatus("CONNECTING");
    setTranscripts([]);

    try {
      // Request microphone permission explicitly
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      }

      const res = await fetch("/api/voice/session", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Unable to initialize voice session");
      }

      const session = json.data;
      setCompanyName(session.companyName || "Company AI");
      setReceptionistName(session.receptionistName || "Ava");

      if (!session.connected || !session.publicKey) {
        setStatus("NOT_CONNECTED");
        setErrorMessage(
          session.error ||
            "Vapi Web SDK is not connected yet. Configure VAPI_PUBLIC_KEY in environment settings."
        );
        return;
      }

      const vapi = new Vapi(session.publicKey);
      vapiRef.current = vapi;

      vapi.on("call-start", () => {
        setStatus("LISTENING");
      });

      vapi.on("speech-start", () => {
        setStatus("SPEAKING");
      });

      vapi.on("speech-end", () => {
        setStatus("LISTENING");
      });

      vapi.on("volume-level", (vol: number) => {
        setVolumeLevel(vol);
      });

      vapi.on("message", (msg: { type?: string; role?: string; transcript?: string }) => {
        if (msg.type === "transcript" && msg.transcript) {
          setTranscripts((prev) => [
            ...prev,
            {
              speaker: msg.role === "assistant" ? "AI" : "Customer",
              text: msg.transcript!,
            },
          ]);
        }
      });

      vapi.on("call-end", () => {
        setStatus("IDLE");
        setVolumeLevel(0);
      });

      vapi.on("error", (err: unknown) => {
        setStatus("ERROR");
        setErrorMessage(
          err instanceof Error ? err.message : "Voice connection error"
        );
      });

      if (session.assistantId) {
        await vapi.start(session.assistantId);
      } else {
        await vapi.start({
          name: session.receptionistName,
          firstMessage: session.greeting,
          model: {
            provider: "openai",
            model: session.voiceConfig?.aiModel || "gpt-4o-mini",
            messages: [{ role: "system", content: session.systemPrompt }],
          },
          voice: {
            provider: session.voiceConfig?.voiceProvider || "11labs",
            voiceId: session.voiceConfig?.voiceId || "21m00Tcm4TlvDq8ikWAM",
          },
        } as never);
      }
    } catch (err) {
      setStatus("ERROR");
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Microphone or voice connection failed"
      );
    }
  }

  function stopConversation() {
    vapiRef.current?.stop();
    setStatus("IDLE");
    setVolumeLevel(0);
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-4 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{receptionistName}</div>
                  <div className="text-xs text-indigo-100">
                    {companyName} • AI Receptionist
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  stopConversation();
                  setOpen(false);
                }}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
                aria-label="Close voice assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <Badge
                  variant={
                    status === "LISTENING" || status === "SPEAKING"
                      ? "success"
                      : status === "NOT_CONNECTED" || status === "ERROR"
                        ? "danger"
                        : "info"
                  }
                >
                  {status === "LISTENING" && "Listening"}
                  {status === "SPEAKING" && "Speaking"}
                  {status === "CONNECTING" && "Connecting..."}
                  {status === "IDLE" && "Ready"}
                  {status === "NOT_CONNECTED" && "Not Connected"}
                  {status === "ERROR" && "Error"}
                </Badge>

                <span className="flex items-center gap-1 text-xs text-slate-500">
                  {status === "LISTENING" || status === "SPEAKING" ? (
                    <>
                      <Mic className="h-3.5 w-3.5 text-emerald-500" /> Mic Active
                    </>
                  ) : (
                    <>
                      <MicOff className="h-3.5 w-3.5" /> Mic Standby
                    </>
                  )}
                </span>
              </div>

              {/* Animated Waveform */}
              <div className="mb-4 flex h-20 items-center justify-center gap-1.5 rounded-2xl bg-slate-50 px-4 dark:bg-slate-950">
                {[0.4, 0.7, 1.0, 0.8, 0.5, 0.9, 0.6, 0.4].map((factor, idx) => {
                  const active =
                    status === "SPEAKING" || status === "LISTENING";
                  const height = active
                    ? Math.max(14, Math.min(60, 18 + volumeLevel * 65 * factor))
                    : 10;
                  return (
                    <motion.div
                      key={idx}
                      animate={{ height }}
                      transition={{ duration: 0.12 }}
                      className="w-2 rounded-full bg-gradient-to-t from-indigo-600 to-violet-500"
                    />
                  );
                })}
              </div>

              {errorMessage && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                  {errorMessage}
                </div>
              )}

              {/* Live Transcript */}
              <div className="mb-4 max-h-40 space-y-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                {transcripts.length === 0 ? (
                  <p className="text-center text-slate-400">
                    Click Start Voice Call to speak with {receptionistName}.
                  </p>
                ) : (
                  transcripts.map((t, i) => (
                    <div
                      key={i}
                      className={
                        t.speaker === "AI"
                          ? "text-indigo-700 dark:text-indigo-300"
                          : "text-slate-700 dark:text-slate-200"
                      }
                    >
                      <span className="font-semibold">{t.speaker}: </span>
                      {t.text}
                    </div>
                  ))
                )}
              </div>

              <div className="flex gap-2">
                {status === "IDLE" ||
                status === "ERROR" ||
                status === "NOT_CONNECTED" ? (
                  <Button
                    onClick={startConversation}
                    className="w-full"
                    size="lg"
                  >
                    <Mic className="h-4 w-4" />
                    Start Voice Call
                  </Button>
                ) : (
                  <Button
                    onClick={stopConversation}
                    variant="danger"
                    className="w-full"
                    size="lg"
                  >
                    <PhoneOff className="h-4 w-4" />
                    End Conversation
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((o) => !o)}
        className="flex h-14 items-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-white shadow-xl shadow-indigo-600/30 cursor-pointer"
      >
        <Volume2 className="h-5 w-5" />
        <span className="text-sm font-semibold">Talk to AI Receptionist</span>
      </motion.button>
    </div>
  );
}
