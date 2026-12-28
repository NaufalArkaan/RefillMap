import { apiRequest } from "./api";
import type {
  ApiResponse,
  PaginatedResponse,
  RefillPoint,
  RefillPointInput,
  RefillPointQuery,
} from "@/types";

function buildRefillPointFormData(
  payload: RefillPointInput,
  methodOverride?: "PUT"
): FormData {
  const formData = new FormData();

  if (methodOverride) {
    formData.append("_method", methodOverride);
  }

  formData.append("category_id", String(payload.category_id));
  formData.append("name", payload.name);
  formData.append("address", payload.address);
  formData.append("latitude", String(payload.latitude));
  formData.append("longitude", String(payload.longitude));

  if (payload.description !== undefined) {
    formData.append("description", payload.description ?? "");
  }
  if (payload.operating_hours !== undefined) {
    formData.append("operating_hours", payload.operating_hours ?? "");
  }
  if (payload.is_active !== undefined) {
    formData.append("is_active", payload.is_active ? "1" : "0");
  }
  if (payload.is_verified !== undefined) {
    formData.append("is_verified", payload.is_verified ? "1" : "0");
  }
  if (payload.facilities !== undefined) {
    if (payload.facilities.length > 0) {
      payload.facilities.forEach((item, index) => {
        formData.append(`facilities[${index}]`, item);
      });
    } else if (methodOverride === "PUT") {
      formData.append("clear_facilities", "1");
    }
  }
  if (payload.image instanceof File) {
    formData.append("image", payload.image);
  } else if (payload.remove_image) {
    formData.append("remove_image", "1");
  }

  return formData;
}

export const locationService = {
  list(query: RefillPointQuery = {}, signal?: AbortSignal) {
    return apiRequest<PaginatedResponse<RefillPoint>>("/refill-points", {
      method: "GET",
      params: {
        search: query.search,
        category_id: query.category_id,
        page: query.page,
        per_page: query.per_page,
        is_active: query.is_active,
        is_verified: query.is_verified,
      },
      signal,
    });
  },

  async listAll(query: Omit<RefillPointQuery, "page" | "per_page"> = {}, signal?: AbortSignal) {
    const firstPage = await this.list({ ...query, page: 1, per_page: 100 }, signal);
    const items = [...firstPage.data];

    if (firstPage.meta.last_page > 1) {
      const restPromises = [];
      for (let page = 2; page <= firstPage.meta.last_page; page += 1) {
        restPromises.push(this.list({ ...query, page, per_page: 100 }, signal));
      }
      const restPages = await Promise.all(restPromises);
      restPages.forEach((res) => items.push(...res.data));
    }

    return {
      ...firstPage,
      data: items,
    };
  },

  getById(id: number | string, signal?: AbortSignal) {
    return apiRequest<ApiResponse<RefillPoint>>(`/refill-points/${id}`, {
      method: "GET",
      signal,
    });
  },

  create(payload: RefillPointInput) {
    if (payload.image instanceof File) {
      return apiRequest<ApiResponse<RefillPoint>>("/refill-points", {
        method: "POST",
        body: buildRefillPointFormData(payload),
        isFormData: true,
        requiresAuth: true,
      });
    }

    const { image: _ignoredImage, remove_image: _ignoredRemove, ...jsonPayload } = payload;
    void _ignoredImage;
    void _ignoredRemove;

    return apiRequest<ApiResponse<RefillPoint>>("/refill-points", {
      method: "POST",
      body: jsonPayload,
      requiresAuth: true,
    });
  },

  update(id: number | string, payload: RefillPointInput) {
    if (payload.image instanceof File) {
      return apiRequest<ApiResponse<RefillPoint>>(`/refill-points/${id}`, {
        method: "POST",
        body: buildRefillPointFormData(payload, "PUT"),
        isFormData: true,
        requiresAuth: true,
      });
    }

    const { image: _ignoredImage, ...jsonPayload } = payload;
    void _ignoredImage;

    return apiRequest<ApiResponse<RefillPoint>>(`/refill-points/${id}`, {
      method: "PUT",
      body: jsonPayload,
      requiresAuth: true,
    });
  },

  remove(id: number | string) {
    return apiRequest<ApiResponse<null>>(`/refill-points/${id}`, {
      method: "DELETE",
      requiresAuth: true,
    });
  },
};
