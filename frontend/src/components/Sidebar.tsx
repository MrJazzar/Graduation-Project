"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, ScanLine, FileText, MessageCircle, UserCog, ShieldCheck, LogOut, Stethoscope, Settings, Activity, ClipboardCheck } from "lucide-react";

const menus = {
  doctor: [
    ["Clinical Overview", "/doctor", LayoutDashboard], ["My Patients", "/doctor/patients", Users], ["Radiology & DICOM", "/doctor/radiology", ScanLine],
    ["Medical Reports", "/doctor/reports", FileText], ["Clinical AI Assistant", "/doctor/chat", MessageCircle],
  ],
  patient: [
    ["Overview", "/patient", LayoutDashboard], ["Medical Reports", "/patient/reports", FileText], ["Radiology", "/patient/radiology", ScanLine],
    ["AI Assistant", "/patient/chat", MessageCircle], ["Profile", "/patient/profile", UserCog],
  ],
  admin: [
    ["Admin Governance", "/admin", ShieldCheck], ["User Management", "/admin/users", Users], ["Activity & Audit", "/admin/activity", Activity],
  ],
};

export default function Sidebar({ role }: { role: "doctor" | "patient" | "admin" }) {
  const pathname = usePathname();
  const router = useRouter();
  function logout() {
    localStorage.removeItem("mednexa_token");
    localStorage.removeItem("mednexa_user");
    router.push("/login");
  }
  return (
    <aside className="fixed bottom-0 left-0 top-0 z-30 hidden w-64 flex-col justify-between border-r border-slate-200/70 bg-[#eff4ff] md:flex">
      <div className="overflow-y-auto">
        <Link href="/" className="flex h-16 items-center gap-3 px-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-white"><Stethoscope size={20} /></span>
          <span><span className="block text-lg font-bold leading-none text-navy">MedNexa</span><span className="mt-1 block text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">{role === "admin" ? "Clinical Core" : role === "doctor" ? "Clinical Core" : "Patient Portal"}</span></span>
        </Link>
        <div className="px-3 py-2">
          <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{role === "admin" ? "Governance & Controls" : "Clinical Workflows"}</p>
          <nav className="space-y-1">
            {menus[role].map(([label, href, Icon]) => (
              <Link key={href as string} href={href as string} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${pathname === href ? "bg-navy font-semibold text-white" : "font-medium text-slate-600 hover:bg-white/70 hover:text-navy"}`}>
                <Icon size={18} strokeWidth={1.8} />{label as string}
              </Link>
            ))}
          </nav>
        </div>
        {role === "admin" && <div className="px-3 py-2"><p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">System</p><Link href="/admin/activity" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600"><Settings size={18} />Settings & Audit</Link></div>}
      </div>
      <div className="m-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-white"><Users size={17} /></div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-navy">{role === "doctor" ? "Dr. Maya Hassan" : role === "admin" ? "Administrator" : "Demo Patient"}</p><p className="truncate text-xs text-slate-500">{role === "patient" ? "Patient Account" : role === "admin" ? "Clinical Super" : "Radiology Lead"}</p></div>
          <button onClick={logout} title="Sign out" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-navy"><LogOut size={17} /></button>
        </div>
      </div>
    </aside>
  );
}
