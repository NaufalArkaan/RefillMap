import { apiRequest } from "./api";
import type { PaginatedResponse, User, UserQuery } from "@/types";

export const userService = {
  list(query: UserQuery = {}, signal?: AbortSignal) {
    return apiRequest<PaginatedResponse<User>>("/users", {
      method: "GET",
      params: {
        search: query.search,
        page: query.page,
        per_page: query.per_page,
      },
      requiresAuth: true,
      signal,
    });
  },
};
