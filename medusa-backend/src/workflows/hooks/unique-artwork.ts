import { addToCartWorkflow, updateLineItemInCartWorkflow, completeCartWorkflow } from "@medusajs/medusa/core-flows";
import { MedusaError, Modules } from "@medusajs/framework/utils";
import type { MedusaContainer } from "@medusajs/framework/types";

import {skus} from "../../lib/artwork-content";
const archived = new Set<string>(Object.values(skus));
type Line = { variant_id?: string | null; quantity?: unknown; id?: string };
function reject(): never {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, "Unique artwork requires one tracked, non-backorderable variant per cart");
}
async function validate(lines: Line[], container: MedusaContainer) {
  const ids = new Set<string>();
  for (const line of lines) {
    if (!line.variant_id || (line.quantity !== 1 && line.quantity !== "1") || ids.has(line.variant_id)) reject();
    ids.add(line.variant_id);
  }
  if (!ids.size) return;
  const variants = await container.resolve(Modules.PRODUCT).listProductVariants({id:[...ids]});
  if (variants.length !== ids.size || variants.some(v => archived.has(v.sku || "") || v.manage_inventory !== true || v.allow_backorder !== false)) reject();
}

// Validate, do not mutate cart snapshots or totals. Native inventory still owns
// reservation concurrency and stock checks; the merchant must seed stock one.
addToCartWorkflow.hooks.validate(async ({input,cart},{container}) => {
  await validate([...(cart.items ?? []), ...(input.items ?? [])],container);
});
updateLineItemInCartWorkflow.hooks.validate(async ({input,cart},{container}) => {
  const items: Line[] = cart.items ?? [];
  if (!items.some(item=>item.id===input.item_id)) reject();
  await validate(items.map(item=>item.id===input.item_id?{...item,...input.update}:item),container);
});
completeCartWorkflow.hooks.validate(async ({cart},{container})=>{
  if(!Array.isArray(cart.items)||!cart.items.length) reject();
  await validate(cart.items,container);
});
