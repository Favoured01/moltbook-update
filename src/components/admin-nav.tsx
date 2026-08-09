"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/shifts", label: "Shifts" },
  { href: "/admin/timesheets", label: "Timesheets" },
  { href: "/admin/payroll", label: "Payroll" },
  { href: "/admin/caregivers", label: "Caregivers" },
  { href: "/admin/facilities", label: "Facilities" },
  { href: "/admin/audit-log", label: "Audit Log" },
];

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 bg-teal-800 text-white">
      <div className="px-4 py-3 flex items-center justify-between">
        <span className="font-bold">Reliable Agency Admin</span>
        <button onClick={logout} className="text-sm text-teal-100 underline">
          Sign out
        </button>
      </div>
      <nav className="flex overflow-x-auto px-2 pb-2 gap-1">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
                active ? "bg-white text-teal-800" : "text-teal-100 hover:bg-teal-700"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
