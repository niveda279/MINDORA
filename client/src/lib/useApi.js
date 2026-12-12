import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from './api.js';

/** GET a resource and expose { data, error, loading, reload }. */
export function useApi(url, { skip = false } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!skip);

  const reload = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    try {
      const res = await api.get(url);
      setData(res.data);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (!skip) reload();
  }, [reload, skip]);

  return { data, error, loading, reload, setData };
}
