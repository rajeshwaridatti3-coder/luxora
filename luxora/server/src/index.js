import dotenv from "dotenv";
dotenv.config({ path: process.env.ENV_FILE || "../.env" });
import express from "express";
import { randomUUID } from "node:crypto";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { db, signToken, hashPassword, verifyPassword, auth, admin, asyncHandler, addressSchema, fail } from "./lib.js";

if(!process.env.JWT_ACCESS_SECRET || (process.env.NODE_ENV==="production" && process.env.JWT_ACCESS_SECRET.length<32))throw new Error("JWT_ACCESS_SECRET must be configured with at least 32 characters.");
const app=express();
app.set("trust proxy", 1);
app.use(helmet({contentSecurityPolicy:{directives:{"default-src":["'self'"],"img-src":["'self'","data:","https://images.unsplash.com"],"style-src":["'self'","'unsafe-inline'","https://fonts.googleapis.com"],"script-src":["'self'"],"font-src":["'self'","data:","https://fonts.gstatic.com"]}}}));
app.use(cors({origin:(process.env.CLIENT_URL||"http://localhost:5173").split(","),credentials:true}));
app.use(express.json({limit:"1mb"}));
app.use((req,res,next)=>{req.id=randomUUID();res.setHeader("X-Request-ID",req.id);next();});
app.use("/api",rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false}));
app.get("/health",(req,res)=>res.json({status:"ok",service:"luxora-api",time:new Date().toISOString()}));
const api=express.Router();

api.post("/auth/register",asyncHandler(async(req,res)=>{
 const data=z.object({name:z.string().min(2).max(80),email:z.string().email(),password:z.string().min(10)}).parse(req.body);
 const exists=await db.user.findUnique({where:{email:data.email.toLowerCase()}});
 if(exists)return fail(res,409,"EMAIL_TAKEN","An account with this email already exists.");
 const user=await db.user.create({data:{name:data.name,email:data.email.toLowerCase(),passwordHash:await hashPassword(data.password),cart:{create:{}}},select:{id:true,name:true,email:true,role:true}});
 res.status(201).json({user,token:signToken(user)});
}));
api.post("/auth/login",asyncHandler(async(req,res)=>{
 const data=z.object({email:z.string().email(),password:z.string().min(1)}).parse(req.body);
 const user=await db.user.findUnique({where:{email:data.email.toLowerCase()}});
 if(!user||!(await verifyPassword(data.password,user.passwordHash)))return fail(res,401,"BAD_CREDENTIALS","Email or password is incorrect.");
 res.json({user:{id:user.id,name:user.name,email:user.email,role:user.role},token:signToken(user)});
}));
api.get("/auth/me",auth(),asyncHandler(async(req,res)=>{
 const user=await db.user.findUnique({where:{id:req.user.sub},select:{id:true,name:true,email:true,role:true,phone:true}});
 res.json({user});
}));
api.get("/categories",asyncHandler(async(req,res)=>res.json(await db.category.findMany({orderBy:{name:"asc"}}))));
api.post("/gift-vouchers",auth(),asyncHandler(async(req,res)=>{
 const data=z.object({amountPaise:z.number().int().min(50000).max(5000000),recipientName:z.string().min(2).max(80),recipientEmail:z.string().email(),message:z.string().max(240).optional()}).parse(req.body);
 const voucher=await db.giftVoucher.create({data:{...data,code:`LUX-${randomUUID().replaceAll("-","").slice(0,12).toUpperCase()}`,purchaserId:req.user.sub}});
 res.status(201).json({voucher,demo:true,message:"Demo voucher created. No real payment was taken."});
}));
api.get("/gift-vouchers",auth(),asyncHandler(async(req,res)=>res.json({vouchers:await db.giftVoucher.findMany({where:{purchaserId:req.user.sub},orderBy:{createdAt:"desc"}})})));
api.get("/products",asyncHandler(async(req,res)=>{
 const {q,category,sort="newest",page="1",limit="12",featured,priceMin,priceMax,size,color,inStock}=req.query;
 const p=Math.max(1,Number(page)||1), take=Math.min(40,Math.max(1,Number(limit)||12));
 const variantWhere={};
 if(size)variantWhere.size=String(size);
 if(color)variantWhere.color=String(color);
 if(inStock==="true")variantWhere.stock={gt:0};
 const where={active:true,...(q?{OR:[{name:{contains:String(q),mode:"insensitive"}},{description:{contains:String(q),mode:"insensitive"}}]}:{}),...(category?{category:{slug:String(category)}}:{}),...(featured==="true"?{featured:true}:{}),...(priceMin||priceMax?{pricePaise:{...(priceMin?{gte:Math.max(0,Math.round(Number(priceMin)*100))}:{}),...(priceMax?{lte:Math.max(0,Math.round(Number(priceMax)*100))}:{})}}:{}),...(Object.keys(variantWhere).length?{variants:{some:variantWhere}}:{})};
 const orderBy=sort==="price-asc"?{pricePaise:"asc"}:sort==="price-desc"?{pricePaise:"desc"}:sort==="name"?{name:"asc"}:{createdAt:"desc"};
 const [items,total]=await Promise.all([db.product.findMany({where,orderBy,skip:(p-1)*take,take,include:{category:true,variants:true}}),db.product.count({where})]);
 res.json({items,total,page:p,pages:Math.ceil(total/take)});
}));
api.get("/products/:slug",asyncHandler(async(req,res)=>{
 const item=await db.product.findFirst({where:{slug:req.params.slug,active:true},include:{category:true,variants:true}});
 if(!item)return fail(res,404,"NOT_FOUND","Product not found.");
 res.json({product:item});
}));
api.get("/cart",auth(),asyncHandler(async(req,res)=>{
 const cart=await db.cart.upsert({where:{userId:req.user.sub},update:{},create:{userId:req.user.sub},include:{items:{include:{variant:{include:{product:true}}}}}});
 res.json({cart});
}));
api.post("/cart/items",auth(),asyncHandler(async(req,res)=>{
 const data=z.object({variantId:z.string(),quantity:z.number().int().min(1).max(10)}).parse(req.body);
 const variant=await db.productVariant.findUnique({where:{id:data.variantId},include:{product:true}});
 if(!variant||!variant.product.active)return fail(res,404,"VARIANT_NOT_FOUND","This option is no longer available.");
 if(variant.stock<data.quantity)return fail(res,409,"OUT_OF_STOCK","Not enough stock is available.");
 const cart=await db.cart.upsert({where:{userId:req.user.sub},update:{},create:{userId:req.user.sub}});
 const existing=await db.cartItem.findUnique({where:{cartId_variantId:{cartId:cart.id,variantId:data.variantId}}});
 const qty=(existing?.quantity||0)+data.quantity;
 if(qty>variant.stock)return fail(res,409,"OUT_OF_STOCK","Your cart quantity exceeds available stock.");
 const item=await db.cartItem.upsert({where:{cartId_variantId:{cartId:cart.id,variantId:data.variantId}},update:{quantity:qty},create:{cartId:cart.id,variantId:data.variantId,quantity:qty}});
 res.status(201).json({item});
}));
api.patch("/cart/items/:id",auth(),asyncHandler(async(req,res)=>{
 const quantity=z.number().int().min(0).max(10).parse(req.body.quantity);
 const item=await db.cartItem.findFirst({where:{id:req.params.id,cart:{userId:req.user.sub}},include:{variant:true}});
 if(!item)return fail(res,404,"NOT_FOUND","Cart item not found.");
 if(quantity===0)await db.cartItem.delete({where:{id:item.id}});
 else {if(quantity>item.variant.stock)return fail(res,409,"OUT_OF_STOCK","Requested quantity is not available.");await db.cartItem.update({where:{id:item.id},data:{quantity}});}
 res.json({ok:true});
}));
api.delete("/cart/items/:id",auth(),asyncHandler(async(req,res)=>{
 await db.cartItem.deleteMany({where:{id:req.params.id,cart:{userId:req.user.sub}}});res.json({ok:true});
}));
api.post("/coupons/validate",auth(),asyncHandler(async(req,res)=>{
 const code=String(req.body.code||"").trim().toUpperCase();
 const coupon=await db.coupon.findUnique({where:{code}});
 const cart=await db.cart.findUnique({where:{userId:req.user.sub},include:{items:{include:{variant:{include:{product:true}}}}}});
 const subtotal=(cart?.items||[]).reduce((s,i)=>s+i.variant.product.pricePaise*i.quantity,0);
 const now=new Date();
 if(!coupon||!coupon.active||(coupon.startsAt&&coupon.startsAt>now)||(coupon.endsAt&&coupon.endsAt<now)||(coupon.usageLimit!==null&&coupon.usageCount>=coupon.usageLimit)||subtotal<coupon.minSubtotalPaise)return fail(res,400,"INVALID_COUPON","This coupon is invalid or does not meet its conditions.");
 const discount=Math.min(coupon.type==="PERCENT"?Math.floor(subtotal*coupon.value/100):coupon.value,coupon.maxDiscountPaise??Infinity);
 res.json({code,discountPaise:discount,subtotalPaise:subtotal});
}));
api.post("/checkout",auth(),asyncHandler(async(req,res)=>{
 const data=z.object({address:addressSchema,couponCode:z.string().optional(),method:z.enum(["UPI","CARD","COD"]),idempotencyKey:z.string().min(12).max(100),demoOutcome:z.enum(["success","decline"]).optional()}).parse(req.body);
 const previous=await db.order.findUnique({where:{idempotencyKey:data.idempotencyKey},include:{items:true,payment:true}});
 if(previous){
   if(previous.userId!==req.user.sub)return fail(res,409,"IDEMPOTENCY_KEY_REUSED","This checkout key has already been used.");
   return res.json({order:previous,replayed:true});
 }
 const runCheckout=()=>db.$transaction(async tx=>{
   const cart=await tx.cart.findUnique({where:{userId:req.user.sub},include:{items:{include:{variant:{include:{product:true}}}}}});
   if(!cart?.items.length)throw Object.assign(new Error("Your cart is empty."),{status:400,code:"EMPTY_CART"});
   const subtotal=cart.items.reduce((s,i)=>s+i.variant.product.pricePaise*i.quantity,0);
   let discount=0,coupon=null;
   if(data.couponCode){
     coupon=await tx.coupon.findUnique({where:{code:data.couponCode.toUpperCase()}});
     const now=new Date();
     if(!coupon||!coupon.active||(coupon.startsAt&&coupon.startsAt>now)||(coupon.endsAt&&coupon.endsAt<now)||(coupon.usageLimit!==null&&coupon.usageCount>=coupon.usageLimit)||subtotal<coupon.minSubtotalPaise)throw Object.assign(new Error("Coupon is invalid or expired."),{status:400,code:"INVALID_COUPON"});
     discount=Math.min(coupon.type==="PERCENT"?Math.floor(subtotal*coupon.value/100):coupon.value,coupon.maxDiscountPaise??Number.MAX_SAFE_INTEGER);
   }
   const shipping=subtotal-discount>=499900?0:9900;
   const total=subtotal-discount+shipping;
   if(data.method!=="COD"&&data.demoOutcome==="decline")throw Object.assign(new Error("Demo payment was declined. Your cart and inventory have not changed."),{status:402,code:"PAYMENT_DECLINED"});
   const order=await tx.order.create({data:{orderNumber:`LX-${randomUUID().toUpperCase()}`,idempotencyKey:data.idempotencyKey,userId:req.user.sub,subtotalPaise:subtotal,discountPaise:discount,shippingPaise:shipping,totalPaise:total,couponCode:coupon?.code,addressSnapshot:data.address,status:data.method==="COD"?"PENDING":"CONFIRMED"}});
   for(const item of cart.items){
     const changed=await tx.productVariant.updateMany({where:{id:item.variantId,stock:{gte:item.quantity}},data:{stock:{decrement:item.quantity}}});
     if(changed.count!==1)throw Object.assign(new Error(`${item.variant.product.name} is no longer available in the requested quantity.`),{status:409,code:"STOCK_CONFLICT"});
     await tx.orderItem.create({data:{orderId:order.id,productName:item.variant.product.name,imageUrl:item.variant.product.imageUrl,sku:item.variant.sku,size:item.variant.size,color:item.variant.color,unitPricePaise:item.variant.product.pricePaise,quantity:item.quantity}});
     await tx.inventoryMovement.create({data:{variantId:item.variantId,delta:-item.quantity,reason:"CUSTOMER_ORDER",orderId:order.id}});
   }
   await tx.payment.create({data:{orderId:order.id,method:data.method,status:data.method==="COD"?"PENDING":"PAID",reference:data.method==="COD"?null:`MOCK-${order.orderNumber}`}});
   if(coupon)await tx.coupon.update({where:{id:coupon.id},data:{usageCount:{increment:1}}});
   await tx.cartItem.deleteMany({where:{cartId:cart.id}});
   return tx.order.findUnique({where:{id:order.id},include:{items:true,payment:true}});
 },{isolationLevel:"Serializable"});
 let result;
 for(let attempt=0;attempt<3;attempt++){
   if(attempt>0){
     const retryReplay=await db.order.findUnique({where:{idempotencyKey:data.idempotencyKey},include:{items:true,payment:true}});
     if(retryReplay?.userId===req.user.sub)return res.json({order:retryReplay,replayed:true});
     if(retryReplay)return fail(res,409,"IDEMPOTENCY_KEY_REUSED","This checkout key has already been used.");
   }
   try{result=await runCheckout();break;}
   catch(error){
     if(error.code==="P2034" && attempt<2)continue;
     if(error.code==="P2002"){
       const replay=await db.order.findUnique({where:{idempotencyKey:data.idempotencyKey},include:{items:true,payment:true}});
       if(replay?.userId===req.user.sub)return res.json({order:replay,replayed:true});
       if(replay)return fail(res,409,"IDEMPOTENCY_KEY_REUSED","This checkout key has already been used.");
     }
     throw error;
   }
 }
 res.status(201).json({order:result,replayed:false});
}));
async function attachOrderProductImages(orders){
 const list=Array.isArray(orders)?orders:[orders];
 const skus=[...new Set(list.flatMap(o=>o.items.map(i=>i.sku)))];
 const variants=skus.length?await db.productVariant.findMany({where:{sku:{in:skus}},include:{product:{select:{imageUrl:true}}}}):[];
 const imageBySku=new Map(variants.map(v=>[v.sku,v.product.imageUrl]));
 return Array.isArray(orders)?list.map(o=>({...o,items:o.items.map(i=>({...i,imageUrl:i.imageUrl||imageBySku.get(i.sku)||null}))})):{...orders,items:orders.items.map(i=>({...i,imageUrl:i.imageUrl||imageBySku.get(i.sku)||null}))};
}
api.get("/orders",auth(),asyncHandler(async(req,res)=>{
 const where=req.user.role==="ADMIN"?{}:{userId:req.user.sub};
 const orders=await db.order.findMany({where,orderBy:{createdAt:"desc"},include:{items:true,payment:true,user:{select:{name:true,email:true}}}});
 res.json({orders:await attachOrderProductImages(orders)});
}));
api.get("/orders/:id",auth(),asyncHandler(async(req,res)=>{
 const order=await db.order.findFirst({where:{id:req.params.id,...(req.user.role==="ADMIN"?{}:{userId:req.user.sub})},include:{items:true,payment:true}});
 if(!order)return fail(res,404,"NOT_FOUND","Order not found.");res.json({order:await attachOrderProductImages(order)});
}));
api.get("/admin/overview",auth(),admin,asyncHandler(async(req,res)=>{
 const [orders,customers,products,revenue]=await Promise.all([db.order.count(),db.user.count({where:{role:"CUSTOMER"}}),db.product.count({where:{active:true}}),db.order.aggregate({where:{status:{not:"CANCELLED"},payment:{is:{status:"PAID"}}},_sum:{totalPaise:true}})]);
 res.json({orders,customers,products,revenuePaise:revenue._sum.totalPaise||0});
}));
api.get("/admin/products",auth(),admin,asyncHandler(async(req,res)=>res.json({items:await db.product.findMany({include:{category:true,variants:true},orderBy:{createdAt:"desc"}})})));
api.post("/admin/products",auth(),admin,asyncHandler(async(req,res)=>{
 const d=z.object({name:z.string().min(2),slug:z.string().min(2).regex(/^[a-z0-9-]+$/),description:z.string().min(10),pricePaise:z.number().int().positive(),compareAtPaise:z.number().int().positive().optional(),imageUrl:z.string().url(),categoryId:z.string(),featured:z.boolean().default(false),variants:z.array(z.object({sku:z.string().min(3),size:z.string(),color:z.string(),stock:z.number().int().min(0)})).min(1)}).parse(req.body);
 const {variants,...product}=d;const created=await db.product.create({data:{...product,variants:{create:variants}}});res.status(201).json({product:created});
}));
api.patch("/admin/products/:id",auth(),admin,asyncHandler(async(req,res)=>{
 const d=z.object({name:z.string().min(2).optional(),slug:z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),description:z.string().min(10).optional(),pricePaise:z.number().int().positive().optional(),compareAtPaise:z.number().int().positive().nullable().optional(),imageUrl:z.string().url().optional(),featured:z.boolean().optional(),active:z.boolean().optional(),categoryId:z.string().optional()}).parse(req.body);
 const product=await db.product.update({where:{id:req.params.id},data:d});res.json({product});
}));
api.put("/admin/products/:id/variants",auth(),admin,asyncHandler(async(req,res)=>{
 const variants=z.array(z.object({id:z.string().optional(),sku:z.string().min(3),size:z.string().min(1),color:z.string().min(1),stock:z.number().int().min(0).max(100000)})).min(1).parse(req.body.variants);
 const product=await db.product.findUnique({where:{id:req.params.id},include:{variants:true}});
 if(!product)return fail(res,404,"NOT_FOUND","Product not found.");
 const result=await db.$transaction(async tx=>{
   const keepIds=variants.map(v=>v.id).filter(Boolean);
   const removed=product.variants.filter(v=>!keepIds.includes(v.id));
   if(removed.length){
     const [used,movements]=await Promise.all([tx.cartItem.count({where:{variantId:{in:removed.map(v=>v.id)}}}),tx.inventoryMovement.count({where:{variantId:{in:removed.map(v=>v.id)}}})]);
     if(used||movements)throw Object.assign(new Error("Variants with cart references or inventory history cannot be deleted. Deactivate the product or keep the variant instead."),{status:409,code:"VARIANT_IN_USE"});
     await tx.productVariant.deleteMany({where:{id:{in:removed.map(v=>v.id)}}});
   }
   for(const v of variants){
     if(v.id){
       const old=product.variants.find(x=>x.id===v.id);
       if(!old)throw Object.assign(new Error("A variant does not belong to this product."),{status:400,code:"INVALID_VARIANT"});
       const delta=v.stock-old.stock;
       await tx.productVariant.update({where:{id:v.id},data:{sku:v.sku,size:v.size,color:v.color,stock:v.stock}});
       if(delta)await tx.inventoryMovement.create({data:{variantId:v.id,delta,reason:"ADMIN_VARIANT_EDIT"}});
     }else{
       const created=await tx.productVariant.create({data:{productId:product.id,sku:v.sku,size:v.size,color:v.color,stock:v.stock}});
       if(v.stock)await tx.inventoryMovement.create({data:{variantId:created.id,delta:v.stock,reason:"ADMIN_VARIANT_CREATE"}});
     }
   }
   return tx.product.findUnique({where:{id:product.id},include:{category:true,variants:true}});
 });
 res.json({product:result});
}));
api.delete("/admin/products/:id",auth(),admin,asyncHandler(async(req,res)=>{
 await db.product.update({where:{id:req.params.id},data:{active:false}});res.json({ok:true,message:"Product deactivated."});
}));
api.patch("/admin/variants/:id/stock",auth(),admin,asyncHandler(async(req,res)=>{
 const qty=z.number().int().min(0).max(100000).parse(req.body.stock);
 const result=await db.$transaction(async tx=>{
   const v=await tx.productVariant.findUnique({where:{id:req.params.id}});
   if(!v)return null;
   const delta=qty-v.stock;
   await tx.productVariant.update({where:{id:v.id},data:{stock:qty}});
   if(delta)await tx.inventoryMovement.create({data:{variantId:v.id,delta,reason:"ADMIN_ADJUSTMENT"}});
   return qty;
 });
 if(result===null)return fail(res,404,"NOT_FOUND","Variant not found.");
 res.json({ok:true,stock:result});
}));
const transitions={PENDING:["CONFIRMED","CANCELLED"],CONFIRMED:["SHIPPED","CANCELLED"],SHIPPED:["DELIVERED"],DELIVERED:[],CANCELLED:[]};
async function changeOrderStatus(orderId,nextStatus,actorUserId=null){
 for(let attempt=0;attempt<3;attempt++){
  try{return await db.$transaction(async tx=>{
   const order=await tx.order.findUnique({where:{id:orderId},include:{items:true,payment:true}});
   if(!order || (actorUserId && order.userId!==actorUserId))return {kind:"NOT_FOUND"};
   if(!transitions[order.status].includes(nextStatus))return {kind:"INVALID",status:order.status};
   const changed=await tx.order.updateMany({where:{id:order.id,status:order.status},data:{status:nextStatus}});
   if(changed.count!==1)return {kind:"CONFLICT"};
   if(nextStatus==="CANCELLED"){
     // Restore every unit exactly once, in the same transaction as the status transition.
     for(const item of order.items){
       const variant=await tx.productVariant.findUnique({where:{sku:item.sku}});
       if(!variant)throw Object.assign(new Error(`Inventory variant ${item.sku} is missing.`),{status:500,code:"INVENTORY_RESTORE_FAILED"});
       await tx.productVariant.update({where:{id:variant.id},data:{stock:{increment:item.quantity}}});
       await tx.inventoryMovement.create({data:{variantId:variant.id,delta:item.quantity,reason:"ORDER_CANCELLATION",orderId:order.id}});
     }
     if(order.payment?.status==="PAID")await tx.payment.update({where:{orderId:order.id},data:{status:"REFUNDED",reference:`MOCK-REFUND-${order.orderNumber}`}});
     else if(order.payment?.status==="PENDING")await tx.payment.update({where:{orderId:order.id},data:{status:"CANCELLED"}});
   }
   if(nextStatus==="DELIVERED" && order.payment?.method==="COD" && order.payment.status==="PENDING"){
     await tx.payment.update({where:{orderId:order.id},data:{status:"PAID",reference:`COD-COLLECTED-${order.orderNumber}`}});
   }
   return {kind:"OK",order:await tx.order.findUnique({where:{id:order.id},include:{items:true,payment:true}})};
  },{isolationLevel:"Serializable"});}
  catch(error){if(error.code==="P2034"&&attempt<2)continue;throw error;}
 }
 throw Object.assign(new Error("Order update conflicted with another transaction."),{status:409,code:"ORDER_CHANGED"});
}
api.post("/orders/:id/cancel",auth(),asyncHandler(async(req,res)=>{
 const result=await changeOrderStatus(req.params.id,"CANCELLED",req.user.sub);
 if(result.kind==="NOT_FOUND")return fail(res,404,"NOT_FOUND","Order not found.");
 if(result.kind==="INVALID")return fail(res,409,"CANNOT_CANCEL",`Orders in ${result.status} status cannot be cancelled.`);
 if(result.kind==="CONFLICT")return fail(res,409,"ORDER_CHANGED","The order changed while cancellation was being processed. Refresh and try again.");
 res.json({order:result.order});
}));
api.patch("/admin/orders/:id/status",auth(),admin,asyncHandler(async(req,res)=>{
 const status=z.enum(["PENDING","CONFIRMED","SHIPPED","DELIVERED","CANCELLED"]).parse(req.body.status);
 const result=await changeOrderStatus(req.params.id,status);
 if(result.kind==="NOT_FOUND")return fail(res,404,"NOT_FOUND","Order not found.");
 if(result.kind==="INVALID")return fail(res,409,"INVALID_TRANSITION",`Cannot move an order from ${result.status} to ${status}.`);
 if(result.kind==="CONFLICT")return fail(res,409,"ORDER_CHANGED","The order changed concurrently. Refresh and try again.");
 res.json({order:result.order});
}));
api.get("/admin/customers",auth(),admin,asyncHandler(async(req,res)=>res.json({customers:await db.user.findMany({where:{role:"CUSTOMER"},select:{id:true,name:true,email:true,createdAt:true,_count:{select:{orders:true}}},orderBy:{createdAt:"desc"}})})));
api.get("/admin/customers/:id",auth(),admin,asyncHandler(async(req,res)=>{const customer=await db.user.findFirst({where:{id:req.params.id,role:"CUSTOMER"},select:{id:true,name:true,email:true,phone:true,createdAt:true,orders:{orderBy:{createdAt:"desc"},include:{items:true,payment:true}}}});if(!customer)return fail(res,404,"NOT_FOUND","Customer not found.");res.json({customer});}));
api.get("/admin/inventory",auth(),admin,asyncHandler(async(req,res)=>res.json({items:await db.productVariant.findMany({include:{product:{select:{name:true,imageUrl:true}}},orderBy:{stock:"asc"}})})));

app.use("/api/v1",api);
app.use((err,req,res,next)=>{
 if(err instanceof z.ZodError)return res.status(400).json({error:{code:"VALIDATION_ERROR",message:"Please check the submitted fields.",details:err.issues.map(i=>({field:i.path.join("."),message:i.message}))}});
 if(err.code==="P2002")return res.status(409).json({error:{code:"DUPLICATE_RESOURCE",message:"A record with one of these values already exists.",details:[]}});
 if(err.code==="P2025")return res.status(404).json({error:{code:"NOT_FOUND",message:"The requested record was not found.",details:[]}});
 if(err.code==="P2034")return res.status(409).json({error:{code:"TRANSACTION_CONFLICT",message:"Another update happened at the same time. Please retry.",details:[]}});
 console.error({requestId:req.id,message:err.message,stack:process.env.NODE_ENV==="development"?err.stack:undefined});
 res.status(err.status||500).json({error:{code:err.code||"INTERNAL_ERROR",message:err.status?err.message:"Something went wrong. Please try again.",details:[]}});
});
const port=process.env.PORT||4000;
if(process.env.NODE_ENV!=="test")app.listen(port,()=>console.log(`LUXORA API listening on ${port}`));
export default app;
