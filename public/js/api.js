async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getDashboard: () => request('/api/dashboard'),
  getSettings: () => request('/api/settings'),
  saveSettings: (payload) => request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  listNotes: () => request('/api/notes'),
  getNote: (id) => request(`/api/notes/${encodeURIComponent(id)}`),
  createNote: (payload) => request('/api/notes', { method: 'POST', body: JSON.stringify(payload) }),
  updateNote: (id, payload) => request(`/api/notes/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteNote: (id) => request(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listFlashcards: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.noteId) qs.set('noteId', params.noteId);
    if (params.dueOnly) qs.set('dueOnly', 'true');
    if (params.status) qs.set('status', params.status);
    const q = qs.toString();
    return request(`/api/flashcards${q ? `?${q}` : ''}`);
  },
  reviewCard: (cardId, rating) =>
    request('/api/flashcards/review', { method: 'POST', body: JSON.stringify({ cardId, rating }) }),
  resetCard: (cardId) =>
    request('/api/flashcards/reset', { method: 'POST', body: JSON.stringify({ cardId }) }),
  listStories: () => request('/api/stories'),
  saveStory: (story) => request('/api/stories', { method: 'POST', body: JSON.stringify(story) }),
  deleteStory: (id) => request(`/api/stories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
