"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, ScanLine, FileText, MessageCircle, UserCog, ShieldCheck, LogOut, Stethoscope, Settings, Activity, Menu, X, CalendarDays } from "lucide-react";

const menus = {
  doctor: [
    ["Clinical Overview", "/doctor", LayoutDashboard], ["My Patients", "/doctor/patients", Users], ["Radiology & DICOM", "/doctor/radiology", ScanLine],
    ["Medical Reports", "/doctor/reports", FileText], ["Clinical AI Assistant", "/doctor/chat", MessageCircle],
  ],
  doctor_assistant: [
    ["Assistant Overview", "/doctor-assistant", LayoutDashboard], ["Doctor Schedule", "/doctor-assistant/schedule", CalendarDays],
  ],
  patient: [
    ["Overview", "/patient", LayoutDashboard], ["Book Appointment", "/patient/appointments", CalendarDays], ["Medical Reports", "/patient/reports", FileText], ["Radiology", "/patient/radiology", ScanLine],
    ["AI Assistant", "/patient/chat", MessageCircle], ["Profile", "/patient/profile", UserCog],
  ],
  admin: [
    ["System Overview", "/admin", LayoutDashboard], ["User Management", "/admin/users", Users], ["Activity & Audit", "/admin/activity", Activity],
  ],
};

export default function Sidebar({ role }: { role: "doctor" | "doctor_assistant" | "patient" | "admin" }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  function logout() {
    localStorage.removeItem("mednexa_token");
    localStorage.removeItem("mednexa_user");
    router.push("/login");
  }
  const menu = menus[role];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed left-3 top-3 z-40 grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-navy shadow-sm md:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>
      {open && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-40 bg-navy/40 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed bottom-0 left-0 top-0 z-50 w-64 flex-col justify-between border-r border-slate-200/70 bg-[#eff4ff] transition-transform md:flex md:translate-x-0 ${open ? "flex translate-x-0" : "hidden -translate-x-full"}`}>
        <div className="overflow-y-auto">
          <div className="flex h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-white"><Stethoscope size={20} /></span>
              <span><span className="block text-lg font-bold leading-none text-navy">MedNexa</span><span className="mt-1 block text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">{role === "patient" ? "Patient Portal" : "Clinical Core"}</span></span>
            </Link>
            <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 md:hidden" aria-label="Close navigation"><X size={20} /></button>
          </div>
          <div className="px-3 py-2">
            <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{role === "admin" ? "Governance & Controls" : "Clinical Workflows"}</p>
            <nav className="space-y-1">
              {menu.map(([label, href, Icon]) => (
                <Link key={href as string} href={href as string} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${pathname === href ? "bg-navy font-semibold text-white" : "font-medium text-slate-600 hover:bg-white/70 hover:text-navy"}`}>
                  <Icon size={18} strokeWidth={1.8} />{label as string}
                </Link>
              ))}
            </nav>
          </div>
          {role === "admin" && (
            <div className="px-3 py-2">
              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">System</p>
              <Link href="/admin/settings" onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${pathname === "/admin/settings" ? "bg-navy font-semibold text-white" : "font-medium text-slate-600 hover:bg-white/70 hover:text-navy"}`}><Settings size={18} />Settings & Audit</Link>
            </div>
          )}
        </div>
        <div className="m-3 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-white"><Users size={17} /></div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-navy">{role === "doctor" ? "Dr. Maya Hassan" : role === "doctor_assistant" ? "Doctor Assistant" : role === "admin" ? "Administrator" : "Demo Patient"}</p><p className="truncate text-xs text-slate-500">{role === "patient" ? "Patient Account" : role === "admin" ? "Clinical Super" : role === "doctor_assistant" ? "Schedule Coordinator" : "Radiology Lead"}</p></div>
            <button onClick={logout} title="Sign out" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-navy"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
