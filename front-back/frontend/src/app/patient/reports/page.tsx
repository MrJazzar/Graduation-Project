"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Report = { id: number; title: string; status: string; content: string };
export default function PatientReports() {
  const [reports, setReports] = useState<Report[]>([]);
  useEffect(() => { api<Report[]>("/api/v1/reports").then(setReports).catch(() => setReports([])); }, []);
  return <DashboardShell role="patient" title="Medical Reports"><h2 className="mb-5 text-2xl font-bold">Approved reports</h2><div className="grid gap-4">{reports.map(r => <article className="card p-5" key={r.id}><div className="flex justify-between"><h3 className="font-bold">{r.title}</h3><span className="text-xs font-bold text-emerald-600">{r.status}</span></div><p className="mt-3 text-sm text-slate-600">{r.content}</p><a className="btn mt-4 inline-flex border border-slate-200 text-sm" href={`/api/v1/reports/${r.id}/download`} target="_blank">Download report</a></article>)}</div>{!reports.length && <div className="card p-8 text-center text-sm text-slate-500">No approved reports are available.</div>}</DashboardShell>;
}
