import { execSync } from "node:child_process";

export default function setup(): void {
  try {
    process.loadEnvFile();
  } catch {
    // no .env — assume the environment (e.g. CI) already provides real vars
  }

  const databaseUrl =
    process.env.TEST_DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/shortest_url_test?schema=public";

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "inherit",
  });
}
