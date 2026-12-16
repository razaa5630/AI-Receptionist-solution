"use client";

import React, { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
} from "@/components/ui/primitives";

interface ServiceItem {
  id: string;
  name: string;
  price: string | null;
  durationMinutes: number;
}

export default function SettingsPage() {
  const [profile, setProfile] = useState({
    name: "",
    industry: "",
    description: "",
    website: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    country: "",
    timezone: "America/New_York",
  });
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [newSvcName, setNewSvcName] = useState("");
  const [newSvcPrice, setNewSvcPrice] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/company");
    const j = await res.json();
    if (j.success && j.data) {
      if (j.data.profile) {
        setProfile((p) => ({ ...p, ...j.data.profile }));
      }
      setServices(j.data.services || []);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/company", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    const j = await res.json();
    setMsg(j.success ? "Company profile updated." : j.error);
  }

  async function addService(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/company/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newSvcName,
        price: newSvcPrice ? Number(newSvcPrice) : null,
      }),
    });
    if ((await res.json()).success) {
      setNewSvcName("");
      setNewSvcPrice("");
      load();
    }
  }

  async function deleteService(id: string) {
    await fetch(`/api/company/services?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Company Settings</h1>
        <p className="text-sm text-slate-500">
          Update company identity, location, services, and pricing without editing code
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {msg}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Company Name</Label>
              <Input
                value={profile.name || ""}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Industry</Label>
              <Input
                value={profile.industry || ""}
                onChange={(e) =>
                  setProfile({ ...profile, industry: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                value={profile.email || ""}
                onChange={(e) =>
                  setProfile({ ...profile, email: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input
                value={profile.phone || ""}
                onChange={(e) =>
                  setProfile({ ...profile, phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Website</Label>
              <Input
                value={profile.website || ""}
                onChange={(e) =>
                  setProfile({ ...profile, website: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input
                value={profile.address || ""}
                onChange={(e) =>
                  setProfile({ ...profile, address: e.target.value })
                }
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>Company Description</Label>
              <Textarea
                value={profile.description || ""}
                onChange={(e) =>
                  setProfile({ ...profile, description: e.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">
                <Save className="h-4 w-4" /> Save Company Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Services &amp; Pricing</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={addService} className="grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Service Name"
              value={newSvcName}
              onChange={(e) => setNewSvcName(e.target.value)}
              required
            />
            <Input
              type="number"
              placeholder="Price ($)"
              value={newSvcPrice}
              onChange={(e) => setNewSvcPrice(e.target.value)}
            />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add Service
            </Button>
          </form>

          <div className="space-y-2">
            {services.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <span className="font-semibold">{s.name}</span> —{" "}
                  {s.price ? `$${s.price}` : "Quote"} ({s.durationMinutes} min)
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => deleteService(s.id)}
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
