import {authenticate,defineMiddlewares} from "@medusajs/framework/http"
export default defineMiddlewares({routes:[{
 matcher:"/store/artwork-reviews",
 methods:["GET","POST"],
 middlewares:[authenticate("customer",["session","bearer"])]
},{
 matcher:"/webhooks/shopify-orders",methods:["POST"],bodyParser:{preserveRawBody:true,sizeLimit:"1mb"}
}]})
