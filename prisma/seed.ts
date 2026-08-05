import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });

  const regency = await prisma.facility.upsert({
    where: { name: "Regency Park" },
    update: {},
    create: { name: "Regency Park" },
  });

  const royalton = await prisma.facility.upsert({
    where: { name: "Royalton" },
    update: {},
    create: { name: "Royalton" },
  });

  const adminEmail = "wanjau2@gmail.com";
  const adminPassword = "ReliableAdmin123!";
  const existingAdmin = await prisma.admin.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.admin.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 10),
        name: "Jane",
      },
    });
    console.log(`Created admin account: ${adminEmail} / ${adminPassword} (change this after first login)`);
  }

  const demoCaregiverName = "Demo Caregiver";
  const existingCaregiver = await prisma.caregiver.findFirst({
    where: { name: demoCaregiverName },
  });
  if (!existingCaregiver) {
    const caregiver = await prisma.caregiver.create({
      data: {
        name: demoCaregiverName,
        phone: "555-0100",
        pinHash: await bcrypt.hash("1234", 10),
        facilities: {
          create: [{ facilityId: regency.id }, { facilityId: royalton.id }],
        },
        payRates: {
          create: [{ hourlyRate: 22 }],
        },
      },
    });
    console.log(`Created demo caregiver: ${demoCaregiverName} / PIN 1234 (id ${caregiver.id})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
