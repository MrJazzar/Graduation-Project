"use client";

import { useEffect, useState } from "react";
import { Users, FileText, ScanLine, MessageCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function DoctorDashboard() {
  const [patients, setPatients] = useState<Array<{ id: number; full_name: string; email: string }>>([]);
  const [reports, setReports] = useState<Array<{ id: number; title: string; status: string }>>([]);
  useEffect(() => {
    api<Array<{ id: number; full_name: string; email: string }>>("/api/v1/patients").then(setPatients).catch(() => setPatients([]));
    api<Array<{ id: number; title: string; status: string }>>("/api/v1/reports").then(setReports).catch(() => setReports([]));
  }, []);
  const stats = [
    { label: "Total patients", value: patients.length, icon: Users, color: "text-blue-600" },
    { label: "Pending reports", value: reports.filter(r => r.status !== "Approved").length, icon: FileText, color: "text-amber-600" },
    { label: "Radiology studies", value: 1, icon: ScanLine, color: "text-cyan-700" },
  ];
  return (
    <DashboardShell role="doctor" title="Doctor Overview">
      <div className="mb-6 rounded-2xl bg-navy p-6 text-white"><p className="text-blue-200">Good morning</p><h2 className="mt-1 text-2xl font-bold">Clinical workspace overview</h2></div>
      <div className="grid gap-4 md:grid-cols-3">{stats.map((item) => <div className="card p-5" key={item.label}><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{item.label}</p><item.icon className={item.color} size={20} /></div><p className="mt-3 text-3xl font-bold">{item.value}</p></div>)}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Recent patients</h2><Link className="text-sm text-medical" href="/doctor/patients">View all</Link></div>{patients.length ? patients.slice(0, 5).map(p => <div key={p.id} className="flex items-center justify-between border-t py-3"><div><p className="font-semibold">{p.full_name}</p><p className="text-xs text-slate-500">{p.email}</p></div><ArrowRight size={16} /></div>) : <p className="py-8 text-center text-sm text-slate-500">Sign in with a demo doctor account to view patients.</p>}</section>
        <section className="card p-5"><h2 className="font-bold">Quick actions</h2><div className="mt-4 grid grid-cols-2 gap-3"><Link href="/doctor/radiology" className="rounded-xl bg-blue-50 p-4 text-sm font-bold text-medical"><ScanLine className="mb-2" size={20} />New analysis</Link><Link href="/doctor/chat" className="rounded-xl bg-cyan-50 p-4 text-sm font-bold text-cyan-700"><MessageCircle className="mb-2" size={20} />AI assistant</Link></div></section>
      </div>
    </DashboardShell>
  );
}
