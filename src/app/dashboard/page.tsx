"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Activity,
  Bot,
  Calendar,
  Download,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
} from "@/components/ui/primitives";
import { formatDuration } from "@/lib/utils";

interface AnalyticsData {
  kpis: {
    incomingCalls: number;
    outgoingCalls: number;
    answeredCalls: number;
    missedCalls: number;
    aiHandledCalls: number;
    humanTransfers: number;
    totalConversations: number;
    totalCustomers: number;
    newLeads: number;
    qualifiedLeads: number;
    appointmentsBooked: number;
    upcomingAppointments: number;
    avgCallDurationSeconds: number;
    avgResponseTimeMs: number;
    aiResolutionRate: number;
    voiceUsageMinutes: number;
  };
  recentCalls: Array<{
    startedAt: string;
    status: string;
    durationSeconds: number;
  }>;
}

export default function DashboardOverviewPage() {
  const [days, setDays] = useState("30");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?days=${days}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setData(j.data);
      })
      .finally(() => setLoading(false));
  }, [days]);

  function exportCsv() {
    if (!data) return;
    const rows = Object.entries(data.kpis).map(([k, v]) => `${k},${v}`);
    const blob = new Blob(["Metric,Value\n" + rows.join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-receptionist-overview-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const kpis = data?.kpis;

  const statCards = kpis
    ? [
        { label: "Incoming Calls", value: kpis.incomingCalls, icon: PhoneIncoming },
        { label: "Outgoing Calls", value: kpis.outgoingCalls, icon: PhoneOutgoing },
        { label: "Answered Calls", value: kpis.answeredCalls, icon: Activity },
        { label: "Missed Calls", value: kpis.missedCalls, icon: PhoneMissed },
        { label: "AI-Handled Calls", value: kpis.aiHandledCalls, icon: Bot },
        { label: "Human Transfers", value: kpis.humanTransfers, icon: Users },
        { label: "Total Conversations", value: kpis.totalConversations, icon: Activity },
        { label: "Total Customers", value: kpis.totalCustomers, icon: Users },
        { label: "New Leads", value: kpis.newLeads, icon: UserCheck },
        { label: "Qualified Leads", value: kpis.qualifiedLeads, icon: UserCheck },
        { label: "Appointments Booked", value: kpis.appointmentsBooked, icon: Calendar },
        { label: "Upcoming Appointments", value: kpis.upcomingAppointments, icon: Calendar },
        {
          label: "Avg Call Duration",
          value: formatDuration(kpis.avgCallDurationSeconds),
          icon: Activity,
        },
        {
          label: "Avg Response Time",
          value: `${kpis.avgResponseTimeMs} ms`,
          icon: Activity,
        },
        {
          label: "AI Resolution Rate",
          value: `${kpis.aiResolutionRate}%`,
          icon: Bot,
        },
        {
          label: "Voice Usage",
          value: `${kpis.voiceUsageMinutes} min`,
          icon: Activity,
        },
      ]
    : [];

  const chartData = (data?.recentCalls || []).slice(-14).map((c) => ({
    date: new Date(c.startedAt).toLocaleDateString(),
    duration: c.durationSeconds,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time company metrics from PostgreSQL records
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Select
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="w-36"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </Select>
          <Button variant="outline" onClick={exportCsv} disabled={!data}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-24 animate-pulse bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.label}>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {s.label}
                      </div>
                      <div className="mt-1 text-2xl font-bold">{s.value}</div>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Call Duration Activity</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              {chartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No call records in the selected period yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="duration" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
