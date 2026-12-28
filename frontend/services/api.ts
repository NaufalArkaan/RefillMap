import { getStoredToken } from "@/lib/token";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"
).replace(/\/$/, "");

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  isNetworkError: boolean;

  constructor(
    message: string,
    status: number,
    options?: {
      errors?: Record<string, string[]>;
      isNetworkError?: boolean;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = options?.errors;
    this.isNetworkError = options?.isNetworkError ?? false;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  params?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  isFormData?: boolean;
  requiresAuth?: boolean;
  signal?: AbortSignal;
}

function buildUrl(
  path: string,
  params?: RequestOptions["params"]
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    params,
    body,
    isFormData = false,
    signal,
  } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let requestBody: BodyInit | undefined;
  if (body !== undefined) {
    if (isFormData && body instanceof FormData) {
      requestBody = body;
    } else {
      headers["Content-Type"] = "application/json";
      requestBody = JSON.stringify(body);
    }
  }

  const url = buildUrl(path, params);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError(
      "Tidak dapat terhubung ke server API. Pastikan server Laravel berjalan di " +
        API_BASE_URL +
        ".",
      0,
      { isNetworkError: true }
    );
  }

  if (response.status === 204) {
    return {
      success: true,
      message: "Berhasil dihapus",
      data: null,
    } as T;
  }

  let json: {
    success?: boolean;
    message?: string;
    errors?: Record<string, string[]>;
  } | null = null;

  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (!response.ok) {
    const fallbackMessages: Record<number, string> = {
      401: "Sesi Anda telah berakhir atau Anda belum login.",
      403: "Anda tidak memiliki izin untuk mengakses tindakan ini.",
      404: "Data atau endpoint yang diminta tidak ditemukan.",
      409: "Tindakan ditolak karena data masih terhubung dengan data lain.",
      422: "Data yang dikirimkan belum valid. Periksa kembali isian formulir.",
      429: "Terlalu banyak permintaan. Coba beberapa saat lagi.",
      500: "Terjadi gangguan pada server. Silakan coba kembali.",
    };

    const message =
      json?.message ||
      fallbackMessages[response.status] ||
      `Permintaan gagal dengan kode ${response.status}.`;

    if (
      response.status === 401 &&
      token &&
      path !== "/login" &&
      path !== "/register"
    ) {
      unauthorizedListeners.forEach((listener) => listener());
    }

    throw new ApiError(message, response.status, {
      errors: json?.errors,
    });
  }

  if (json === null) {
    throw new ApiError("Respons server bukan format JSON yang valid.", response.status);
  }

  return json as T;
}

export function getErrorMessage(error: unknown, fallback = "Terjadi kesalahan."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}
