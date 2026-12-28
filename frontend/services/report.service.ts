import { apiRequest } from "./api";
import type {
  ApiResponse,
  CreateReportInput,
  PaginatedResponse,
  Report,
  ReportQuery,
  UpdateReportInput,
  UpdateReportStatusInput,
} from "@/types";

export const reportService = {
  list(query: ReportQuery = {}, signal?: AbortSignal) {
    return apiRequest<PaginatedResponse<Report>>("/reports", {
      method: "GET",
      params: {
        status: query.status,
        report_type: query.report_type,
        search: query.search,
        page: query.page,
        per_page: query.per_page,
      },
      requiresAuth: true,
      signal,
    });
  },

  getById(id: number | string, signal?: AbortSignal) {
    return apiRequest<ApiResponse<Report>>(`/reports/${id}`, {
      method: "GET",
      requiresAuth: true,
      signal,
    });
  },

  create(payload: CreateReportInput) {
    if (payload.photo instanceof File) {
      const formData = new FormData();
      formData.append("refill_point_id", String(payload.refill_point_id));
      formData.append("report_type", payload.report_type);
      formData.append("description", payload.description);
      formData.append("photo", payload.photo);

      return apiRequest<ApiResponse<Report>>("/reports", {
        method: "POST",
        body: formData,
        isFormData: true,
        requiresAuth: true,
      });
    }

    return apiRequest<ApiResponse<Report>>("/reports", {
      method: "POST",
      body: {
        refill_point_id: payload.refill_point_id,
        report_type: payload.report_type,
        description: payload.description,
      },
      requiresAuth: true,
    });
  },

  update(id: number | string, payload: UpdateReportInput) {
    if (payload.photo instanceof File) {
      const formData = new FormData();
      formData.append("_method", "PUT");
      formData.append("report_type", payload.report_type);
      formData.append("description", payload.description);
      formData.append("photo", payload.photo);

      return apiRequest<ApiResponse<Report>>(`/reports/${id}`, {
        method: "POST",
        body: formData,
        isFormData: true,
        requiresAuth: true,
      });
    }

    return apiRequest<ApiResponse<Report>>(`/reports/${id}`, {
      method: "PUT",
      body: {
        report_type: payload.report_type,
        description: payload.description,
        ...(payload.remove_photo ? { remove_photo: true } : {}),
      },
      requiresAuth: true,
    });
  },

  updateStatus(id: number | string, payload: UpdateReportStatusInput) {
    return apiRequest<ApiResponse<Report>>(`/reports/${id}/status`, {
      method: "PATCH",
      body: payload,
      requiresAuth: true,
    });
  },

  remove(id: number | string) {
    return apiRequest<ApiResponse<null>>(`/reports/${id}`, {
      method: "DELETE",
      requiresAuth: true,
    });
  },
};
