import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

async function main() {
  const dbUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL;

  if (!dbUrl) {
    console.log("[db-setup] DATABASE_URL not set; skipping DB push & seed.");
    return;
  }

  const env = { ...process.env, DATABASE_URL: dbUrl };
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });

  try {
    console.log("[db-setup] Checking pgvector extension...");
    await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector;`);
    console.log("[db-setup] pgvector extension ready.");
  } catch (err) {
    console.warn(
      "[db-setup] Warning: could not create vector extension:",
      err instanceof Error ? err.message : err
    );
  } finally {
    await prisma.$disconnect();
  }

  console.log("[db-setup] Pushing Prisma schema...");
  execSync("npx prisma db push --accept-data-loss", {
    stdio: "inherit",
    env,
  });

  console.log("[db-setup] Seeding database...");
  execSync("npx tsx prisma/seed.ts", {
    stdio: "inherit",
    env,
  });
  console.log("[db-setup] Database setup complete.");
}

main().catch((err) => {
  console.error("[db-setup] Failed:", err);
  process.exit(1);
});
