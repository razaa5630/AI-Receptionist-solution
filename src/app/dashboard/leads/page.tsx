"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "@/components/ui/primitives";

interface Lead {
  id: string;
  title: string;
  status: string;
  interestedService?: string;
  source: string;
  customer: { name: string; phone?: string; email?: string };
}

const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "FOLLOW_UP",
  "CONVERTED",
  "LOST",
];

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [title, setTitle] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [interestedService, setInterestedService] = useState("");

  async function load() {
    const res = await fetch("/api/leads");
    const j = await res.json();
    if (j.success) setLeads(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function createLead(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, customerName, phone, interestedService }),
    });
    if ((await res.json()).success) {
      setTitle("");
      setCustomerName("");
      setPhone("");
      setInterestedService("");
      load();
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Lead Pipeline</h1>
        <p className="text-sm text-slate-500">
          Track leads captured by your AI Receptionist and staff
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Lead</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createLead} className="grid gap-3 sm:grid-cols-5">
            <Input
              placeholder="Lead Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              placeholder="Customer Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <Input
              placeholder="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              placeholder="Interested Service"
              value={interestedService}
              onChange={(e) => setInterestedService(e.target.value)}
            />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add Lead
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Leads ({leads.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {leads.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No leads recorded yet.
            </p>
          ) : (
            leads.map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div>
                  <div className="text-sm font-semibold">{l.title}</div>
                  <div className="text-xs text-slate-500">
                    {l.customer.name} {l.customer.phone ? `• ${l.customer.phone}` : ""}
                    {l.interestedService ? ` • ${l.interestedService}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="info">{l.source}</Badge>
                  <Select
                    value={l.status}
                    onChange={(e) => updateStatus(l.id, e.target.value)}
                    className="w-36"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
