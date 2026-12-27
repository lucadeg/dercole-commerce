import type {ExecArgs} from "@medusajs/framework/types"
import {Modules} from "@medusajs/framework/utils"
export default async function seed({container}:ExecArgs){
 const db=new URL(process.env.DATABASE_URL||"postgres://invalid.invalid")
 if(process.env.MEDUSA_RUNTIME_PROFILE!=="isolated-qa"||db.hostname!=="127.0.0.1"||db.pathname!=="/dercole_qa")throw Error("QA database only")
 const customer=(await container.resolve(Modules.CUSTOMER).listCustomers({email:"qa@example.invalid"}))[0]
 if(!customer)throw Error("Missing QA customer")
 await container.resolve(Modules.ORDER).createOrders({
  customer_id:customer.id,email:"qa@example.invalid",currency_code:"eur",status:"completed",no_notification:true,
  items:[{title:"QA review fixture A",variant_sku:"DE-Q-1690",quantity:1,unit_price:0},{title:"QA review fixture B",variant_sku:"DE-Q-1855",quantity:1,unit_price:0}]
 })
}
