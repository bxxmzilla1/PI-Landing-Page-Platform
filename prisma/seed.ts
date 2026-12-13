import { PrismaClient } from "@prisma/client";
import { encrypt, newWebhookSecret } from "../lib/crypto";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.settings.findUnique({ where: { id: 1 } });
  if (existing) {
    if (!existing.webhookSecret) {
      await prisma.settings.update({ where: { id: 1 }, data: { webhookSecret: encrypt(newWebhookSecret()) } });
      console.log("Settings row exists. Added a webhook secret.");
    } else {
      console.log("Settings row already exists. Nothing to do.");
    }
    return;
  }
  await prisma.settings.create({
    data: { id: 1, brandName: "Your Brand", themeId: "blue", webhookSecret: encrypt(newWebhookSecret()) },
  });
  console.log("Created Settings row.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
