const TOKEN_KEY = 'thozli.admin.access-token'

/** @typedef {{ status: number, code: string, details?: unknown }} ApiErrorOptions */
export class ApiError extends Error {
  /** @param {string} message @param {ApiErrorOptions} options */
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export const API_ENDPOINTS = {
  login: import.meta.env.VITE_API_ADMIN_LOGIN,
  logout: import.meta.env.VITE_API_ADMIN_LOGOUT,
  me: import.meta.env.VITE_API_ADMIN_ME,
  refresh: import.meta.env.VITE_API_ADMIN_REFRESH,
  dashboard: import.meta.env.VITE_API_ADMIN_DASHBOARD,
  users: import.meta.env.VITE_API_ADMIN_USERS,
  userDetail: import.meta.env.VITE_API_ADMIN_USER_DETAIL,
  userActivity: import.meta.env.VITE_API_ADMIN_USER_ACTIVITY,
  userStatus: import.meta.env.VITE_API_ADMIN_USER_STATUS,
  userRole: import.meta.env.VITE_API_ADMIN_USER_ROLE,
  userPasswordReset: import.meta.env.VITE_API_ADMIN_USER_PASSWORD_RESET,
  verificationRequests: import.meta.env.VITE_API_ADMIN_VERIFICATION_REQUESTS,
  verificationDetail: import.meta.env.VITE_API_ADMIN_VERIFICATION_DETAIL,
  verificationReview: import.meta.env.VITE_API_ADMIN_VERIFICATION_REVIEW,
  content: import.meta.env.VITE_API_ADMIN_CONTENT,
  contentDetail: import.meta.env.VITE_API_ADMIN_CONTENT_DETAIL,
  contentReview: import.meta.env.VITE_API_ADMIN_CONTENT_REVIEW,
  contentFeature: import.meta.env.VITE_API_ADMIN_CONTENT_FEATURE,
  categories: import.meta.env.VITE_API_ADMIN_CATEGORIES,
  tags: import.meta.env.VITE_API_ADMIN_TAGS,
  reports: import.meta.env.VITE_API_ADMIN_REPORTS,
  reportDetail: import.meta.env.VITE_API_ADMIN_REPORT_DETAIL,
  reportNotes: import.meta.env.VITE_API_ADMIN_REPORT_NOTES,
  notifications: import.meta.env.VITE_API_ADMIN_NOTIFICATIONS,
  notificationTemplates: import.meta.env.VITE_API_ADMIN_NOTIFICATION_TEMPLATES,
  analytics: import.meta.env.VITE_API_ADMIN_ANALYTICS,
  roles: import.meta.env.VITE_API_ADMIN_ROLES,
  currentPermissions: import.meta.env.VITE_API_ADMIN_PERMISSIONS,
  auditLogs: import.meta.env.VITE_API_ADMIN_AUDIT_LOGS,
  settings: import.meta.env.VITE_API_ADMIN_SETTINGS,
  profile: import.meta.env.VITE_API_ADMIN_PROFILE,
  password: import.meta.env.VITE_API_ADMIN_PASSWORD,
  passwordReset: import.meta.env.VITE_API_ADMIN_PASSWORD_RESET,
}

export function getAccessToken() {
  return window.sessionStorage.getItem(TOKEN_KEY)
}

export function setAccessToken(token) {
  if (token) window.sessionStorage.setItem(TOKEN_KEY, token)
  else window.sessionStorage.removeItem(TOKEN_KEY)
}

export function endpointIsConfigured(name) {
  return Boolean(API_ENDPOINTS[name])
}

function makeUrl(path, query) {
  const base = import.meta.env.VITE_API_BASE_URL
  if (!base) throw new ApiError('Set VITE_API_BASE_URL to connect the admin API.', { code: 'API_NOT_CONFIGURED' })
  const url = new URL(path, base.endsWith('/') ? base : `${base}/`)
  for (const [key, value] of Object.entries(query || {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  }
  return url
}

/**
 * @template T
 * @param {{ endpoint: string, method?: string, body?: unknown, query?: Record<string, unknown>, signal?: AbortSignal, authenticated?: boolean }} options
 * @returns {Promise<T>}
 */
export async function apiRequest({ endpoint, endpointPath, method = 'GET', body, query, signal, authenticated = true }) {
  const path = endpointPath || API_ENDPOINTS[endpoint]
  if (!path) throw new ApiError(`API endpoint is not configured: ${endpoint}`, { code: 'ENDPOINT_NOT_CONFIGURED' })
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (authenticated && getAccessToken()) headers.Authorization = `Bearer ${getAccessToken()}`

  let response
  try {
    response = await fetch(makeUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      credentials: 'include',
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('Unable to reach the admin API. Check the server and network.', { code: 'NETWORK_ERROR', details: error })
  }

  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined)
  if (!response.ok) {
    const message = payload?.message || payload?.error || responseMessage(response.status)
    if (response.status === 401 && authenticated) {
      setAccessToken(null)
      window.dispatchEvent(new CustomEvent('thozli:auth-expired'))
    }
    throw new ApiError(message, { status: response.status, code: payload?.code || `HTTP_${response.status}`, details: payload })
  }
  return /** @type {T} */ (payload)
}

function responseMessage(status) {
  if (status === 401) return 'Your admin session has expired. Sign in again.'
  if (status === 403) return 'You do not have permission to perform this action.'
  if (status === 404) return 'The requested admin resource was not found.'
  if (status === 422) return 'Some submitted information is invalid.'
  if (status >= 500) return 'The admin service is temporarily unavailable.'
  return `Request failed (${status}).`
}
