import { apiRequest } from "./api";
import type {
  ApiResponse,
  Category,
  CategoryInput,
  CategoryQuery,
  PaginatedResponse,
} from "@/types";

export const categoryService = {
  list(query: CategoryQuery = {}, signal?: AbortSignal) {
    return apiRequest<PaginatedResponse<Category>>("/categories", {
      method: "GET",
      params: {
        search: query.search,
        page: query.page,
        per_page: query.per_page,
      },
      signal,
    });
  },

  getById(id: number | string, signal?: AbortSignal) {
    return apiRequest<ApiResponse<Category>>(`/categories/${id}`, {
      method: "GET",
      signal,
    });
  },

  create(payload: CategoryInput) {
    return apiRequest<ApiResponse<Category>>("/categories", {
      method: "POST",
      body: payload,
      requiresAuth: true,
    });
  },

  update(id: number | string, payload: CategoryInput) {
    return apiRequest<ApiResponse<Category>>(`/categories/${id}`, {
      method: "PUT",
      body: payload,
      requiresAuth: true,
    });
  },

  remove(id: number | string) {
    return apiRequest<ApiResponse<null>>(`/categories/${id}`, {
      method: "DELETE",
      requiresAuth: true,
    });
  },
};
