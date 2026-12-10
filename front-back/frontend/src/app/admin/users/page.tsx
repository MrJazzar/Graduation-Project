"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, Stethoscope, UserRound, Users, UserRoundCog } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

type Role = "admin" | "doctor" | "doctor_assistant" | "patient";
type User = { id: number; full_name: string; email: string; role: Role; is_active: boolean; is_dismissed: boolean; specialization: string | null; created_at?: string };

const roleLabels: Record<Role, string> = {
  admin: "Administrator",
  doctor: "Doctor",
  doctor_assistant: "Doctor Assistant",
  patient: "Patient",
};

function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [specializationFilter, setSpecializationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [specializationDraft, setSpecializationDraft] = useState("");
  const [confirmDismissal, setConfirmDismissal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<User[]>("/api/v1/admin/users")
      .then(setUsers)
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load users"))
      .finally(() => setLoading(false));
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch = !query || user.full_name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query);
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesSpecialization = specializationFilter === "all" || user.specialization === specializationFilter;
      const currentState = user.is_dismissed ? "dismissed" : user.is_active ? "active" : "inactive";
      const matchesStatus = statusFilter === "all" || currentState === statusFilter;
      return matchesSearch && matchesRole && matchesSpecialization && matchesStatus;
    });
  }, [roleFilter, search, specializationFilter, statusFilter, users]);

  const specializations = [...new Set(users
    .filter((user) => user.role === "doctor" && user.specialization)
    .map((user) => user.specialization as string))].sort();

  async function updateUser(user: User, changes: { role?: Role; is_active?: boolean; specialization?: string; dismissed?: boolean }): Promise<boolean> {
    setSavingUserId(user.id);
    setError("");
    try {
      const result = await api<{ id: number; role: Role; is_active: boolean; is_dismissed: boolean; specialization: string | null }>(`/api/v1/admin/users/${user.id}`, {
        method: "PUT",
        body: JSON.stringify(changes),
      });
      const updatedUser = { ...user, role: result.role, is_active: result.is_active, is_dismissed: result.is_dismissed, specialization: result.specialization };
      setUsers((items) => items.map((item) => item.id === result.id ? updatedUser : item));
      setSelectedUser((current) => current?.id === result.id ? updatedUser : current);
      if (selectedUser?.id === result.id) setSpecializationDraft(result.specialization || "");
      if (changes.dismissed !== undefined) setConfirmDismissal(false);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update user");
      return false;
    } finally {
      setSavingUserId(null);
    }
  }

  const counts = {
    all: users.length,
    doctors: users.filter((user) => user.role === "doctor").length,
    patients: users.filter((user) => user.role === "patient").length,
    inactive: users.filter((user) => !user.is_active).length,
  };

  return (
    <DashboardShell role="admin" title="Users & Roles">
      <section className="card mb-6 overflow-hidden">
        <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-sky-50 text-sky-700"><ShieldCheck size={23}/></div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Governance & controls</p>
              <h1 className="mt-1 text-2xl font-bold text-navy">Users &amp; Roles</h1>
              <p className="mt-1 text-sm text-slate-500">Manage account access and clinical workspace roles.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">● Active access controls</span>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">Role-based access</span>
          </div>
        </div>
      </section>

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="User summary">
        {[
          { label: "Total accounts", value: counts.all, icon: Users, tone: "text-sky-700 bg-sky-50" },
          { label: "Clinical staff", value: counts.doctors, icon: Stethoscope, tone: "text-teal-700 bg-teal-50" },
          { label: "Patient accounts", value: counts.patients, icon: UserRound, tone: "text-indigo-700 bg-indigo-50" },
          { label: "Inactive accounts", value: counts.inactive, icon: UserRoundCog, tone: "text-amber-700 bg-amber-50" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <article className="card p-4" key={label}>
            <div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{label}</p><span className={`grid h-9 w-9 place-items-center rounded-lg ${tone}`}><Icon size={18}/></span></div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-navy">{value}</p>
          </article>
        ))}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div><h2 className="font-bold text-navy">Platform directory</h2><p className="mt-1 text-xs text-slate-500">Change user roles or suspend and restore access.</p></div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <label className="relative block sm:w-64">
              <span className="sr-only">Search users</span>
              <Search size={16} className="absolute left-3 top-3 text-slate-400"/>
              <input className="input pl-9" placeholder="Search name or email" value={search} onChange={(event) => setSearch(event.target.value)}/>
            </label>
            <label><span className="sr-only">Filter by role</span>
              <select className="input" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                <option value="all">All roles</option>
                <option value="patient">Patients</option>
                <option value="doctor">Doctors</option>
                <option value="admin">Administrators</option>
              </select>
            </label>
            <label><span className="sr-only">Filter by doctor specialty</span>
              <select className="input" value={specializationFilter} onChange={(event) => setSpecializationFilter(event.target.value)}>
                <option value="all">All specialties</option>
                {specializations.map((specialization) => <option key={specialization} value={specialization}>{specialization}</option>)}
              </select>
            </label>
            <label><span className="sr-only">Filter by account state</span>
              <select className="input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="all">All states</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </label>
          </div>
        </div>

        {error && <p role="alert" className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading user directory…</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3 font-semibold">Account</th><th className="px-5 py-3 font-semibold">User ID</th><th className="px-5 py-3 font-semibold">Role</th><th className="px-5 py-3 font-semibold">Specialty</th><th className="px-5 py-3 font-semibold">Current state</th><th className="px-5 py-3 text-right font-semibold">Manage</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => <tr key={user.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold ${user.role === "doctor" ? "bg-teal-50 text-teal-800" : user.role === "admin" ? "bg-navy text-white" : "bg-sky-50 text-sky-800"}`}>{initials(user.full_name)}</span>
                      <span className="min-w-0"><span className="block truncate font-semibold text-navy">{user.full_name}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{user.email}</span></span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-500">MN-{String(user.id).padStart(5, "0")}</td>
                  <td className="px-5 py-3.5"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{roleLabels[user.role]}</span></td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{user.role === "doctor" ? user.specialization || "Not set" : "—"}</td>
                  <td className="px-5 py-3.5"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${user.is_dismissed ? "bg-red-50 text-red-800" : user.is_active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}><span className={`h-1.5 w-1.5 rounded-full ${user.is_dismissed ? "bg-red-500" : user.is_active ? "bg-emerald-500" : "bg-slate-400"}`}/>{user.is_dismissed ? "Dismissed" : user.is_active ? "Active" : "Inactive"}</span></td>
                  <td className="px-5 py-3.5 text-right"><button type="button" disabled={savingUserId === user.id} onClick={() => { setSelectedUser(user); setSpecializationDraft(user.specialization || ""); setConfirmDismissal(false); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-navy hover:bg-slate-50 disabled:opacity-50">{savingUserId === user.id ? "Saving…" : "Manage"}</button></td>
                </tr>)}
              </tbody>
            </table>
            {filteredUsers.length === 0 && <p className="p-10 text-center text-sm text-slate-500">{users.length ? "No accounts match these filters." : "No users are available."}</p>}
          </div>
        )}
        {!loading && <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">Showing {filteredUsers.length} of {users.length} accounts · Roles and status update immediately.</div>}
      </section>
      {selectedUser && <div className="fixed inset-0 z-[60] grid place-items-center bg-navy/40 p-4" role="presentation" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setSelectedUser(null);
      }}>
        <section role="dialog" aria-modal="true" aria-labelledby="manage-user-title" className="card w-full max-w-md p-5 shadow-xl">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Account controls</p><h2 id="manage-user-title" className="mt-1 text-lg font-bold text-navy">Manage user</h2></div>
            <button type="button" onClick={() => setSelectedUser(null)} className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100" aria-label="Close manage user">Close</button>
          </div>
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="font-semibold text-navy">{selectedUser.full_name}</p>
            <p className="mt-1 break-all text-xs text-slate-500">{selectedUser.email}</p>
            <p className="mt-2 text-xs text-slate-600">{roleLabels[selectedUser.role]}{selectedUser.role === "doctor" && selectedUser.specialization ? ` · ${selectedUser.specialization}` : ""} · {selectedUser.is_dismissed ? "Dismissed" : selectedUser.is_active ? "Active" : "Inactive"}</p>
          </div>
          <label className="mt-4 block text-xs font-semibold text-slate-600">Role
            <select className="input mt-1" value={selectedUser.role} disabled={savingUserId === selectedUser.id} onChange={(event) => {
              const value = event.target.value;
              if (value === "admin" || value === "doctor" || value === "patient") void updateUser(selectedUser, { role: value });
            }}>
              {(Object.keys(roleLabels) as Role[]).map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
            </select>
          </label>
          {selectedUser.role === "doctor" && <form className="mt-4" onSubmit={(event) => {
            event.preventDefault();
            const value = specializationDraft.trim();
            if (value.length >= 2 && value !== selectedUser.specialization) void updateUser(selectedUser, { specialization: value });
          }}>
            <label className="block text-xs font-semibold text-slate-600">Doctor specialty
              <input className="input mt-1" value={specializationDraft} onChange={(event) => setSpecializationDraft(event.target.value)} maxLength={120} minLength={2} required/>
            </label>
            <button type="submit" disabled={savingUserId === selectedUser.id || specializationDraft.trim().length < 2 || specializationDraft.trim() === selectedUser.specialization} className="btn-secondary mt-2 h-9 px-3 text-xs disabled:opacity-50">Save specialty</button>
          </form>}
          {confirmDismissal ? <div className="mt-5 rounded-lg border border-red-100 bg-red-50 p-4">
            <p className="text-sm font-bold text-red-900">Dismiss this doctor?</p>
            <p className="mt-1 text-xs leading-5 text-red-800">This disables sign-in and removes the doctor from new bookings. The account, schedule, and clinical records are retained. You can reinstate the doctor later.</p>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDismissal(false)} className="btn border border-slate-200 bg-white text-navy">Cancel</button>
              <button type="button" disabled={savingUserId === selectedUser.id} onClick={async () => {
                if (await updateUser(selectedUser, { dismissed: true })) setConfirmDismissal(false);
              }} className="btn bg-red-700 text-white hover:bg-red-800 disabled:opacity-50">{savingUserId === selectedUser.id ? "Saving…" : "Confirm dismissal"}</button>
            </div>
          </div> : <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setSelectedUser(null)} className="btn border border-slate-200 text-navy">Done</button>
            {selectedUser.is_dismissed ? <button type="button" disabled={savingUserId === selectedUser.id} onClick={() => void updateUser(selectedUser, { dismissed: false })} className="btn bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50">{savingUserId === selectedUser.id ? "Saving…" : "Reinstate doctor"}</button> : <>
              <button type="button" disabled={savingUserId === selectedUser.id} onClick={() => void updateUser(selectedUser, { is_active: !selectedUser.is_active })} className={`btn text-white disabled:opacity-50 ${selectedUser.is_active ? "bg-amber-700 hover:bg-amber-800" : "bg-emerald-700 hover:bg-emerald-800"}`}>{savingUserId === selectedUser.id ? "Saving…" : selectedUser.is_active ? "Deactivate access" : "Reactivate access"}</button>
              {selectedUser.role === "doctor" && <button type="button" disabled={savingUserId === selectedUser.id} onClick={() => setConfirmDismissal(true)} className="btn bg-red-700 text-white hover:bg-red-800 disabled:opacity-50">Dismiss doctor</button>}
            </>}
          </div>}
          <p className="mt-3 text-xs leading-5 text-slate-500">Deactivation temporarily blocks sign-in. Dismissal is a separate doctor-only state and preserves the account and records.</p>
        </section>
      </div>}
    </DashboardShell>
  );
}
