import axios from "axios";
export const api=axios.create({baseURL:import.meta.env.VITE_API_URL||"http://localhost:4000/api/v1"});
api.interceptors.request.use(c=>{const token=localStorage.getItem("luxora_token");if(token)c.headers.Authorization=`Bearer ${token}`;return c;});
export const money=p=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format((p||0)/100);
