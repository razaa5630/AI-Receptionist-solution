import { VoiceWidget } from "@/components/voice/VoiceWidget";

export default function WidgetPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 p-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="max-w-lg text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Website Voice Receptionist
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          This embeddable voice assistant connects visitors directly to the
          company&apos;s AI Receptionist powered by Vapi Web SDK and backend
          tools.
        </p>
      </div>
      <VoiceWidget defaultOpen={true} />
    </main>
  );
}
