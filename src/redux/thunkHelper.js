export function extractApiError(err, fallback = 'Request failed') {
  const details = err?.response?.data?.details;
  if (details && typeof details === 'object') {
    const flat = Object.values(details).flat().filter(Boolean).join('; ');
    if (flat) return flat;
  }
  return err?.response?.data?.message || err?.message || fallback;
}

export function createBlobUrlFromResponse(res) {
  return URL.createObjectURL(res.data);
}
