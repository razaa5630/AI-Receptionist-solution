"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Globe, Plus, Search, Trash2, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from "@/components/ui/primitives";

interface KnowledgeDoc {
  id: string;
  title: string;
  sourceType: string;
  status: string;
  chunkCount: number;
  errorMessage?: string;
  createdAt: string;
}

export default function KnowledgePage() {
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [url, setUrl] = useState("");
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; title: string; content: string; score: number }>
  >([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/knowledge");
    const j = await res.json();
    if (j.success) setDocs(j.data.documents || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg("Uploading & indexing document...");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", file.name);
    const res = await fetch("/api/knowledge/upload", {
      method: "POST",
      body: fd,
    });
    const j = await res.json();
    setMsg(j.success ? "Document indexed." : j.error || "Upload failed");
    load();
  }

  async function handleUrlIngest(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Fetching & indexing URL...");
    const res = await fetch("/api/knowledge/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "URL", url }),
    });
    const j = await res.json();
    setMsg(j.success ? "URL indexed." : j.error || "URL ingest failed");
    setUrl("");
    load();
  }

  async function handleFaqAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/knowledge/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "FAQ", question: faqQ, answer: faqA }),
    });
    const j = await res.json();
    setMsg(j.success ? "FAQ added & indexed." : j.error || "FAQ failed");
    setFaqQ("");
    setFaqA("");
    load();
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(
      `/api/knowledge?q=${encodeURIComponent(searchQuery)}`
    );
    const j = await res.json();
    if (j.success) setSearchResults(j.data.results || []);
  }

  async function deleteDoc(id: string) {
    await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Business Knowledge Base (RAG)
        </h1>
        <p className="text-sm text-slate-500">
          Upload PDF, DOCX, TXT, CSV, XLSX, crawl URLs, or add FAQs for
          pgvector retrieval
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-indigo-600" /> Upload Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <input
              type="file"
              accept=".pdf,.docx,.txt,.csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-600" /> Index Website URL
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUrlIngest} className="flex gap-2">
              <Input
                type="url"
                placeholder="https://example.com/services"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
              />
              <Button type="submit">Index</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-4 w-4 text-indigo-600" /> Test RAG Retrieval
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                placeholder="Ask a test question..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                required
              />
              <Button type="submit">Search</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {searchResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Retrieval Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {searchResults.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div className="font-semibold">
                  {r.title} (score: {Number(r.score).toFixed(3)})
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {r.content}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Add FAQ Entry</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleFaqAdd} className="space-y-3">
            <Input
              placeholder="Question"
              value={faqQ}
              onChange={(e) => setFaqQ(e.target.value)}
              required
            />
            <Textarea
              placeholder="Verified Answer"
              value={faqA}
              onChange={(e) => setFaqA(e.target.value)}
              required
            />
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add &amp; Index FAQ
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            Indexed Knowledge Sources ({docs.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {docs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No knowledge documents uploaded yet.
            </p>
          ) : (
            docs.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <div className="font-semibold">{d.title}</div>
                  <div className="text-slate-500">
                    {d.sourceType} • {d.chunkCount} chunks
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      d.status === "INDEXED"
                        ? "success"
                        : d.status === "FAILED"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {d.status}
                  </Badge>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteDoc(d.id)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
