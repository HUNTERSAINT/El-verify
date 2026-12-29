import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, email: true, displayName: true, role: true, isActive: true, createdAt: true } });
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-6xl justify-between"><Link href="/admin" className="font-bold">← Admin</Link><span className="text-xs font-bold uppercase tracking-widest text-[#315b49]">Users</span></div></header><div className="mx-auto max-w-6xl px-5 py-10"><h1 className="text-3xl font-semibold">Customer accounts</h1><p className="mt-2 text-sm text-slate-500">Latest 100 accounts. Account controls are read-only in this first admin release.</p><div className="mt-7 overflow-x-auto rounded-2xl border border-[#e0e2dc] bg-white"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-4">Customer</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Joined</th></tr></thead><tbody>{users.map(u=><tr key={u.id} className="border-t border-slate-100"><td className="p-4 font-semibold">{u.displayName || "—"}</td><td className="p-4">{u.email}</td><td className="p-4">{u.role}</td><td className="p-4">{u.isActive ? "Active" : "Disabled"}</td><td className="p-4 text-xs text-slate-500">{u.createdAt.toLocaleDateString()}</td></tr>)}</tbody></table></div></div></main>;
}
