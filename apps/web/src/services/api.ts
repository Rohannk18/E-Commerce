import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.response.use(response => {
  if (response.data?.success !== true) {
    throw new Error('Unexpected store response. Please try again.');
  }
  if (response.data.preview) window.dispatchEvent(new Event('catalogue-preview'));
  return response;
}, error => Promise.reject(new Error(error.response?.data?.message ||
  'Connection interrupted. Check your orders before retrying checkout.')));

export default api;
