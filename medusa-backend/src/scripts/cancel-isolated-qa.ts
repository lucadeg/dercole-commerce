import { availability } from "../lib/inventory-mirror";
import type { ExecArgs } from "@medusajs/framework/types";
import { Modules } from "@medusajs/framework/utils";
import { cancelOrderWorkflow } from "@medusajs/medusa/core-flows";
import assert from "node:assert/strict";

export default async function cancelFixture({container}:ExecArgs) {
  const db=new URL(process.env.DATABASE_URL || "postgres://invalid.invalid");
  const orderId=process.env.QA_ORDER_ID;
  if(process.env.MEDUSA_RUNTIME_PROFILE!=="isolated-qa" || db.hostname!=="127.0.0.1" || db.pathname!=="/dercole_qa" || !orderId) throw new Error("QA database only");
  const orders=container.resolve(Modules.ORDER);
  const inventory=container.resolve(Modules.INVENTORY);
  const order=await orders.retrieveOrder(orderId,{relations:["items"]});
  assert.equal(order.email,"qa@example.invalid");
  assert.equal(order.items?.length,1);
  assert.equal(order.items?.[0].variant_sku,"QA-UNIQUE");
  const line=order.items![0].id;
  const reservations=()=>inventory.listReservationItems({line_item_id:[line]});
  const held=await reservations();
  assert.equal(held.length,1);
  assert.equal(Number(held[0].quantity),1);
  assert.equal(await availability(inventory,"QA-UNIQUE",held[0].location_id),0);
  await cancelOrderWorkflow(container).run({input:{order_id:orderId}});
  assert.equal((await orders.retrieveOrder(orderId)).status,"canceled");
  assert.equal((await reservations()).length,0);
  assert.equal(await availability(inventory,"QA-UNIQUE",held[0].location_id),1);
}
