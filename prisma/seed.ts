import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await prisma.announcement.upsert({
    where: { id: "teardown-001" },
    update: {
      message: "Teardown #001 is live. bzzt!",
      startsAt: new Date("2026-12-01T00:00:00.000Z"),
      endsAt: new Date("2027-01-01T00:00:00.000Z"),
    },
    create: {
      id: "teardown-001",
      message: "Teardown #001 is live. bzzt!",
      startsAt: new Date("2026-12-01T00:00:00.000Z"),
      endsAt: new Date("2027-01-01T00:00:00.000Z"),
    },
  });

  console.log("Seeded announcement: Teardown #001 is live. bzzt!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
