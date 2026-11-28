import { apiRequest, API_ENDPOINTS, ApiError, setAccessToken } from './apiClient.js'

function resourcePath(endpoint, params = {}) {
  let path = API_ENDPOINTS[endpoint]
  if (!path) return undefined
  for (const [key, value] of Object.entries(params)) {
    path = path.replaceAll(`:${key}`, encodeURIComponent(String(value)))
      .replaceAll(`{${key}}`, encodeURIComponent(String(value)))
  }
  return path
}

function request(endpoint, method = 'GET', { params, query, body, signal, authenticated = true } = {}) {
  return apiRequest({ endpoint, method, query, body, signal, authenticated, ...(params ? { endpointPath: resourcePath(endpoint, params) } : {}) })
}

// Route paths are configured by the backend owner through VITE_API_ADMIN_* variables.
// This module intentionally contains no guessed route URLs.
export const adminApi = {
  async login(credentials) {
    const result = await request('login', 'POST', { body: credentials, authenticated: false })
    if (result?.token) setAccessToken(result.token)
    return result
  },
  async logout() {
    try { return await request('logout', 'POST') } finally { setAccessToken(null) }
  },
  async currentAdmin(options) {
    const result = await request('me', 'GET', options)
    const admin = result?.admin || result
    if (!admin || typeof admin !== 'object' || typeof admin.id !== 'string' || typeof admin.role !== 'string') {
      throw new ApiError('Current-admin response must include an admin id and role.', { code: 'INVALID_RESPONSE' })
    }
    return { ...admin, name: admin.display_name || admin.name || admin.email }
  },
  refreshSession: (body) => request('refresh', 'POST', { body, authenticated: false }),
  async dashboard(query, options = {}) {
    const result = await request('dashboard', 'GET', { ...options, query })
    if (!result || typeof result !== 'object' || !Number.isFinite(Number(result.totalUsers)) || !Array.isArray(result.recentActivity)) {
      throw new ApiError('Dashboard response does not match the documented admin summary shape.', { code: 'INVALID_RESPONSE' })
    }
    return result
  },

  async users(query, options = {}) {
    const { pageSize, ...filters } = query || {}
    const result = await request('users', 'GET', { ...options, query: { ...filters, limit: pageSize || 25 } })
    if (!Array.isArray(result?.users) || result.users.some((user) => !user || typeof user.user_id !== 'string')) {
      throw new ApiError('User list response must contain a users array with user_id values.', { code: 'INVALID_RESPONSE' })
    }
    return {
      items: result.users.map((user) => ({
        ...user,
        id: user.user_id,
        name: user.display_name || user.user_id,
        email: user.user_id,
        status: user.subscription_status || 'No subscription',
      })),
      page: result.page,
      limit: result.limit,
      total: result.total,
    }
  },
  subscriptions: (query, options = {}) => request('subscriptions', 'GET', { ...options, query }),
  coinPurchases: (query, options = {}) => request('coinPurchases', 'GET', { ...options, query }),
  userSubscription: (userId, options = {}) => request('userSubscription', 'GET', { ...options, params: { userId } }),
  userCoinPurchases: (userId, options = {}) => request('userCoinPurchases', 'GET', { ...options, params: { userId } }),
  user: (id, options = {}) => request('userDetail', 'GET', { ...options, params: { id } }),
  updateUser: (id, body) => request('userDetail', 'PATCH', { params: { id }, body }),
  deleteUser: (id) => request('userDetail', 'DELETE', { params: { id } }),
  userActivity: (id, query, options = {}) => request('userActivity', 'GET', { ...options, params: { id }, query }),
  resetUserPassword: (id, body) => request('userPasswordReset', 'POST', { params: { id }, body }),
  setUserStatus: (id, status) => request('userStatus', 'PATCH', { params: { id }, body: { status } }),
  setUserRole: (id, roleId) => request('userRole', 'PATCH', { params: { id }, body: { roleId } }),

  verifications: (query, options = {}) => request('verificationRequests', 'GET', { ...options, query }),
  verification: (id, options = {}) => request('verificationDetail', 'GET', { ...options, params: { id } }),
  reviewVerification: (id, action, body) => request('verificationReview', 'POST', { params: { id }, body: { action, ...body } }),

  content: (query, options = {}) => request('content', 'GET', { ...options, query }),
  updateContent: (id, body) => request('contentDetail', 'PATCH', { params: { id }, body }),
  deleteContent: (id) => request('contentDetail', 'DELETE', { params: { id } }),
  reviewContent: (id, action, body) => request('contentReview', 'POST', { params: { id }, body: { action, ...body } }),
  setContentFeatured: (id, featured) => request('contentFeature', 'PATCH', { params: { id }, body: { featured } }),
  categories: (query, options = {}) => request('categories', 'GET', { ...options, query }),
  saveCategory: (body, id) => request('categories', id ? 'PATCH' : 'POST', { params: id ? { id } : undefined, body }),
  deleteCategory: (id) => request('categories', 'DELETE', { params: { id } }),
  tags: (query, options = {}) => request('tags', 'GET', { ...options, query }),
  saveTag: (body, id) => request('tags', id ? 'PATCH' : 'POST', { params: id ? { id } : undefined, body }),

  reports: (query, options = {}) => request('reports', 'GET', { ...options, query }),
  report: (id, options = {}) => request('reportDetail', 'GET', { ...options, params: { id } }),
  updateReport: (id, body) => request('reportDetail', 'PATCH', { params: { id }, body }),
  addReportNote: (id, body) => request('reportNotes', 'POST', { params: { id }, body }),

  notifications: (query, options = {}) => request('notifications', 'GET', { ...options, query }),
  sendNotification: (body) => request('notifications', 'POST', { body }),
  templates: (query, options = {}) => request('notificationTemplates', 'GET', { ...options, query }),
  saveTemplate: (body, id) => request('notificationTemplates', id ? 'PATCH' : 'POST', { params: id ? { id } : undefined, body }),
  analytics: (query, options = {}) => request('analytics', 'GET', { ...options, query }),

  roles: (query, options = {}) => request('roles', 'GET', { ...options, query }),
  saveRole: (body, id) => request('roles', id ? 'PATCH' : 'POST', { params: id ? { id } : undefined, body }),
  deleteRole: (id) => request('roles', 'DELETE', { params: { id } }),
  permissions: (options) => request('currentPermissions', 'GET', options),
  auditLogs: (query, options = {}) => request('auditLogs', 'GET', { ...options, query }),
  settings: (options) => request('settings', 'GET', options),
  updateSettings: (body) => request('settings', 'PATCH', { body }),
  updateProfile: (body) => request('profile', 'PATCH', { body }),
  changeAdminPassword: (body) => request('password', 'POST', { body }),
  requestPasswordReset: (body) => request('passwordReset', 'POST', { body, authenticated: false }),
}

export function apiResourcePath(endpoint, params) {
  return resourcePath(endpoint, params)
}
