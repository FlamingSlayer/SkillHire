import axios from 'axios';

const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Shared promise to prevent concurrent refresh-token race conditions
let refreshPromise = null;

// Response interceptor — handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          const refreshToken = localStorage.getItem('refreshToken');
          if (!refreshToken) throw new Error('No refresh token');

          refreshPromise = axios
            .post(`${API_URL}/auth/refresh`, { refreshToken })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const res = await refreshPromise;
        const { accessToken, refreshToken: newRefreshToken } = res.data.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getPlatformStats: () => api.get('/auth/platform-stats'),
  getOAuthProviders: () => api.get('/auth/oauth/providers'),
  sendEmailVerificationOtp: () => api.post('/auth/email-verification/send'),
  confirmEmailVerificationOtp: (otp) => api.post('/auth/email-verification/confirm', { otp }),
  changePassword: (data) => api.post('/auth/change-password', data),
  deactivateAccount: () => api.post('/auth/deactivate-account'),
};

// ==================== WORKERS ====================
export const workerAPI = {
  getProfile: () => api.get('/workers/profile'),
  updateProfile: (data) => api.put('/workers/profile', data),
  getWorkerById: (id) => api.get(`/workers/${id}`),
  getPublicWorkers: (params) => api.get('/workers/public', { params }),
  searchWorkers: (params) => api.get('/workers/search', { params }),
  updatePrivacy: (data) => api.put('/workers/privacy', data),
  getGithubChallenge: (githubUsername) => api.post('/workers/github-challenge', { githubUsername }),
  syncGithub: (githubUsername) => api.post('/workers/sync-github', { githubUsername }),
  unlinkGithub: () => api.delete('/workers/unlink-github'),
};

// ==================== EMPLOYERS ====================
export const employerAPI = {
  getProfile: () => api.get('/employers/profile'),
  updateProfile: (data) => api.put('/employers/profile', data),
  getEmployerById: (id) => api.get(`/employers/${id}`),
  inviteWorker: (data) => api.post('/employers/invite', data),
};

// ==================== SKILLS ====================
export const skillAPI = {
  getAll: () => api.get('/skills'),
  create: (data) => api.post('/skills', data),
  update: (id, data) => api.put(`/skills/${id}`, data),
  delete: (id) => api.delete(`/skills/${id}`),
  addWorkerSkill: (data) => api.post('/skills/worker', data),
  updateWorkerSkill: (id, data) => api.put(`/skills/worker/${id}`, data),
  removeWorkerSkill: (id) => api.delete(`/skills/worker/${id}`),
  getMySkills: () => api.get('/skills/my-skills'),
  getDecayAlerts: () => api.get('/skills/decay-alerts'),
};

// ==================== ASSESSMENTS ====================
export const assessmentAPI = {
  getAll: () => api.get('/assessments'),
  getById: (id) => api.get(`/assessments/${id}`),
  submit: (id, data) => api.post(`/assessments/${id}/submit`, data),
  getResults: () => api.get('/assessments/results'),
  create: (data) => api.post('/assessments', data),
};

// ==================== JOBS ====================
export const jobAPI = {
  create: (data) => api.post('/jobs', data),
  getAll: (params) => api.get('/jobs', { params }),
  getPublic: (params) => api.get('/jobs/public', { params }),
  getById: (id) => api.get(`/jobs/${id}`),
  getMyJobs: (params) => api.get('/jobs/my-jobs', { params }),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
};

// ==================== APPLICATIONS ====================
export const applicationAPI = {
  apply: (data) => api.post('/applications/apply', data),
  getMyApplications: (params) => api.get('/applications/my-applications', { params }),
  getJobApplications: (jobId) => api.get(`/applications/job/${jobId}`),
  updateStatus: (id, status) => api.put(`/applications/${id}/status`, { status }),
  submitWork: (data) => api.post('/applications/submit-work', data),
  reviewSubmission: (id, data) => api.put(`/applications/submissions/${id}/review`, data),
  getMyAssignments: (params) => api.get('/applications/my-assignments', { params }),
  getJobSubmissions: (jobId) => api.get(`/applications/job/${jobId}/submissions`),
  withdraw: (id) => api.delete(`/applications/${id}`),
};

// ==================== FEEDBACK ====================
export const feedbackAPI = {
  submit: (data) => api.post('/feedback', data),
  getWorkerFeedback: (id) => api.get(`/feedback/worker/${id}`),
  getEmployerFeedback: (id) => api.get(`/feedback/employer/${id}`),
  getJobFeedback: (jobId) => api.get(`/feedback/job/${jobId}`),
};

// ==================== MATCHING ====================
export const matchingAPI = {
  getRecommendedWorkers: (jobId) => api.get(`/matching/workers/${jobId}`),
  getMatchBreakdown: (workerId, jobId) => api.get(`/matching/score/${workerId}/${jobId}`),
};

// ==================== NOTIFICATIONS ====================
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

// ==================== ADMIN ====================
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  suspendUser: (id) => api.put(`/admin/users/${id}/suspend`),
  activateUser: (id) => api.put(`/admin/users/${id}/activate`),
  getJobs: (params) => api.get('/admin/jobs', { params }),
  deleteJob: (id) => api.delete(`/admin/jobs/${id}`),
  getReports: (params) => api.get('/admin/reports', { params }),
  handleReport: (id, data) => api.put(`/admin/reports/${id}`, data),
  deleteFeedback: (id) => api.delete(`/admin/feedback/${id}`),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getSystemStatus: () => api.get('/admin/system-status'),
};

// ==================== CHAT ====================
export const chatAPI = {
  getConversations: () => api.get('/chat/conversations'),
  getMessages: (conversationId, params) => api.get(`/chat/conversations/${conversationId}/messages`, { params }),
  sendMessage: (data) => api.post('/chat/send', data),
  markAsRead: (conversationId) => api.put(`/chat/conversations/${conversationId}/read`),
  getUnreadCount: () => api.get('/chat/unread-count'),
};

// ==================== PORTFOLIO ====================
export const portfolioAPI = {
  create: (data) => api.post('/portfolio', data),
  getMyProjects: () => api.get('/portfolio/my-projects'),
  getWorkerPortfolio: (workerId) => api.get(`/portfolio/worker/${workerId}`),
  update: (id, data) => api.put(`/portfolio/${id}`, data),
  delete: (id) => api.delete(`/portfolio/${id}`),
};

// ==================== ENDORSEMENTS ====================
export const endorsementAPI = {
  endorse: (data) => api.post('/endorsements', data),
  remove: (id) => api.delete(`/endorsements/${id}`),
  getWorkerEndorsements: (workerId) => api.get(`/endorsements/worker/${workerId}`),
};

// ==================== BOOKMARKS ====================
export const bookmarkAPI = {
  toggle: (jobId) => api.post('/bookmarks/toggle', { jobId }),
  getMyBookmarks: (params) => api.get('/bookmarks/my-bookmarks', { params }),
  getBookmarkedIds: () => api.get('/bookmarks/ids'),
  isBookmarked: (jobId) => api.get(`/bookmarks/${jobId}`),
};

// ==================== ANALYTICS ====================
export const analyticsAPI = {
  getWorkerAnalytics: () => api.get('/analytics/worker'),
  getEmployerAnalytics: () => api.get('/analytics/employer'),
};

// ==================== DISPUTES ====================
export const disputeAPI = {
  raise: (data) => api.post('/disputes', data),
  getMyDisputes: () => api.get('/disputes/my-disputes'),
  getAll: (params) => api.get('/disputes/all', { params }),
  getEvidence: (id) => api.get(`/disputes/${id}/evidence`),
  resolve: (id, data) => api.put(`/disputes/${id}/resolve`, data),
};

// ==================== LEADERBOARD & RECOMMENDATIONS ====================
export const leaderboardAPI = {
  getLeaderboard: (params) => api.get('/leaderboard', { params }),
  getRecommendations: (params) => api.get('/leaderboard/recommendations', { params }),
  getSkillGapAnalysis: () => api.get('/leaderboard/skill-gap'),
};

// ==================== PART 2: UNIQUE KILLER FEATURES ====================

// ⚡ Flash Hire Micro-Tasks
export const flashJobAPI = {
  create: (data) => api.post('/jobs/flash', data),
  getActive: () => api.get('/jobs/flash/active'),
  claim: (id) => api.post(`/jobs/flash/${id}/claim`),
};

// ✨ AI Task Scoper & Price Estimator
export const aiScopeAPI = {
  generateScope: (prompt) => api.post('/jobs/ai-scope', { prompt }),
};

// Practical In-Browser Coding Sandbox
export const practicalChallengeAPI = {
  getAll: () => api.get('/practical-challenges'),
  getLanguages: () => api.get('/practical-challenges/languages'),
  getById: (id) => api.get(`/practical-challenges/${id}`),
  execute: (id, code, language = 'javascript', sampleOnly = false) =>
    api.post(`/practical-challenges/${id}/execute`, { code, language, sampleOnly }),
};

// Smart Escrow & Milestone Wallet
export const escrowAPI = {
  getWallet: () => api.get('/escrow/wallet'),
  getGateway: () => api.get('/escrow/gateway'),
  createTopUpOrder: (amount) => api.post('/escrow/topup/order', { amount }),
  verifyTopUp: (data) => api.post('/escrow/topup/verify', data),
  withdraw: (data) => api.post('/escrow/withdraw', data),
  release: (jobId) => api.post(`/escrow/release/${jobId}`),
  releaseMilestone: (jobId, milestoneIndex) =>
    api.post(`/escrow/release/${jobId}/milestone/${milestoneIndex}`),
  getByJob: (jobId) => api.get(`/escrow/job/${jobId}`),
};

// File Uploads (Chat attachments & deliverables)
export const uploadAPI = {
  uploadFile: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Saved Search Alerts
export const savedSearchAPI = {
  list: () => api.get('/saved-searches'),
  create: (data) => api.post('/saved-searches', data),
  remove: (id) => api.delete(`/saved-searches/${id}`),
};

// Interviews & Scheduling
export const interviewAPI = {
  schedule: (data) => api.post('/interviews', data),
  getMy: () => api.get('/interviews/my'),
  updateStatus: (id, status) => api.put(`/interviews/${id}/status`, { status }),
};

// Digital Contracts (Scope / IP / NDA acceptance)
export const contractAPI = {
  getByJob: (jobId) => api.get(`/contracts/job/${jobId}`),
  accept: (jobId) => api.post(`/contracts/job/${jobId}/accept`),
};

// Hourly Retainer Time Logs
export const timeLogAPI = {
  create: (data) => api.post('/time-logs', data),
  getByJob: (jobId) => api.get(`/time-logs/job/${jobId}`),
  review: (id, status) => api.put(`/time-logs/${id}/review`, { status }),
};

// Scope Change Orders
export const changeOrderAPI = {
  request: (jobId, data) => api.post(`/jobs/${jobId}/change-request`, data),
  respond: (jobId, requestId, status) => api.put(`/jobs/${jobId}/change-request/${requestId}`, { status }),
};

// Proposal Counter-Offers & Natural-Language Talent Search
export const talentSearchAPI = {
  nlSearch: (prompt) => api.post('/matching/nl-search', { prompt }),
};

export const proposalAPI = {
  sendCounterOffer: (applicationId, data) => api.put(`/applications/${applicationId}/counter-offer`, data),
  respondCounterOffer: (applicationId, decision) => api.put(`/applications/${applicationId}/counter-offer/respond`, { decision }),
};

export default api;
