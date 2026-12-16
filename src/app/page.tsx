import Link from "next/link";
import { ArrowRight, Bot, Calendar, PhoneCall, ShieldCheck } from "lucide-react";
import { VoiceWidget } from "@/components/voice/VoiceWidget";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
            <Bot className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">
            Dedicated AI Receptionist
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/widget"
            className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            Voice Widget
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Admin Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
            Single-Company Dedicated AI Receptionist
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
            Phone AI, Website Voice &amp; Automated Receptionist Backend
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-slate-300">
            Powered by Next.js, PostgreSQL + pgvector, OpenAI, and Vapi. Handles
            real incoming &amp; outgoing phone calls, website voice conversations,
            RAG knowledge retrieval, CRM deduplication, and transactional
            appointment booking with Google Calendar sync.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500"
            >
              Open Company Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/widget"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Launch Website Voice Assistant
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <PhoneCall className="h-6 w-6 text-indigo-400" />
            <h3 className="mt-4 text-base font-semibold">Vapi Phone &amp; Web Voice</h3>
            <p className="mt-2 text-sm text-slate-300">
              Real inbound/outbound phone calls and browser voice widget with live
              transcripts, call transfers, and opt-out enforcement.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <Calendar className="h-6 w-6 text-emerald-400" />
            <h3 className="mt-4 text-base font-semibold">Transactional Booking</h3>
            <p className="mt-2 text-sm text-slate-300">
              Serializable PostgreSQL transactions prevent double-bookings while
              syncing with Google Calendar and sending confirmations.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <ShieldCheck className="h-6 w-6 text-violet-400" />
            <h3 className="mt-4 text-base font-semibold">17 Validated AI Tools</h3>
            <p className="mt-2 text-sm text-slate-300">
              Every AI action passes through Zod-validated backend services with
              full audit logging and zero external automation dependencies.
            </p>
          </div>
        </div>
      </main>

      <VoiceWidget />
    </div>
  );
}
