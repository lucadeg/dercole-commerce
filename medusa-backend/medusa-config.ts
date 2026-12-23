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
const databaseUrl = required("DATABASE_URL");
const isolatedQa = process.env.MEDUSA_RUNTIME_PROFILE === "isolated-qa";
const production = process.env.NODE_ENV === "production" && !isolatedQa;
if (isolatedQa) {
  const local = (url: string) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  if (!local(databaseUrl) || [storeCors, adminCors, authCors].some(v => v.split(",").some(x => !local(x.trim())))) {
    throw new Error("Isolated QA is loopback-only");
  }
}
const redisUrl = production ? required("REDIS_URL") : process.env.REDIS_URL;
if (redisUrl && !/^rediss?:\/\//.test(redisUrl)) throw new Error("Invalid Redis scheme");
const stripeMode = process.env.STRIPE_MODE || "disabled";
if (!["disabled", "test"].includes(stripeMode)) throw new Error("Unqualified Stripe mode");
const modules: {resolve:string;options:Record<string,unknown>}[] = stripeMode === "test" ? [{
  resolve: "@medusajs/medusa/payment",
  options: {
    providers: [{
      resolve: "@medusajs/medusa/payment-stripe",
      id: "stripe",
      options: {
        apiKey: (() => { const key = required("STRIPE_SECRET_KEY"); if (!key.startsWith("sk_test_")) throw new Error("Stripe test key required"); return key; })(),
        webhookSecret: (() => { const key = required("STRIPE_WEBHOOK_SECRET"); if (!key.startsWith("whsec_")) throw new Error("Stripe webhook signing secret required"); return key; })(),
        capture: false
      }
    }]
  }
}] : [];
if (redisUrl) modules.push(
  {resolve:"@medusajs/medusa/caching",options:{providers:[{resolve:"@medusajs/caching-redis",id:"redis",is_default:true,options:{redisUrl}}]}},
  {resolve:"@medusajs/medusa/event-bus-redis",options:{redisUrl}},
  {resolve:"@medusajs/medusa/workflow-engine-redis",options:{redis:{redisUrl}}},
  {resolve:"@medusajs/medusa/locking",options:{providers:[{resolve:"@medusajs/locking-redis",id:"redis",is_default:true,options:{redisUrl}}]}}
);
module.exports = defineConfig({
  modules,
  admin:{disable:isolatedQa},
  projectConfig: {
    databaseUrl,
    redisUrl,
    http: {
      storeCors, adminCors, authCors,
      jwtSecret: secret("JWT_SECRET"),
      cookieSecret: secret("COOKIE_SECRET")
    }
  }
});
