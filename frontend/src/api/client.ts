import axios from "axios";

import { ProgressResponse, User } from "../types";

interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  user: User;
}

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000",
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function loginUser(credentials: {
  email: string;
  password: string;
}): Promise<LoginResponse> {
  const response = await API.post<LoginResponse>("/auth/login", credentials);
  return response.data;
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  const response = await API.post<{ message: string }>("/auth/forgot-password", { email });
  return response.data;
}

export async function resetPassword(
  token: string,
  password: string,
): Promise<{ message: string }> {
  const response = await API.post<{ message: string }>("/auth/reset-password", {
    token,
    password,
  });
  return response.data;
}

export async function getCurrentUser(): Promise<User> {
  const response = await API.get<User>("/auth/me");
  return response.data;
}

export async function getProgress(): Promise<ProgressResponse> {
  const response = await API.get<ProgressResponse>("/progress");
  return response.data;
}
