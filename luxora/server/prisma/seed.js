import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
const categories = [
  ["Clothing","clothing"],["Dresses","dresses"],["Accessories","accessories"],["Footwear","footwear"],
  ["Tops","tops"],["Trousers & Skirts","trousers-skirts"],["Bags","bags"],["Jewellery","jewellery"],["Outerwear","outerwear"]
];
const products = [
  ["The Sculpted Blazer","sculpted-blazer","A softly structured blazer with a relaxed silhouette, considered tailoring and a fluid drape.",749900,"Clothing","https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=900",true,[["XS","Sand",5],["S","Sand",8],["M","Sand",4]]],
  ["Linen Column Dress","linen-column-dress","An effortless linen dress designed for warm days and slow weekends.",529900,"Dresses","https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=900",true,[["XS","Ivory",4],["S","Ivory",7],["M","Ivory",6]]],
  ["Everyday Leather Tote","everyday-leather-tote","A minimal carryall with generous proportions and refined details.",389900,"Accessories","https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900",true,[["One Size","Taupe",12]]],
  ["Soft Knit Co-ord","soft-knit-coord","A tactile knit set made for polished off-duty dressing.",619900,"Clothing","https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900",true,[["S","Oat",6],["M","Oat",5],["L","Oat",3]]],
  ["Satin Evening Heels","satin-evening-heels","A graceful low heel with a softly squared toe.",459900,"Footwear","https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=900",false,[["36","Blush",3],["37","Blush",5],["38","Blush",4]]],
  ["The Weekend Shirt","the-weekend-shirt","An oversized cotton shirt with a clean, relaxed finish.",289900,"Clothing","https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900",false,[["S","White",10],["M","White",9],["L","White",7]]],

  ["The Sunday Linen Shirt","sunday-linen-shirt","An airy linen shirt with an easy drape and a softly relaxed shape.",319900,"Tops","https://images.unsplash.com/photo-1598554747436-c9293d6a588f?w=1000",true,[["XS","Ivory",8],["S","Ivory",10],["M","Ivory",8],["L","Ivory",5]]],
  ["The Everyday Rib Tank","everyday-rib-tank","A refined rib-knit essential made for effortless layering.",149900,"Tops","https://images.unsplash.com/photo-1564257577-6a3c1f5f1c7b?w=1000",false,[["XS","Oat",8],["S","Oat",10],["M","Oat",10],["L","Oat",6]]],
  ["The Cloud Cotton Tee","cloud-cotton-tee","A substantial cotton tee with a clean neckline and relaxed fit.",179900,"Tops","https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=1000",true,[["XS","White",10],["S","White",12],["M","White",12],["L","White",8]]],
  ["The Draped Blouse","draped-blouse","A fluid blouse with soft volume and an understated feminine finish.",279900,"Tops","https://images.unsplash.com/photo-1566206091558-7f218b696731?w=1000",false,[["XS","Blush",5],["S","Blush",8],["M","Blush",8],["L","Blush",4]]],
  ["The Weekend Knit","weekend-knit","A relaxed fine-knit layer for slow mornings and late afternoons.",349900,"Tops","https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=1000",false,[["S","Oat",7],["M","Oat",8],["L","Oat",5]]],
  ["The Modern Waistcoat","modern-waistcoat","A tailored waistcoat that brings a little structure to everyday dressing.",389900,"Tops","https://images.unsplash.com/photo-1591369822096-ffd140ec948f?w=1000",true,[["XS","Stone",4],["S","Stone",6],["M","Stone",6],["L","Stone",3]]],
  ["The Wide-Leg Trouser","wide-leg-trouser","A fluid wide-leg trouser with a flattering high waist.",369900,"Trousers & Skirts","https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1000",true,[["XS","Taupe",5],["S","Taupe",8],["M","Taupe",8],["L","Taupe",4]]],
  ["The Pleated Midi Skirt","pleated-midi-skirt","A softly pleated midi skirt that moves beautifully with you.",329900,"Trousers & Skirts","https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=1000",false,[["XS","Sand",4],["S","Sand",7],["M","Sand",7],["L","Sand",4]]],
  ["The Tailored Short","tailored-short","A clean tailored short with a relaxed leg and considered proportions.",249900,"Trousers & Skirts","https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=1000",false,[["XS","Stone",5],["S","Stone",7],["M","Stone",7],["L","Stone",4]]],
  ["The Everyday Straight Jean","everyday-straight-jean","A timeless straight-leg denim with a comfortable mid-rise fit.",399900,"Trousers & Skirts","https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=1000",true,[["26","Blue",4],["28","Blue",7],["30","Blue",7],["32","Blue",4]]],
  ["The Soft Tailored Pant","soft-tailored-pant","An easy tailored pant designed to feel polished without trying.",359900,"Trousers & Skirts","https://images.unsplash.com/photo-1506629905607-d9a5d6b7a4f4?w=1000",false,[["XS","Black",5],["S","Black",8],["M","Black",8],["L","Black",4]]],
  ["The Sculpted Midi Dress","sculpted-midi-dress","A modern midi dress with clean lines and a softly defined waist.",589900,"Dresses","https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=1000",true,[["XS","Black",4],["S","Black",7],["M","Black",7],["L","Black",3]]],
  ["The Rose Slip Dress","rose-slip-dress","A softly luminous slip dress with delicate, adjustable straps.",499900,"Dresses","https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=1000",false,[["XS","Rose",4],["S","Rose",6],["M","Rose",6],["L","Rose",3]]],
  ["The City Shirt Dress","city-shirt-dress","A versatile shirt dress with a relaxed waist and crisp finish.",429900,"Dresses","https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=1000",false,[["XS","Ivory",5],["S","Ivory",7],["M","Ivory",7],["L","Ivory",4]]],
  ["The Evening Column Dress","evening-column-dress","A quietly striking column silhouette for evenings that linger.",699900,"Dresses","https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000",true,[["XS","Espresso",3],["S","Espresso",5],["M","Espresso",5],["L","Espresso",2]]],
  ["The Weekend Mini Dress","weekend-mini-dress","An easy mini dress with a relaxed shape and thoughtful details.",379900,"Dresses","https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1000",false,[["XS","Sand",5],["S","Sand",7],["M","Sand",7],["L","Sand",4]]],
  ["The Crescent Shoulder Bag","crescent-shoulder-bag","A softly sculpted shoulder bag sized for everyday essentials.",429900,"Bags","https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1000",true,[["One Size","Espresso",9]]],
  ["The Mini Everyday Tote","mini-everyday-tote","A compact everyday tote with a clean silhouette and roomy interior.",299900,"Bags","https://images.unsplash.com/photo-1590870440399-6e8e5b7b3c9d?w=1000",false,[["One Size","Tan",8]]],
  ["The Soft Pouch","soft-pouch","A tactile pouch for the little things you like to keep close.",189900,"Bags","https://images.unsplash.com/photo-1591561954557-26941169b49e?w=1000",false,[["One Size","Blush",10]]],
  ["The Day-to-Night Clutch","day-to-night-clutch","A minimal clutch with a refined profile for after-hours plans.",349900,"Bags","https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=1000",true,[["One Size","Black",6]]],
  ["The Sculptural Hoops","sculptural-hoops","Sculptural everyday hoops with a softly polished finish.",129900,"Jewellery","https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=1000",false,[["One Size","Gold Tone",15]]],
  ["The Fine Chain Necklace","fine-chain-necklace","A delicate chain necklace made for layering or wearing alone.",159900,"Jewellery","https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1000",true,[["One Size","Gold Tone",12]]],
  ["The Everyday Cuff","everyday-cuff","A clean sculptural cuff that makes a quiet statement.",179900,"Jewellery","https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1000",false,[["One Size","Gold Tone",10]]],
  ["The Pearl Drop Earrings","pearl-drop-earrings","A modern take on a classic pearl drop, light and easy to wear.",149900,"Jewellery","https://images.unsplash.com/photo-1630019852942-f89202989a59?w=1000",false,[["One Size","Pearl",9]]],
  ["The Soft Trench","soft-trench","A light trench with relaxed tailoring and a timeless long line.",829900,"Outerwear","https://images.unsplash.com/photo-1548624149-f3c6e9a5f4a1?w=1000",true,[["XS","Stone",3],["S","Stone",5],["M","Stone",5],["L","Stone",2]]],
  ["The Cocoon Coat","cocoon-coat","A softly structured coat with a generous cocoon shape.",999900,"Outerwear","https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=1000",false,[["S","Camel",3],["M","Camel",4],["L","Camel",2]]],
  ["The Cropped Jacket","cropped-jacket","A modern cropped jacket with subtle structure and clean detailing.",649900,"Outerwear","https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1000",false,[["XS","Taupe",4],["S","Taupe",5],["M","Taupe",5],["L","Taupe",3]]],
  ["The Ballet Flat","the-ballet-flat","A refined everyday flat with a softly rounded toe.",329900,"Footwear","https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=1000",true,[["36","Black",4],["37","Black",6],["38","Black",6],["39","Black",3]]],
  ["The Minimal Leather Sandal","minimal-leather-sandal","An understated sandal with slim straps and an easy fit.",289900,"Footwear","https://images.unsplash.com/photo-1562273138-f46be4ebdf33?w=1000",false,[["36","Tan",4],["37","Tan",6],["38","Tan",6],["39","Tan",3]]],
  ["The Everyday Trainer","everyday-trainer","A clean low-profile trainer made for long, easy days.",419900,"Footwear","https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000",false,[["36","Cream",3],["37","Cream",5],["38","Cream",5],["39","Cream",3]]]
 ];
// Add multiple colourways per product while preserving size-specific inventory.
const colourwaysByCategory = {
  "Dresses": ["Black", "Wine", "Olive", "Navy"],
  "Tops": ["Ivory", "Black", "Sage", "Rust"],
  "Trousers & Skirts": ["Black", "Stone", "Olive", "Navy"],
  "Outerwear": ["Camel", "Charcoal", "Olive"],
  "Bags": ["Black", "Tan", "Wine", "Cream"],
  "Footwear": ["Black", "Tan", "Cream"],
  "Jewellery": ["Gold Tone", "Silver Tone", "Rose Gold"]
};
const galleryByCategory = {
  "Dresses": ["https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=1200", "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=1200", "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=1200"],
  "Tops": ["https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200", "https://images.unsplash.com/photo-1551163943-3f6a855d1153?w=1200", "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200"],
  "Trousers & Skirts": ["https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=1200", "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=1200", "https://images.unsplash.com/photo-1506629905607-d9a5d6b7a4f4?w=1200"],
  "Outerwear": ["https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=1200", "https://images.unsplash.com/photo-1548624149-f3c6e9a5f4a1?w=1200", "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=1200"],
  "Bags": ["https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1200", "https://images.unsplash.com/photo-1590870440399-6e8e5b7b3c9d?w=1200", "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=1200"],
  "Footwear": ["https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=1200", "https://images.unsplash.com/photo-1562273138-f46be4ebdf33?w=1200", "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200"],
  "Jewellery": ["https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=1200", "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1200", "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200"]
};

// Expand the curated starter catalogue to exactly 500 unique, database-backed products.
// Each generated item reuses a vetted product template, image, category and variant pattern.
const productTemplates = [...products];
for (let i = products.length; i < 500; i++) {
  const base = productTemplates[i % productTemplates.length];
  const edition = String(i + 1).padStart(3, "0");
  const [baseName, baseSlug, description, basePrice, category, image, featured, baseVariants] = base;
  const price = Math.max(99900, basePrice + ((i %  9) * 1700) - 6800);
  const variants = baseVariants.map(([size, color, stock]) => [size, color, Math.max(2, stock + (i % 5) - 2)]);
  products.push([
    `${baseName} — Studio Edit ${edition}`,
    `${baseSlug}-studio-${edition}`,
    `${description} Part of the LUXORA Studio Edit ${edition}, selected for versatile everyday styling.`,
    price,
    category,
    image,
    i % 19 === 0,
    variants
  ]);
}
async function main() {
  const adminHash = await bcrypt.hash("LuxoraAdmin!2026", 12);
  const customerHash = await bcrypt.hash("LuxoraDemo!2026", 12);
  await db.user.upsert({where:{email:"admin@luxora.demo"},update:{},create:{name:"LUXORA Admin",email:"admin@luxora.demo",passwordHash:adminHash,role:"ADMIN"}});
  const customer = await db.user.upsert({where:{email:"customer@luxora.demo"},update:{},create:{name:"Aarohi Mehta",email:"customer@luxora.demo",passwordHash:customerHash}});
  for (const [name,slug] of categories) await db.category.upsert({where:{slug},update:{},create:{name,slug}});
  let idx = 0;
  for (const [name,slug,description,price,cat,image,featured,baseVariants] of products) {
    const category = await db.category.findUnique({where:{slug:categories.find(c=>c[0]===cat)[1]}});
    const colourways = colourwaysByCategory[cat] || [baseVariants[0]?.[1] || "Black"];
    const variants = baseVariants.flatMap(([size, originalColor, stock]) => [...new Set([originalColor, ...colourways])].map((color, colourIndex) => [size, color, Math.max(1, stock - (colourIndex % 3))]));
    // Never mix unrelated category photos into one product gallery. Only attach verified, product-specific angle URLs here.
    const galleryUrls = [image];
    const p = await db.product.upsert({where:{slug},update:{galleryUrls,rating:4.6+(idx%4)*0.1,reviewCount:38+(idx*17)%460,fabric:category.name.toLowerCase().includes("dress")||category.name.toLowerCase().includes("top")?"Cotton blend":"Premium blended materials",careInstructions:"Follow the care label. Wash gently with similar colours and air dry."},create:{name,slug,description,pricePaise:price,categoryId:category.id,imageUrl:image,galleryUrls,featured,rating:4.6+(idx%4)*0.1,reviewCount:38+(idx*17)%460,fabric:category.name.toLowerCase().includes("dress")||category.name.toLowerCase().includes("top")?"Cotton blend":"Premium blended materials",careInstructions:"Follow the care label. Wash gently with similar colours and air dry."}});
    idx += 1;
    for (const [size,color,stock] of variants) {
      // Use the complete slug: truncating to eight characters caused collisions
      // between unrelated products and left many products without selectable variants.
      const sku = `${slug.toUpperCase().replaceAll("-", "")}-${size.replaceAll(" ", "")}-${color.toUpperCase().replaceAll(" ", "")}`;
      const alreadySeeded = await db.productVariant.findUnique({ where: { sku } });
      if (alreadySeeded) {
        // Keep existing stock levels and cart references on repeatable seed runs.
        continue;
      }
      // Migrate a legacy short-SKU row in place when it belongs to this product.
      // Updating the SKU preserves its id and any existing cart references.
      const legacy = await db.productVariant.findFirst({
        where: { productId: p.id, size, color },
        orderBy: { sku: "asc" }
      });
      if (legacy) {
        await db.productVariant.update({ where: { id: legacy.id }, data: { sku } });
      } else {
        await db.productVariant.create({ data: { productId: p.id, sku, size, color, stock } });
      }
    }
  }
  await db.coupon.upsert({where:{code:"WELCOME10"},update:{},create:{code:"WELCOME10",type:"PERCENT",value:10,minSubtotalPaise:150000,maxDiscountPaise:100000,usageLimit:500}});
  await db.address.createMany({data:[{userId:customer.id,fullName:"Aarohi Mehta",phone:"9000000000",line1:"24, Lake View Road",city:"Pune",state:"Maharashtra",postalCode:"411001"}],skipDuplicates:true});
  await db.cart.upsert({where:{userId:customer.id},update:{},create:{userId:customer.id}});
  const [productCount, variantCount] = await Promise.all([db.product.count(), db.productVariant.count()]);
  console.log(`LUXORA demo seed complete: ${productCount} products, ${variantCount} variants.`);
}
main().finally(()=>db.$disconnect());
