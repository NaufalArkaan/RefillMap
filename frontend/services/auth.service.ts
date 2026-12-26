import { apiRequest } from "./api";
import type {
  ApiResponse,
  AuthPayload,
  LoginInput,
  RegisterInput,
  User,
} from "@/types";

export const authService = {
  register(payload: RegisterInput) {
    return apiRequest<ApiResponse<AuthPayload>>("/register", {
      method: "POST",
      body: payload,
    });
  },

  login(payload: LoginInput) {
    return apiRequest<ApiResponse<AuthPayload>>("/login", {
      method: "POST",
      body: payload,
    });
  },

  logout() {
    return apiRequest<ApiResponse<null>>("/logout", {
      method: "POST",
      requiresAuth: true,
    });
  },

  me(signal?: AbortSignal) {
    return apiRequest<ApiResponse<User>>("/user", {
      method: "GET",
      requiresAuth: true,
      signal,
    });
  },
};
