/**
 * API Client
 *
 * Communicates with skill-tree.brain-garden.io API.
 */

const API_BASE = process.env.SKILL_TREE_API || (process.env.NODE_ENV === 'development' ? 'http://localhost:3001/api' : 'https://skill-tree.brain-garden.io/api');

export const apiClient = {
  async get(path: string, token?: string): Promise<Response> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers,
    });
  },

  async post(path: string, body: unknown, token?: string): Promise<Response> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
  },
};
