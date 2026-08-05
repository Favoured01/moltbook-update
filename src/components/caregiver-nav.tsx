"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/caregiver", label: "Clock", icon: "⏱" },
  { href: "/caregiver/schedule", label: "Schedule", icon: "📅" },
  { href: "/caregiver/open-shifts", label: "Open Shifts", icon: "📋" },
  { href: "/caregiver/pay", label: "My Pay", icon: "💵" },
];

export function CaregiverNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-10 bg-teal-800 text-white px-4 py-3 flex items-center justify-between">
        <span className="font-bold">Reliable Agency</span>
        <button onClick={logout} className="text-sm text-teal-100 underline">
          Sign out
        </button>
      </header>
      <nav className="fixed bottom-0 left-0 right-0 z-10 bg-white border-t border-slate-200 flex">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex-1 flex flex-col items-center justify-center py-2.5 text-xs font-medium ${
                active ? "text-teal-800" : "text-slate-500"
              }`}
            >
              <span className="text-lg">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
