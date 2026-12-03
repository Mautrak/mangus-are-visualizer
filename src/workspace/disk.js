async function request(url, { method, body, signal } = {}) {
  const response = await fetch(url, {
    method, signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'İstek tamamlanamadı.');
  return data;
}

export const list = () => request('/api/areas');
export const open = (filename, directory, signal) =>
  request(`/api/areas/${encodeURIComponent(filename)}?directory=${encodeURIComponent(directory)}`, { signal });
export const save = (filename, body) => request('/api/areas/' + encodeURIComponent(filename), { method: 'PUT', body });
export const create = (filename, directory) => request('/api/areas', { method: 'POST', body: { filename, directory } });
export const changeDirectory = (directory) => request('/api/directory', { method: 'POST', body: { directory } });
export const search = (query, signal) => request('/api/search?q=' + encodeURIComponent(query), { signal });
