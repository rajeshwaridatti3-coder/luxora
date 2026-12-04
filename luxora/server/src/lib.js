import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
export const db = new PrismaClient();
export const signToken = user => jwt.sign({sub:user.id,role:user.role,email:user.email},process.env.JWT_ACCESS_SECRET,{expiresIn:"2h"});
export const hashPassword = p => bcrypt.hash(p,12);
export const verifyPassword = (p,h) => bcrypt.compare(p,h);
export const asyncHandler = fn => (req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
export function auth(required=true) {
  return (req,res,next)=>{
    const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
    if(!token) return required ? res.status(401).json({error:{code:"UNAUTHENTICATED",message:"Please sign in."}}) : next();
    try { req.user=jwt.verify(token,process.env.JWT_ACCESS_SECRET); next(); }
    catch { return res.status(401).json({error:{code:"INVALID_TOKEN",message:"Your session has expired. Sign in again."}}); }
  };
}
export const admin=(req,res,next)=>req.user?.role==="ADMIN"?next():res.status(403).json({error:{code:"FORBIDDEN",message:"Administrator access required."}});
export const money=n=>Math.round(n);
export const addressSchema=z.object({fullName:z.string().min(2),phone:z.string().min(8).max(16),line1:z.string().min(4),line2:z.string().optional(),city:z.string().min(2),state:z.string().min(2),postalCode:z.string().min(4),country:z.string().default("India")});
export function fail(res,status,code,message,details=[]) { return res.status(status).json({error:{code,message,details}}); }
