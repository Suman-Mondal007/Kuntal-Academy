import { api } from './api';

/**
 * Uploads FormData to an API endpoint with progress callback, cancel signal,
 * and automatic single retry on transient network error.
 */
export async function uploadWithProgress(
  endpoint,
  formData,
  { onProgress, signal, method = 'post', timeout = 60000 } = {}
) {
  const runRequest = () =>
    api.request({
      url: endpoint,
      method,
      data: formData,
      signal,
      timeout,
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (evt.total && typeof onProgress === 'function') {
          onProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
        }
      },
    });

  try {
    return await runRequest();
  } catch (err) {
    // Retry once only on transient network failure (not canceled or 4xx/5xx validation error)
    const isCanceled = err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError';
    const isNetwork = err?.message === 'Network Error' && !err?.response;
    if (!isCanceled && isNetwork) {
      return await runRequest();
    }
    throw err;
  }
}
