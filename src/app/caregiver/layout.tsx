import { CaregiverNav } from "@/components/caregiver-nav";

export default function CaregiverLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50 pb-20">
      <CaregiverNav />
      <main className="max-w-md mx-auto px-4 py-4">{children}</main>
    </div>
  );
}
