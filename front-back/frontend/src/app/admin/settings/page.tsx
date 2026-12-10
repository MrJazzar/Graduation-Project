"use client";

import { useState } from "react";
import { Bell, Database, LockKeyhole, Palette, Save, ShieldCheck } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";

export default function AdminSettingsPage() {
  const [saved, setSaved] = useState(false);

  function saveSettings() {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  }

  return (
    <DashboardShell role="admin" title="Settings & Audit">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">System Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-navy">Settings &amp; Audit</h1>
        <p className="mt-1 text-sm text-slate-500">Configure platform preferences and review clinical security controls.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-navy"><Palette size={18} /></div>
              <div><h2 className="font-bold text-navy">Clinical Interface</h2><p className="text-xs text-slate-500">Display and workspace preferences</p></div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-600">Theme
                <select className="input mt-2"><option>Clinical Light</option><option>High Contrast</option></select>
              </label>
              <label className="text-xs font-semibold text-slate-600">Default workspace
                <select className="input mt-2"><option>Admin Governance</option><option>User Management</option><option>Activity &amp; Audit</option></select>
              </label>
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-sky-50 text-sky-700"><Bell size={18} /></div>
              <div><h2 className="font-bold text-navy">Notifications</h2><p className="text-xs text-slate-500">Choose operational alerts delivered to this account</p></div>
            </div>
            <div className="mt-5 divide-y divide-slate-100">
              {["Security incidents", "Pending physician approvals", "System maintenance", "Daily audit summary"].map((item) => (
                <label key={item} className="flex items-center justify-between py-3 text-sm font-medium text-slate-700">
                  {item}
                  <input type="checkbox" defaultChecked className="h-4 w-4 accent-sky-700" />
                </label>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><LockKeyhole size={18} /></div>
              <div><h2 className="font-bold text-navy">Security &amp; Access</h2><p className="text-xs text-slate-500">Session and account protection</p></div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-600">Session timeout
                <select className="input mt-2"><option>15 minutes</option><option>30 minutes</option><option>60 minutes</option></select>
              </label>
              <label className="text-xs font-semibold text-slate-600">Password policy
                <select className="input mt-2"><option>Strong</option><option>Standard</option></select>
              </label>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-600" /><h2 className="font-bold text-navy">Platform Status</h2></div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3"><span className="font-semibold text-emerald-800">Security policy</span><span className="text-emerald-700">Active</span></div>
              <div className="flex items-center justify-between rounded-lg bg-sky-50 p-3"><span className="font-semibold text-sky-800">Mock AI engine</span><span className="text-sky-700">Operational</span></div>
            </div>
          </section>
          <section className="card p-5">
            <div className="flex items-center gap-2"><Database size={18} className="text-navy" /><h2 className="font-bold text-navy">Audit Retention</h2></div>
            <p className="mt-3 text-sm text-slate-600">Logs are retained in the demonstration database for 90 days.</p>
            <button type="button" onClick={saveSettings} className="btn-primary mt-5 inline-flex h-10 w-full items-center justify-center gap-2 text-sm"><Save size={16} aria-hidden="true" />Save preferences</button>
            {saved && <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-center text-xs font-semibold text-emerald-700">Preferences saved</p>}
          </section>
        </aside>
      </div>
    </DashboardShell>
  );
}
