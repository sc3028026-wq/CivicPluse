import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://civicpluse-backend-828o.onrender.com/api";

export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export const resolveMediaUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${SERVER_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("mcs_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => api.get("/auth/me"),
  updateProfile: (data) => api.put("/auth/profile", data),
  getNotifications: () => api.get("/auth/notifications"),
  markNotificationRead: (id) => api.put(`/auth/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put("/auth/notifications/read-all"),
};

export const complaintAPI = {
  getPublicHome: () => api.get("/complaints/public/recent"),
  create: (formData) =>
    api.post("/complaints", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getAll: (params) => api.get("/complaints", { params }),
  getById: (id) => api.get(`/complaints/${id}`),
  track: (complaintId) =>
    api.get(`/complaints/track/${encodeURIComponent(complaintId.trim())}`),
  assign: (id, data) => api.put(`/complaints/${id}/assign`, data),
  updateStatus: (id, formData) =>
    api.put(`/complaints/${id}/status`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  submitFeedback: (id, data) => api.post(`/complaints/${id}/feedback`, data),
};

export const adminAPI = {
  getDashboard: () => api.get("/admin/dashboard"),
  getUsers: (params) => api.get("/admin/users", { params }),
  getComplaints: (params) => api.get("/admin/complaints", { params }),
  getDepartments: () => api.get("/admin/departments"),
};

export const analyticsAPI = {
  getOverview: () => api.get("/analytics/overview"),
  getCategories: () => api.get("/analytics/categories"),
  getWards: () => api.get("/analytics/wards"),
  getDepartments: () => api.get("/analytics/departments"),
  getTrends: () => api.get("/analytics/trends"),
  getInsights: (description) =>
    api.get("/analytics/insights", {
      params: description ? { description } : undefined,
    }),
};

export default api;
