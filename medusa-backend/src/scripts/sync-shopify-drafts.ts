import type {ExecArgs} from "@medusajs/framework/types";
import {Modules} from "@medusajs/framework/utils";
import {readFile} from "node:fs/promises";
import {mirror} from "../lib/inventory-mirror";

export default async function syncShopifyDrafts({container}:ExecArgs) {
  const {SHOPIFY_MAPPING_PATH:path,SHOPIFY_ADMIN_TOKEN:token,SHOPIFY_MIRROR_MODE:mode="preview",MEDUSA_RUNTIME_PROFILE:profile}=process.env;
  if(profile==="isolated-qa"||!path||!token||!["preview","apply"].includes(mode))throw Error("Merchant inventory configuration required");
  let config;
  try{config=JSON.parse(await readFile(path,"utf8"))}catch{throw Error("Cannot read merchant inventory mapping")}
  const result=await mirror(container.resolve(Modules.INVENTORY),config,token,mode==="apply");
  console.log(JSON.stringify(result));
}
