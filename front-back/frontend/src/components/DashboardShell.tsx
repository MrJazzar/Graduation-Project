"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Sidebar from "./Sidebar";
import { Bell, Search, LogOut, UserRound } from "lucide-react";
import { api } from "@/lib/api";

type Notification = {
  id: string;
  title: string;
  message: string;
  href: string;
  created_at: string;
};

type Account = {
  full_name: string;
  email: string;
  role: string;
};

export default function DashboardShell({ role, title, children }: { role: "doctor" | "doctor_assistant" | "patient" | "admin"; title: string; children: React.ReactNode }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[] | null>(null);
  const [notificationsError, setNotificationsError] = useState("");
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    const stored = window.localStorage.getItem("mednexa_user");
    if (!stored) return;
    try {
      setAccount(JSON.parse(stored) as Account);
    } catch {
      setAccountError("Saved account details could not be read.");
    }
  }, []);

  async function toggleNotifications() {
    setNotificationsOpen((open) => !open);
    setAccountOpen(false);
    if (!notifications && !loadingNotifications) {
      setLoadingNotifications(true);
      setNotificationsError("");
      try {
        setNotifications(await api<Notification[]>("/api/v1/notifications"));
      } catch (error) {
        setNotificationsError(error instanceof Error ? error.message : "Unable to load notifications");
      } finally {
        setLoadingNotifications(false);
      }
    }
  }

  function signOut() {
    localStorage.removeItem("mednexa_token");
    localStorage.removeItem("mednexa_user");
    window.location.assign("/login");
  }

  const fallbackName =
    role === "admin"
      ? "Administrator"
      : role === "doctor"
        ? "Doctor"
        : role === "doctor_assistant"
          ? "Doctor Assistant"
          : "Patient";
  const initials = (account?.full_name || fallbackName)
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Sidebar role={role} />
      <main className="min-h-screen md:ml-64">
        <header className="fixed left-0 right-0 top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/70 bg-white/90 px-4 pl-16 backdrop-blur md:left-64 md:px-6 md:pl-6">
          <div className="hidden max-w-xl flex-1 items-center gap-3 lg:flex">
            <div className="relative w-full max-w-md"><Search className="absolute left-3 top-2.5 text-slate-400" size={18} /><input className="h-10 w-full rounded-lg border-0 bg-slate-50 pl-10 pr-3 text-sm outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-sky-600" placeholder="Search patients, scans, reports..." /></div>
            <span className="whitespace-nowrap rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-teal-600" />AI-ASSISTED WORKFLOWS</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={toggleNotifications}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className="relative grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <Bell size={19} />
                {notifications && notifications.length > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500" />}
              </button>
              {notificationsOpen && (
                <section className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl" aria-label="Notifications list">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <h2 className="text-sm font-bold text-navy">Notifications</h2>
                    <span className="text-xs text-slate-500">{notifications?.length ?? 0} updates</span>
                  </div>
                  {loadingNotifications && <p className="p-4 text-sm text-slate-500">Loading notifications…</p>}
                  {!loadingNotifications && notificationsError && <p role="alert" className="p-4 text-sm text-red-700">{notificationsError}</p>}
                  {!loadingNotifications && !notificationsError && notifications?.length === 0 && <p className="p-4 text-sm text-slate-500">You’re all caught up.</p>}
                  {!loadingNotifications && notifications && notifications.length > 0 && (
                    <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.map((item) => (
                        <li key={item.id}>
                          <Link href={item.href} onClick={() => setNotificationsOpen(false)} className="block px-4 py-3 hover:bg-slate-50">
                            <span className="block text-sm font-semibold text-navy">{item.title}</span>
                            <span className="mt-1 block text-xs text-slate-600">{item.message}</span>
                            <time className="mt-1 block text-[11px] text-slate-400" dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                className="grid h-9 w-9 place-items-center rounded-full bg-navy text-xs font-bold text-white hover:bg-slate-700"
              >
                {initials || <UserRound size={17} />}
              </button>
              {accountOpen && (
                <section className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl" aria-label="Account menu">
                  <div className="border-b border-slate-100 pb-3">
                    <p className="truncate text-sm font-bold text-navy">{account?.full_name || fallbackName}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{account?.email || "Account email unavailable"}</p>
                    <p className="mt-1 text-[11px] capitalize text-slate-400">{account?.role || role}</p>
                    {accountError && <p role="alert" className="mt-2 text-xs text-red-700">{accountError}</p>}
                  </div>
                  {role === "patient" && <Link href="/patient/profile" onClick={() => setAccountOpen(false)} className="mt-3 block rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">My profile</Link>}
                  {role === "admin" && <Link href="/admin/settings" onClick={() => setAccountOpen(false)} className="mt-3 block rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Settings</Link>}
                  <button type="button" onClick={signOut} className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold text-red-700 hover:bg-red-50"><LogOut size={16} />Sign out</button>
                </section>
              )}
            </div>
          </div>
        </header>
        <div className="mx-auto min-h-screen max-w-[1600px] px-6 pb-10 pt-20">{children}</div>
      </main>
    </div>
  );
}
