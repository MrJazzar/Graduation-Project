"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Report = { id: number; title: string; status: string; content: string; is_ai_generated: boolean };
export default function DoctorReports() {
  const [reports, setReports] = useState<Report[]>([]);
  useEffect(() => { api<Report[]>("/api/v1/reports").then(setReports).catch(() => setReports([])); }, []);
  async function approve(id: number) { await api(`/api/v1/reports/${id}/approve`, { method: "POST" }); setReports(r => r.map(item => item.id === id ? { ...item, status: "Approved" } : item)); }
  return <DashboardShell role="doctor" title="Medical Reports"><h2 className="mb-5 text-2xl font-bold">Report review</h2><div className="grid gap-4">{reports.map(r => <article className="card p-5" key={r.id}><div className="flex items-start justify-between"><div><h3 className="font-bold">{r.title}</h3><p className="mt-1 text-sm text-slate-500">{r.is_ai_generated ? "AI-generated draft — requires review" : "Doctor-authored report"}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-medical">{r.status}</span></div><p className="mt-4 text-sm text-slate-600">{r.content}</p>{r.status !== "Approved" && <button onClick={() => approve(r.id)} className="btn mt-4 bg-emerald-600 text-white">Approve report</button>}</article>)}</div>{!reports.length && <div className="card p-8 text-center text-sm text-slate-500">No reports available.</div>}</DashboardShell>;
}
