"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";
type User = { id:number; full_name:string; email:string; role:string; is_active:boolean };
export default function AdminUsers() {
  const [users,setUsers]=useState<User[]>([]);
  useEffect(()=>{api<User[]>("/api/v1/admin/users").then(setUsers).catch(()=>setUsers([]));},[]);
  async function toggle(user:User){await api(`/api/v1/admin/users/${user.id}`,{method:"PUT",body:JSON.stringify({is_active:!user.is_active})});setUsers(items=>items.map(item=>item.id===user.id?{...item,is_active:!item.is_active}:item));}
  return <DashboardShell role="admin" title="User Management"><h2 className="mb-5 text-2xl font-bold">Platform users</h2><div className="card overflow-hidden"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-4">Name</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4"></th></tr></thead><tbody>{users.map(u=><tr key={u.id} className="border-t"><td className="p-4"><b>{u.full_name}</b><div className="text-xs text-slate-500">{u.email}</div></td><td className="p-4">{u.role}</td><td className="p-4">{u.is_active?"Active":"Inactive"}</td><td className="p-4"><button onClick={()=>toggle(u)} className="text-xs font-bold text-medical">{u.is_active?"Deactivate":"Activate"}</button></td></tr>)}</tbody></table>{!users.length&&<p className="p-8 text-center text-sm text-slate-500">No users loaded.</p>}</div></DashboardShell>;
}
