"use client";

import Sidebar from "./Sidebar";

export default function DashboardShell({ role, title, children }: { role: "doctor" | "patient" | "admin"; title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar role={role} />
      <main className="md:ml-64">
        <header className="flex h-16 items-center justify-between border-b border-slate-100 bg-white px-5 md:px-8">
          <h1 className="font-bold text-navy">{title}</h1>
          <div className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-sm font-bold text-medical">MN</div>
        </header>
        <div className="p-5 md:p-8">{children}</div>
      </main>
    </div>
  );
}
