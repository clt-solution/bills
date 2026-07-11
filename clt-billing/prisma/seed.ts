import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("changeme123", 10);

  await prisma.user.upsert({
    where: { email: "admin@cyberlinkict.com" },
    update: {},
    create: {
      name: "CLT Admin",
      email: "admin@cyberlinkict.com",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  await prisma.plan.createMany({
    data: [
      {
        name: "Fiber 25Mbps",
        description: "Home fiber internet",
        price: 999,
        billingType: "POSTPAID",
        speedMbps: 25,
      },
      {
        name: "Fiber 50Mbps",
        description: "Home fiber internet",
        price: 1499,
        billingType: "POSTPAID",
        speedMbps: 50,
      },
      {
        name: "Prepaid Load 7 Days",
        description: "7-day prepaid data package",
        price: 300,
        billingType: "PREPAID",
        dataLimitGb: 20,
      },
    ],
    skipDuplicates: true,
  });

  console.log("Seed complete. Admin login: admin@cyberlinkict.com / changeme123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
