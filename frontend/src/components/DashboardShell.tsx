"use client";

import Sidebar from "./Sidebar";
import { Bell, Search, Upload, FilePlus2 } from "lucide-react";

export default function DashboardShell({ role, title, children }: { role: "doctor" | "patient" | "admin"; title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Sidebar role={role} />
      <main className="min-h-screen md:ml-64">
        <header className="fixed left-64 right-0 top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/70 bg-white/90 px-6 backdrop-blur">
          <div className="hidden max-w-xl flex-1 items-center gap-3 lg:flex">
            <div className="relative w-full max-w-md"><Search className="absolute left-3 top-2.5 text-slate-400" size={18} /><input className="h-10 w-full rounded-lg border-0 bg-slate-50 pl-10 pr-3 text-sm outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-sky-600" placeholder="Search patients, scans, reports..." /></div>
            <span className="whitespace-nowrap rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-teal-600" />MOCK AI ACTIVE</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {role === "doctor" && <><button className="btn-secondary hidden h-10 px-3 text-sm sm:flex"><Upload size={16} />New Scan</button><button className="btn-primary hidden h-10 px-3 text-sm sm:flex"><FilePlus2 size={16} />Draft Report</button></>}
            <button className="relative grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><Bell size={19} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500" /></button>
            <div className="grid h-8 w-8 place-items-center rounded-full bg-navy text-xs font-bold text-white">{role === "admin" ? "AD" : role === "doctor" ? "MH" : "DP"}</div>
          </div>
        </header>
        <div className="mx-auto min-h-screen max-w-[1600px] px-6 pb-10 pt-20">{children}</div>
      </main>
    </div>
  );
}
