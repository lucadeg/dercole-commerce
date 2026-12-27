import type {ExecArgs} from "@medusajs/framework/types"
import {connection,table,skus} from "../lib/artwork-content"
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
  for(const artwork of Object.keys(skus))await trx(table).insert({artwork,content:{reviews:[]},suggestions:{}}).onConflict("artwork").ignore()
 })
}
