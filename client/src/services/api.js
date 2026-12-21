import axios from 'axios';

const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Shared promise to prevent concurrent refresh-token race conditions
let refreshPromise = null;

// Refresh session cookie on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/logout')
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_URL}/auth/refresh`, {}, { withCredentials: true })
            .finally(() => {
              refreshPromise = null;
            });
        }

        await refreshPromise;
        return api(originalRequest);
      } catch (refreshError) {
        if (!originalRequest.url?.includes('/auth/me') && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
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

export const employerAPI = {
  getProfile: () => api.get('/employers/profile'),
  updateProfile: (data) => api.put('/employers/profile', data),
  getEmployerById: (id) => api.get(`/employers/${id}`),
  inviteWorker: (data) => api.post('/employers/invite', data),
};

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

export const assessmentAPI = {
  getAll: () => api.get('/assessments'),
  getMySchedule: () => api.get('/assessments/my-schedule'),
  getMyCertificates: () => api.get('/assessments/my-certificates'),
  getAdminAnalytics: () => api.get('/assessments/admin/analytics'),
  getFlaggedAttempts: () => api.get('/assessments/admin/flagged'),
  getQuestionsAdmin: (id) => api.get(`/assessments/${id}/questions`),
  addQuestion: (id, data) => api.post(`/assessments/${id}/questions`, data),
  updateQuestion: (id, questionId, data) => api.put(`/assessments/${id}/questions/${questionId}`, data),
  deleteQuestion: (id, questionId) => api.delete(`/assessments/${id}/questions/${questionId}`),
  verifyCertificate: (certificateId) => api.get(`/assessments/certificates/${certificateId}`),
  getById: (id) => api.get(`/assessments/${id}`),
  submit: (id, data) => api.post(`/assessments/${id}/submit`, data),
  getResults: () => api.get('/assessments/results'),
  create: (data) => api.post('/assessments', data),
};

export const jobAPI = {
  create: (data) => api.post('/jobs', data),
  getAll: (params) => api.get('/jobs', { params }),
  getPublic: (params) => api.get('/jobs/public', { params }),
  getById: (id) => api.get(`/jobs/${id}`),
  getMyJobs: (params) => api.get('/jobs/my-jobs', { params }),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
};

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

export const feedbackAPI = {
  submit: (data) => api.post('/feedback', data),
  getWorkerFeedback: (id) => api.get(`/feedback/worker/${id}`),
  getEmployerFeedback: (id) => api.get(`/feedback/employer/${id}`),
  getJobFeedback: (jobId) => api.get(`/feedback/job/${jobId}`),
};

export const matchingAPI = {
  getRecommendedWorkers: (jobId) => api.get(`/matching/workers/${jobId}`),
  getMatchBreakdown: (workerId, jobId) => api.get(`/matching/score/${workerId}/${jobId}`),
};

export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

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

export const chatAPI = {
  getConversations: () => api.get('/chat/conversations'),
  getMessages: (conversationId, params) => api.get(`/chat/conversations/${conversationId}/messages`, { params }),
  sendMessage: (data) => api.post('/chat/send', data),
  markAsRead: (conversationId) => api.put(`/chat/conversations/${conversationId}/read`),
  getUnreadCount: () => api.get('/chat/unread-count'),
};

export const portfolioAPI = {
  create: (data) => api.post('/portfolio', data),
  getMyProjects: () => api.get('/portfolio/my-projects'),
  getWorkerPortfolio: (workerId) => api.get(`/portfolio/worker/${workerId}`),
  update: (id, data) => api.put(`/portfolio/${id}`, data),
  delete: (id) => api.delete(`/portfolio/${id}`),
};

export const endorsementAPI = {
  endorse: (data) => api.post('/endorsements', data),
  remove: (id) => api.delete(`/endorsements/${id}`),
  getWorkerEndorsements: (workerId) => api.get(`/endorsements/worker/${workerId}`),
};

export const bookmarkAPI = {
  toggle: (jobId) => api.post('/bookmarks/toggle', { jobId }),
  getMyBookmarks: (params) => api.get('/bookmarks/my-bookmarks', { params }),
  getBookmarkedIds: () => api.get('/bookmarks/ids'),
  isBookmarked: (jobId) => api.get(`/bookmarks/${jobId}`),
};

export const analyticsAPI = {
  getWorkerAnalytics: () => api.get('/analytics/worker'),
  getEmployerAnalytics: () => api.get('/analytics/employer'),
};

export const disputeAPI = {
  raise: (data) => api.post('/disputes', data),
  getMyDisputes: () => api.get('/disputes/my-disputes'),
  getAll: (params) => api.get('/disputes/all', { params }),
  getEvidence: (id) => api.get(`/disputes/${id}/evidence`),
  resolve: (id, data) => api.put(`/disputes/${id}/resolve`, data),
};

export const leaderboardAPI = {
  getLeaderboard: (params) => api.get('/leaderboard', { params }),
  getRecommendations: (params) => api.get('/leaderboard/recommendations', { params }),
  getSkillGapAnalysis: () => api.get('/leaderboard/skill-gap'),
};

export const flashJobAPI = {
  create: (data) => api.post('/jobs/flash', data),
  getActive: () => api.get('/jobs/flash/active'),
  claim: (id) => api.post(`/jobs/flash/${id}/claim`),
};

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
