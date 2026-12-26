import { apiRequest } from "./api";
import type { ApiResponse, DashboardStats } from "@/types";

export const dashboardService = {
  getStats(signal?: AbortSignal) {
    return apiRequest<ApiResponse<DashboardStats>>("/dashboard/stats", {
      method: "GET",
      requiresAuth: true,
      signal,
    });
  },
};
