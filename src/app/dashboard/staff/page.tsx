"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

interface Staff {
  id: string;
  name: string;
  roleTitle: string;
  email?: string;
  phone?: string;
  transferNumber?: string;
  isAvailableForBooking: boolean;
  isAvailableForHandoff: boolean;
}

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [email, setEmail] = useState("");
  const [transferNumber, setTransferNumber] = useState("");

  async function load() {
    const res = await fetch("/api/staff");
    const j = await res.json();
    if (j.success) setStaff(j.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, roleTitle, email, transferNumber }),
    });
    if ((await res.json()).success) {
      setName("");
      setRoleTitle("");
      setEmail("");
      setTransferNumber("");
      load();
    }
  }

  async function removeStaff(id: string) {
    await fetch(`/api/staff?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Staff Directory</h1>
        <p className="text-sm text-slate-500">
          Manage staff members available for appointment booking and human call transfers
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Staff Member</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addStaff} className="grid gap-3 sm:grid-cols-5">
            <Input
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              placeholder="Role Title"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              required
            />
            <Input
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              placeholder="Transfer Phone (+1...)"
              value={transferNumber}
              onChange={(e) => setTransferNumber(e.target.value)}
            />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add Staff
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-600" />
            Team Members ({staff.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {staff.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
            >
              <div>
                <div className="text-sm font-semibold">{s.name}</div>
                <div className="text-slate-500">
                  {s.roleTitle} {s.email ? `• ${s.email}` : ""}{" "}
                  {s.transferNumber ? `• Transfer: ${s.transferNumber}` : ""}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {s.isAvailableForBooking && <Badge variant="info">Bookable</Badge>}
                {s.isAvailableForHandoff && <Badge variant="success">Handoff</Badge>}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removeStaff(s.id)}
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
