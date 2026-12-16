"use client";

import React, { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface JobRecord {
  id: string;
  jobType: string;
  status: string;
  attempts: number;
  createdAt: string;
  lastError?: string;
}

export default function ReportsPage() {
  const [jobs, setJobs] = useState<JobRecord[]>([]);

  useEffect(() => {
    fetch("/api/analytics?days=30")
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setJobs(j.data.recentJobs || []);
      });
  }, []);

  function downloadCallsCsv() {
    fetch("/api/voice/calls")
      .then((r) => r.json())
      .then((j) => {
        if (!j.success) return;
        const rows = (j.data as Array<{
          id: string;
          direction: string;
          status: string;
          durationSeconds: number;
          startedAt: string;
        }>).map(
          (c) =>
            `${c.id},${c.direction},${c.status},${c.durationSeconds},${c.startedAt}`
        );
        const blob = new Blob(
          ["ID,Direction,Status,DurationSeconds,StartedAt\n" + rows.join("\n")],
          { type: "text/csv" }
        );
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "call-report.csv";
        a.click();
        URL.revokeObjectURL(url);
      });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports &amp; Background Jobs</h1>
          <p className="text-sm text-slate-500">
            Export call reports and inspect durable background job execution
          </p>
        </div>
        <Button onClick={downloadCallsCsv}>
          <Download className="h-4 w-4" /> Download Call Report CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-600" />
            Recent Background Jobs ({jobs.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {jobs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No background jobs executed yet.
            </p>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <div className="font-semibold">{job.jobType}</div>
                  <div className="text-slate-500">
                    Attempts: {job.attempts} • {new Date(job.createdAt).toLocaleString()}
                  </div>
                </div>
                <Badge
                  variant={
                    job.status === "COMPLETED"
                      ? "success"
                      : job.status === "FAILED"
                        ? "danger"
                        : "info"
                  }
                >
                  {job.status}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
