import { describe,it,expect } from "vitest";
const transitions={PENDING:["CONFIRMED","CANCELLED"],CONFIRMED:["SHIPPED","CANCELLED"],SHIPPED:["DELIVERED"],DELIVERED:[],CANCELLED:[]};
function discount(subtotal,coupon){if(!coupon||subtotal<coupon.min)return 0;return Math.min(coupon.type==="PERCENT"?Math.floor(subtotal*coupon.value/100):coupon.value,coupon.max??Infinity);}
describe("commerce rules",()=>{
 it("applies percentage coupon and cap",()=>expect(discount(500000,{type:"PERCENT",value:20,min:100000,max:50000})).toBe(50000));
 it("rejects coupon below minimum",()=>expect(discount(50000,{type:"FIXED",value:10000,min:100000})).toBe(0));
 it("allows only forward order transitions",()=>{expect(transitions.PENDING).toContain("CONFIRMED");expect(transitions.DELIVERED).not.toContain("SHIPPED");});
 it("models atomic last-unit reservation",()=>{let stock=1;const reserve=qty=>{if(stock<qty)return false;stock-=qty;return true;};expect(reserve(1)).toBe(true);expect(reserve(1)).toBe(false);expect(stock).toBe(0);});
});
