import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrations need Neon's direct address; the app itself uses the pooled one.
  datasource: { url: (process.env.DATABASE_URL ?? "").replace("-pooler.", ".") },
});
