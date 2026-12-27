import type {ExecArgs} from "@medusajs/framework/types"
import {connection,table,skus} from "../lib/artwork-content"
import {reviewTable} from "../lib/artwork-reviews"
export default async function setup({container}:ExecArgs){
 const db=connection(container)
 await db.transaction(async trx=>{
  if(!await trx.schema.hasTable(table))await trx.schema.createTable(table,t=>{
    t.string("artwork").primary()
    t.jsonb("content").notNullable()
    t.jsonb("suggestions").notNullable()
    t.integer("revision").notNullable().defaultTo(0)
    t.string("updated_by").nullable()
    t.timestamp("updated_at").nullable()
  })
  if(!await trx.schema.hasTable(reviewTable))await trx.schema.createTable(reviewTable,t=>{
    t.uuid("id").primary()
    t.string("customer_id").notNullable()
    t.string("order_id").notNullable()
    t.string("artwork").notNullable().references("artwork").inTable(table)
    t.jsonb("review").notNullable()
    t.string("status").notNullable()
    t.timestamp("created_at").notNullable().defaultTo(trx.fn.now())
    t.timestamp("moderated_at").nullable()
    t.unique(["customer_id","artwork"])
    t.index(["status","created_at"])
  })
  for(const artwork of Object.keys(skus))await trx(table).insert({artwork,content:{reviews:[]},suggestions:{}}).onConflict("artwork").ignore()
 })
}
