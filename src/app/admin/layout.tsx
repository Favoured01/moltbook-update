import { AdminNav } from "@/components/admin-nav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50">
      <AdminNav />
      <main className="max-w-4xl mx-auto px-4 py-5">{children}</main>
    </div>
  );
}
