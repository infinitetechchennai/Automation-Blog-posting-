import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

export const sitesApi = {
  getAll: () => api.get('/sites'),
  create: (data) => api.post('/sites', data),
  update: (id, data) => api.put(`/sites/${id}`, data),
  delete: (id) => api.delete(`/sites/${id}`),
  testConnection: (data) => api.post('/sites/test-connection', data),
  syncCategories: (id) => api.post(`/sites/${id}/sync`),
  createCategory: (id, name) => api.post(`/sites/${id}/categories`, { name }),
  updateCategory: (id, catId, name) => api.put(`/sites/${id}/categories/${catId}`, { name })
};

export const templatesApi = {
  getAll: () => api.get('/templates'),
  create: (data) => api.post('/templates', data),
  update: (id, data) => api.put(`/templates/${id}`, data),
  delete: (id) => api.delete(`/templates/${id}`)
};

export const jobsApi = {
  getAll: (params) => api.get('/jobs', { params }),
  getStats: () => api.get('/jobs/stats'),
  getById: (id) => api.get(`/jobs/${id}`),
  createBulk: (data) => api.post('/jobs/bulk', data),
  createManual: (data) => api.post('/jobs/manual', data),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
  generateSingle: (id) => api.post(`/jobs/${id}/generate`),
  generateAll: () => api.post('/jobs/generate-all'),
  schedule: (id, data) => api.post(`/jobs/${id}/schedule`, data),
  unschedule: (id) => api.post(`/jobs/${id}/unschedule`),
  bulkSchedule: (data) => api.post('/jobs/bulk-schedule', data)
};

export const settingsApi = {
  get: () => api.get('/settings'),
  save: (data) => api.post('/settings', data)
};

export default api;
