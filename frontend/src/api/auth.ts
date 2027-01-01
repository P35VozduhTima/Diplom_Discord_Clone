import { apiRequest, type SessionResponse } from '@/api/client';
import { socket } from '@/api/socket';
import { useAuthStore } from '@/stores/auth';

function credentials(nickname: string, password: string): RequestInit {
  return { method: 'POST', body: JSON.stringify({ nickname, password }) };
}

export async function register(nickname: string, password: string) {
  const session = await apiRequest<SessionResponse>('/auth/register', credentials(nickname, password), {
    auth: false,
  });
  useAuthStore.getState().setSession(session.accessToken, session.user);
}

export async function login(nickname: string, password: string) {
  const session = await apiRequest<SessionResponse>('/auth/login', credentials(nickname, password), {
    auth: false,
  });
  useAuthStore.getState().setSession(session.accessToken, session.user);
}

export async function logout() {
  try {
    await apiRequest<void>('/auth/logout', { method: 'POST' }, { auth: false });
  } finally {
    socket.disconnect();
    useAuthStore.getState().clear();
  }
}
