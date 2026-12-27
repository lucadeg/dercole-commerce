import { writeFile } from "node:fs/promises";
import type { ExecArgs } from "@medusajs/framework/types";
import { Modules, ContainerRegistrationKeys, ProductStatus } from "@medusajs/framework/utils";
import { createRegionsWorkflow, createTaxRegionsWorkflow, createSalesChannelsWorkflow, createStockLocationsWorkflow,
  createShippingProfilesWorkflow, createShippingOptionsWorkflow, linkSalesChannelsToStockLocationWorkflow,
  createApiKeysWorkflow, linkSalesChannelsToApiKeyWorkflow, createProductsWorkflow,
  createInventoryLevelsWorkflow, updateStoresWorkflow } from "@medusajs/medusa/core-flows";

export default async function seed({container}:ExecArgs) {
  // Synthetic inventory only in a dedicated local test DB; never seed a real store.
  const db=new URL(process.env.DATABASE_URL || "postgres://invalid.invalid");
  if(process.env.MEDUSA_RUNTIME_PROFILE!=="isolated-qa"||!["localhost","127.0.0.1"].includes(db.hostname)||db.pathname!=="/dercole_qa"||!process.env.QA_EXPORT_PATH)throw new Error("QA database only");
  if(process.env.QA_EDITOR_PASSWORD){
    const email="editor@example.invalid"
    const user=await container.resolve(Modules.USER).createUsers({email})
    const auth=container.resolve(Modules.AUTH)
    const result=await auth.register("emailpass",{body:{email,password:process.env.QA_EDITOR_PASSWORD}})
    if(!result.authIdentity)throw Error("Isolated editor setup failed")
    await auth.updateAuthIdentities({id:result.authIdentity.id,app_metadata:{user_id:user.id}})
  }
  const link=container.resolve(ContainerRegistrationKeys.LINK);
  const query=container.resolve(ContainerRegistrationKeys.QUERY);
  const store=(await container.resolve(Modules.STORE).listStores())[0];
  const channel=(await createSalesChannelsWorkflow(container).run({input:{salesChannelsData:[{name:"QA only"}]}})).result[0];
  const region=(await createRegionsWorkflow(container).run({input:{regions:[{name:"QA region",currency_code:"eur",countries:["it"],payment_providers:["pp_system_default"]}]}})).result[0];
  await createTaxRegionsWorkflow(container).run({input:[{country_code:"it",provider_id:"tp_system"}]});
  const location=(await createStockLocationsWorkflow(container).run({input:{locations:[{name:"QA warehouse",address:{address_1:"QA address",city:"QA city",country_code:"IT"}}]}})).result[0];
  await updateStoresWorkflow(container).run({input:{selector:{id:store.id},update:{default_sales_channel_id:channel.id,default_location_id:location.id,supported_currencies:[{currency_code:"eur",is_default:true}]}}});
  await link.create({[Modules.STOCK_LOCATION]:{stock_location_id:location.id},[Modules.FULFILLMENT]:{fulfillment_provider_id:"manual_manual"}});
  const profile=(await createShippingProfilesWorkflow(container).run({input:{data:[{name:"QA shipping profile",type:"default"}]}})).result[0];
  const set=await container.resolve(Modules.FULFILLMENT).createFulfillmentSets({name:"QA fulfillment",type:"shipping",service_zones:[{name:"QA Italy",geo_zones:[{type:"country",country_code:"it"}]}]});
  await link.create({[Modules.STOCK_LOCATION]:{stock_location_id:location.id},[Modules.FULFILLMENT]:{fulfillment_set_id:set.id}});
  await createShippingOptionsWorkflow(container).run({input:[{name:"QA shipping (no dispatch)",price_type:"flat",provider_id:"manual_manual",service_zone_id:set.service_zones[0].id,shipping_profile_id:profile.id,type:{label:"QA",description:"QA only",code:"qa"},prices:[{currency_code:"eur",amount:5},{region_id:region.id,amount:5}],rules:[{attribute:"enabled_in_store",operator:"eq",value:"true"},{attribute:"is_return",operator:"eq",value:"false"}]}]});
  await linkSalesChannelsToStockLocationWorkflow(container).run({input:{id:location.id,add:[channel.id]}});
  const key=(await createApiKeysWorkflow(container).run({input:{api_keys:[{title:"QA key",type:"publishable",created_by:""}]}})).result[0];
  await linkSalesChannelsToApiKeyWorkflow(container).run({input:{id:key.id,add:[channel.id]}});
  const product=(await createProductsWorkflow(container).run({input:{products:[{title:"QA synthetic artwork",handle:"qa-synthetic-artwork",status:ProductStatus.PUBLISHED,shipping_profile_id:profile.id,sales_channels:[{id:channel.id}],options:[{title:"Artwork",values:["Unique"]}],variants:[{title:"Unique",sku:"QA-UNIQUE",manage_inventory:true,allow_backorder:false,options:{Artwork:"Unique"},prices:[{currency_code:"eur",amount:100}]}]}]}})).result[0];
  const inventory=await query.graph({entity:"inventory_item",fields:["id","sku"],filters:{sku:"QA-UNIQUE"}});
  if(inventory.data.length!==1||!product.variants?.[0]?.id)throw new Error("QA inventory identity missing");
  await createInventoryLevelsWorkflow(container).run({input:{inventory_levels:[{inventory_item_id:inventory.data[0].id,location_id:location.id,stocked_quantity:1}]}});
  await writeFile(process.env.QA_EXPORT_PATH,JSON.stringify({provider:"medusa",medusa:{baseUrl:"http://127.0.0.1:19001",publishableKey:key.token,regionId:region.id,salesChannelId:channel.id,manualPayments:true,variants:{q1:product.variants[0].id}}}),{mode:0o600});
}
