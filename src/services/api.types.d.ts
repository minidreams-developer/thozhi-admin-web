export type AdminRole = 'super_admin' | 'moderator' | 'support_admin' | 'content_manager' | 'view_only' | string
export type UserStatus = 'active' | 'inactive' | 'pending' | 'suspended' | 'blocked'
export type ContentStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'hidden'
export type ReportStatus = 'pending' | 'investigating' | 'resolved' | 'dismissed'

export interface Page<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface AdminProfile {
  id: string
  name: string
  email: string
  role: AdminRole
  permissions: string[]
}

export interface AdminLoginRequest {
  email: string
  password: string
  twoFactorCode?: string
}

export interface AdminLoginResponse {
  accessToken?: string
  refreshToken?: string
  expiresAt?: string
  admin: AdminProfile
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  status: UserStatus
  location?: string
  registeredAt: string
}

export interface DashboardSummary {
  totalUsers: number
  activeUsers: number
  newUsers: number
  pendingApprovals: number
  openReports: number
  userGrowth: Array<{ date: string; registrations: number; activeUsers: number }>
  recentActivity: Array<{ id: string; actor: string; action: string; target?: string; createdAt: string }>
}

export interface ApiErrorResponse {
  code: string
  message: string
  details?: unknown
}
