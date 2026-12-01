"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Patient = { id: number; full_name: string; email: string; is_active: boolean };
export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  useEffect(() => { api<Patient[]>(`/api/v1/patients?search=${encodeURIComponent(search)}`).then(setPatients).catch(() => setPatients([])); }, [search]);
  return <DashboardShell role="doctor" title="My Patients"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-2xl font-bold">Patient management</h2><p className="text-sm text-slate-500">Assigned patient records</p></div><input className="input max-w-xs" placeholder="Search patients..." value={search} onChange={e => setSearch(e.target.value)} /></div><div className="card overflow-hidden"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-4">Patient</th><th className="p-4">Email</th><th className="p-4">Status</th></tr></thead><tbody>{patients.map(p => <tr key={p.id} className="border-t"><td className="p-4 font-semibold">{p.full_name}</td><td className="p-4 text-slate-500">{p.email}</td><td className="p-4"><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{p.is_active ? "Active" : "Inactive"}</span></td></tr>)}</tbody></table>{!patients.length && <p className="p-8 text-center text-sm text-slate-500">No assigned patients loaded.</p>}</div></DashboardShell>;
}
