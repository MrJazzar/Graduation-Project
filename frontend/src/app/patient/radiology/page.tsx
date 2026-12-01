"use client";
import DashboardShell from "@/components/DashboardShell";
export default function PatientRadiology() {
  return <DashboardShell role="patient" title="Radiology"><h2 className="mb-5 text-2xl font-bold">My imaging studies</h2><div className="card grid min-h-72 place-items-center p-8 text-center"><div><div className="mx-auto mb-4 h-24 w-24 rounded-2xl bg-slate-100" /><p className="font-bold">No approved imaging result selected</p><p className="mt-2 text-sm text-slate-500">Approved radiology studies shared by your doctor will appear here.</p></div></div></DashboardShell>;
}
