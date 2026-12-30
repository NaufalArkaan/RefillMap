export type UserRole = "admin" | "user";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string | null;
  updated_at?: string | null;
  reports_count?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  refill_points_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface RefillPointCategorySummary {
  id: number;
  name: string;
  slug: string;
}

export interface RefillPoint {
  id: number;
  category_id: number;
  category?: RefillPointCategorySummary;
  name: string;
  slug: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  operating_hours: string | null;
  facilities: string[];
  image: string | null;
  is_active: boolean;
  is_verified: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export type ReportType =
  | "not_operating"
  | "damaged_facility"
  | "incorrect_information"
  | "unavailable_water"
  | "other";

export type ReportStatus =
  | "pending"
  | "in_progress"
  | "resolved"
  | "rejected";

export interface Report {
  id: number;
  user_id: number;
  refill_point_id: number;
  user?: Pick<User, "id" | "name" | "email" | "role">;
  refill_point?: Pick<RefillPoint, "id" | "name" | "address" | "slug">;
  report_type: ReportType;
  description: string;
  photo: string | null;
  status: ReportStatus;
  admin_note: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DashboardStats {
  total_refill_points: number;
  total_categories: number;
  total_users: number;
  total_reports: number;
  pending_reports: number;
}

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  meta: PaginationMeta;
}

export interface AuthPayload {
  user: User;
  token: string;
}

export interface RegisterPayload {
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface UpdateProfileInput {
  name: string;
  email: string;
  current_password?: string;
  password?: string;
  password_confirmation?: string;
}

export interface RefillPointQuery {
  search?: string;
  category_id?: number | string;
  page?: number;
  per_page?: number;
  is_active?: boolean | string;
  is_verified?: boolean | string;
}

export interface RefillPointInput {
  category_id: number;
  name: string;
  description?: string | null;
  address: string;
  latitude: number;
  longitude: number;
  operating_hours?: string | null;
  facilities?: string[];
  image?: File | null;
  remove_image?: boolean;
  is_active?: boolean;
  is_verified?: boolean;
}

export interface CategoryQuery {
  search?: string;
  page?: number;
  per_page?: number;
}

export interface CategoryInput {
  name: string;
  description?: string | null;
}

export interface ReportQuery {
  status?: ReportStatus | "";
  report_type?: ReportType | "";
  search?: string;
  page?: number;
  per_page?: number;
}

export interface CreateReportInput {
  refill_point_id: number;
  report_type: ReportType;
  description: string;
  photo?: File | null;
}

export interface UpdateReportInput {
  report_type: ReportType;
  description: string;
  photo?: File | null;
  remove_photo?: boolean;
}

export interface UpdateReportStatusInput {
  status: ReportStatus;
  admin_note?: string | null;
}

export interface UserQuery {
  search?: string;
  role?: UserRole | "";
  page?: number;
  per_page?: number;
}
