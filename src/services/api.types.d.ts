export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'support' | string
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
  name?: string
  display_name?: string
  email: string
  role: AdminRole
  status?: 'active' | 'disabled'
  last_login_at?: string | null
}

export interface AdminLoginRequest {
  email: string
  password: string
  twoFactorCode?: string
}

export interface AdminLoginResponse {
  token?: string
  accessToken?: string
  expires_in?: number
  admin: AdminProfile
}

export interface WorkerAdminUser {
  user_id: string
  display_name: string | null
  date_of_birth: string | null
  balance: number | null
  subscription_status: string | null
  premium_access: number | null
  last_payment_at: string | null
}

export interface WorkerSubscription {
  id: string
  user_id: string
  razorpay_subscription_id: string
  plan_id: string
  first_day_inr?: number | null
  monthly_inr?: number | null
  authorization_payment_id?: string | null
  last_payment_amount?: number | null
  last_payment_at?: string | null
  last_payment_status?: string | null
  status: string
  current_end?: string | null
  current_period_ends_at?: string | null
  premium_access?: number
  last_payment_status?: string | null
}

export interface WorkerCoinPurchase {
  id: string
  user_id: string
  payment_reference: string
  amount: number
  currency: string
  coins: number
  status: string
  created_at: string
  paid_at?: string | null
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
