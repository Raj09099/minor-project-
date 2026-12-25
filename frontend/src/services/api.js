export function getApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  // When served directly by FastAPI or on a standard HTTP/HTTPS port, use same-origin relative URLs
  if (typeof window !== 'undefined' && (window.location.port === '8000' || !window.location.port)) {
    return '';
  }
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('skillledger_api_url') || localStorage.getItem('VITE_API_URL') || '';
    return stored.trim().replace(/\/+$/, '');
  }
  return '';
}

export function setApiBaseUrl(url) {
  if (typeof window !== 'undefined') {
    if (url && url.trim()) {
      localStorage.setItem('skillledger_api_url', url.trim().replace(/\/+$/, ''));
    } else {
      localStorage.removeItem('skillledger_api_url');
    }
  }
}

export const getFileUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${cleanPath}` : cleanPath;
};

function getHeaders(isFormData = false) {
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  const token = localStorage.getItem('skillledger_token') || localStorage.getItem('skillproof_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request(endpoint, options = {}) {
  const isFormData = options.body instanceof FormData;
  const config = {
    ...options,
    headers: {
      ...getHeaders(isFormData),
      ...options.headers,
    },
  };

  const base = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fullUrl = base ? `${base}${cleanEndpoint}` : cleanEndpoint;

  const response = await fetch(fullUrl, config);

  if (response.status === 401) {
    // If unauthorized, clear token and notify or redirect if needed
    if (window.location.pathname.startsWith('/worker') || 
        window.location.pathname.startsWith('/verifier') || 
        window.location.pathname.startsWith('/employer')) {
      localStorage.removeItem('skillledger_token');
      localStorage.removeItem('skillledger_user');
      localStorage.removeItem('skillproof_token');
      localStorage.removeItem('skillproof_user');
      window.location.href = '/login?expired=true';
    }
  }

  let data = null;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMsg = data && data.detail ? data.detail : (data && data.message ? data.message : 'An unexpected error occurred.');
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  getMe: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  deleteAccount: () => request('/api/auth/me', { method: 'DELETE' }),

  // Workers
  getWorkerProfile: () => request('/api/workers/me'),
  updateWorkerProfile: (profileData) => request('/api/workers/me', { method: 'PUT', body: JSON.stringify(profileData) }),
  getPublicWorkerProfile: (workerId) => request(`/api/workers/${workerId}`),

  // Skills
  getSkills: (workerId = null) => request(`/api/skills${workerId ? `?worker_id=${workerId}` : ''}`),
  createSkill: (skillData) => request('/api/skills', { method: 'POST', body: JSON.stringify(skillData) }),
  updateSkill: (skillId, skillData) => request(`/api/skills/${skillId}`, { method: 'PUT', body: JSON.stringify(skillData) }),
  deleteSkill: (skillId) => request(`/api/skills/${skillId}`, { method: 'DELETE' }),

  // Evidence
  getMyEvidence: () => request('/api/evidence/me'),
  getEvidenceDetail: (evidenceId) => request(`/api/evidence/${evidenceId}`),
  uploadEvidence: (formData) => request('/api/evidence', { method: 'POST', body: formData }),
  resubmitEvidence: (evidenceId, formData) => request(`/api/evidence/${evidenceId}/resubmit`, { method: 'PUT', body: formData }),
  deleteEvidence: (evidenceId) => request(`/api/evidence/${evidenceId}`, { method: 'DELETE' }),

  // Experience
  addExperience: (expData) => request('/api/experience', { method: 'POST', body: JSON.stringify(expData) }),
  updateExperience: (expId, expData) => request(`/api/experience/${expId}`, { method: 'PUT', body: JSON.stringify(expData) }),
  deleteExperience: (expId) => request(`/api/experience/${expId}`, { method: 'DELETE' }),

  // Verifier
  getVerificationStats: () => request('/api/verification/stats'),
  getPendingEvidence: () => request('/api/verification/pending'),
  getAllEvidenceReviews: (statusFilter) => request(`/api/verification/all${statusFilter ? `?status_filter=${statusFilter}` : ''}`),
  reviewEvidence: (evidenceId, reviewData) => request(`/api/verification/${evidenceId}/review`, { method: 'POST', body: JSON.stringify(reviewData) }),
  getReviewHistory: () => request('/api/verification/history'),
  getVerifierWorkers: () => request('/api/verification/workers'),

  // Employers
  getEmployerStats: () => request('/api/employers/stats'),
  searchWorkers: (params = {}) => {
    const query = new URLSearchParams();
    if (params.query) query.append('q', params.query);
    if (params.category && params.category !== 'all' && params.category !== 'All Categories') query.append('category', params.category);
    if (params.trade && params.trade !== 'all' && params.trade !== 'All Trades') query.append('trade', params.trade);
    if (params.location) query.append('location', params.location);
    if (params.lat != null) query.append('lat', params.lat);
    if (params.lng != null) query.append('lng', params.lng);
    if (params.max_distance_km) query.append('max_distance_km', params.max_distance_km);
    if (params.sort_by) query.append('sort_by', params.sort_by);
    if (params.verified_only) query.append('verified_only', 'true');
    if (params.min_exp) query.append('min_exp', params.min_exp);
    return request(`/api/employers/workers?${query.toString()}`);
  },
  getSavedProfiles: () => request('/api/employers/saved-profiles'),
  saveProfile: (workerId, notes = '') => request('/api/employers/saved-profiles', { method: 'POST', body: JSON.stringify({ worker_id: workerId, notes }) }),
  removeSavedProfile: (workerId) => request(`/api/employers/saved-profiles/${workerId}`, { method: 'DELETE' }),

  // Jobs / Work Orders
  createJob: (jobData) => request('/api/jobs', { method: 'POST', body: JSON.stringify(jobData) }),
  getCustomerJobs: () => request('/api/jobs/customer'),
  getWorkerJobs: () => request('/api/jobs/worker'),
  getJobDetail: (jobId) => request(`/api/jobs/${jobId}`),
  submitJobPhotos: (jobId, data) => request(`/api/jobs/${jobId}/photos`, { method: 'POST', body: JSON.stringify(data) }),
  uploadJobPhotoFile: (jobId, formData) => request(`/api/jobs/${jobId}/upload-photo`, { method: 'POST', body: formData }),
  completeJob: (jobId, data = {}) => request(`/api/jobs/${jobId}/complete`, { method: 'PUT', body: JSON.stringify(data) }),

  // Worker Verification Lifecycle
  submitWorkerVerification: () => request('/api/workers/me/submit-verification', { method: 'POST' }),
  getPendingWorkers: () => request('/api/verification/pending-workers'),
  updateWorkerVerificationStatus: (workerId, data) => request(`/api/verification/workers/${workerId}/status`, { method: 'PUT', body: JSON.stringify(data) }),
};

