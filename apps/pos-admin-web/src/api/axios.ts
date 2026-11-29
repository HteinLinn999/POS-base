import axios from "axios";


const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const api = axios.create({
  //baseURL: 'http://localhost:3000',
  //baseURL: "http://localhost:3001",
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
  withCredentials: true,
});

// Token ထည့်
//Request Interceptor to add Authorization header with token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401 ဖြစ်ရင် login ကို ပြန်ပို့
//Response Interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/"; // Login မျက်နှာပြင်သို့ ပြန်ပို့ခြင်း
    }
    return Promise.reject(error);
  },
);
