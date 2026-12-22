import { loadEnv, defineConfig } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

function required(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) throw new Error("Missing required configuration: " + name);
  return value;
}
function secret(name: string): string {
  const value = required(name);
  if (value.length < 32) throw new Error("Secret must be at least 32 characters: " + name);
  return value;
}
const storeCors = required("STORE_CORS");
const adminCors = required("ADMIN_CORS");
const authCors = required("AUTH_CORS");
for (const value of [storeCors, adminCors, authCors]) {
  if (value.includes("*")) throw new Error("Wildcard CORS is not permitted");
}
module.exports = defineConfig({
  projectConfig: {
    databaseUrl: required("DATABASE_URL"),
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors, adminCors, authCors,
      jwtSecret: secret("JWT_SECRET"),
      cookieSecret: secret("COOKIE_SECRET")
    }
  }
});
