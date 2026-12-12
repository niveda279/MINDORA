import axios from 'axios';

export const api = axios.create({ baseURL: '/api', withCredentials: true, timeout: 20000 });

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/')) {
      window.dispatchEvent(new Event('mindora:session-expired'));
    }
    return Promise.reject(err);
  },
);

export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  if (!err?.response) return 'Cannot reach Mindora right now. Check your connection.';
  return fallback;
}
