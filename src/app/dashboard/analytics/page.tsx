"use client";

import React, { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function AnalyticsPage() {
  const [data, setData] = useState<{
    kpis: Record<string, number>;
  } | null>(null);

  useEffect(() => {
    fetch("/api/analytics?days=30")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setData(j.data);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-slate-500">
          30-day call, lead, appointment, and AI performance metrics
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            KPI Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!data ? (
            <p className="text-sm text-slate-400">Loading metrics...</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(data.kpis).map(([key, val]) => (
                <div
                  key={key}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="text-xs text-slate-500">{key}</div>
                  <div className="mt-1 text-xl font-bold">{val}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
