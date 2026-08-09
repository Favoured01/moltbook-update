import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Public list of active caregiver names for the login picker (no sensitive data).
export async function GET() {
  const caregivers = await prisma.caregiver.findMany({
    where: { active: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ caregivers });
}
