import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import UserActions from "./user-actions";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePlatformAdmin();
  const params = await searchParams;
  const requestedPage = Number.parseInt(params.page || "1", 10);
  const pageSize = 50;
  const total = await prisma.user.count();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pageCount, Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1));
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: { id: true, email: true, displayName: true, role: true, isActive: true, createdAt: true },
  });
  return <main className="min-h-screen bg-[#f4f3ee]"><header className="border-b border-[#dedfd8] bg-white px-5 py-4"><div className="mx-auto flex max-w-6xl justify-between"><Link href="/admin" className="font-bold">← Admin</Link><span className="text-xs font-bold uppercase tracking-widest text-[#315b49]">Users</span></div></header><div className="mx-auto max-w-6xl px-5 py-10"><h1 className="text-3xl font-semibold">Customer accounts</h1><p className="mt-2 text-sm text-slate-500">Page {page} of {pageCount} · {total} accounts. Admins can suspend accounts and adjust NGN balances with an audit trail.</p><div className="mt-7 overflow-x-auto rounded-2xl border border-[#e0e2dc] bg-white"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-4">Customer</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Joined</th><th className="p-4">Actions</th></tr></thead><tbody>{users.map(u=><tr key={u.id} className="border-t border-slate-100"><td className="p-4 font-semibold">{u.displayName || "—"}</td><td className="p-4">{u.email}</td><td className="p-4">{u.role}</td><td className="p-4">{u.isActive ? "Active" : "Disabled"}</td><td className="p-4 text-xs text-slate-500">{u.createdAt.toLocaleDateString()}</td><td className="p-4"><UserActions user={{id:u.id,isActive:u.isActive}} /></td></tr>)}</tbody></table></div><div className="mt-4 flex justify-between text-sm"><Link aria-disabled={page<=1} className={page<=1?"pointer-events-none text-slate-300":"font-semibold text-[#315b49]"} href={`/admin/users?page=${Math.max(1,page-1)}`}>← Previous</Link><Link aria-disabled={page>=pageCount} className={page>=pageCount?"pointer-events-none text-slate-300":"font-semibold text-[#315b49]"} href={`/admin/users?page=${page+1}`}>Next →</Link></div></div></main>;
}
