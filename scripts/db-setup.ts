import { execSync } from "child_process";
import { PrismaClient } from "@prisma/client";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL not set; skipping DB push & seed during build.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    console.log("Ensuring pgvector extension exists...");
    await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector;`);
  } catch (err) {
    console.warn(
      "Could not auto-create vector extension (may already exist or require dashboard toggle):",
      err instanceof Error ? err.message : err
    );
  } finally {
    await prisma.$disconnect();
  }

  console.log("Pushing Prisma schema to database...");
  execSync("npx prisma db push --accept-data-loss", { stdio: "inherit" });

  console.log("Seeding database (idempotent)...");
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
}

main().catch((err) => {
  console.error("Vercel DB setup failed:", err);
  process.exit(1);
});
