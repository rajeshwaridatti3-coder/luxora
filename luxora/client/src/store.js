import {create} from "zustand";
export const useStore=create(set=>({
 user:JSON.parse(localStorage.getItem("luxora_user")||"null"),
 cartCount:0,
 setAuth:(user,token)=>{localStorage.setItem("luxora_user",JSON.stringify(user));localStorage.setItem("luxora_token",token);set({user});},
 logout:()=>{localStorage.removeItem("luxora_user");localStorage.removeItem("luxora_token");set({user:null,cartCount:0});},
 setCartCount:cartCount=>set({cartCount})
}));
