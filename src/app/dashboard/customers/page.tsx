"use client";

import React, { useEffect, useState } from "react";
import { Download, Plus, Search } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  source: string;
  status: string;
  _count?: { calls: number; appointments: number; leads: number };
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  async function load(q = "") {
    const res = await fetch(
      q ? `/api/customers?q=${encodeURIComponent(q)}` : "/api/customers"
    );
    const j = await res.json();
    if (j.success) setCustomers(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addCustomer(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, email }),
    });
    if ((await res.json()).success) {
      setName("");
      setPhone("");
      setEmail("");
      load(query);
    }
  }

  function exportCsv() {
    const header = "Name,Phone,Email,Source,Status\n";
    const rows = customers
      .map(
        (c) =>
          `"${c.name}","${c.phone || ""}","${c.email || ""}","${c.source}","${c.status}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "customers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers CRM</h1>
          <p className="text-sm text-slate-500">
            Deduplicated customer directory with normalized phone &amp; email matching
          </p>
        </div>
        <Button variant="outline" onClick={exportCsv}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add / Update Customer</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addCustomer} className="grid gap-3 sm:grid-cols-4">
            <Input
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              placeholder="Phone (+1...)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Save Customer
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Customer Directory ({customers.length})</CardTitle>
          <div className="flex w-64 gap-2">
            <Input
              placeholder="Search name, phone, email..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                load(e.target.value);
              }}
            />
            <Search className="mt-2.5 h-4 w-4 text-slate-400" />
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {customers.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No customers found.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Phone</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2">Activity</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-slate-100 dark:border-slate-800/60"
                  >
                    <td className="py-2.5 pr-3 font-medium">{c.name}</td>
                    <td className="py-2.5 pr-3">{c.phone || "—"}</td>
                    <td className="py-2.5 pr-3">{c.email || "—"}</td>
                    <td className="py-2.5 pr-3">{c.source}</td>
                    <td className="py-2.5 text-slate-500">
                      {c._count
                        ? `${c._count.calls} calls • ${c._count.appointments} appts • ${c._count.leads} leads`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
