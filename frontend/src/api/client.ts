import { useAuthStore, type AuthUser } from '@/stores/auth';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface SessionResponse {
  accessToken: string;
  user: AuthUser;
}

interface RequestOptions {
  auth?: boolean;
}

async function send<T>(path: string, init: RequestInit, token: string | null): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`/api${path}`, { ...init, headers, credentials: 'include' });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      body?.code ?? 'ERROR',
      body?.message ?? response.statusText,
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

let refreshing: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  refreshing ??= send<SessionResponse>('/auth/refresh', { method: 'POST' }, null)
    .then((session) => {
      useAuthStore.getState().setSession(session.accessToken, session.user);
      return true;
    })
    .catch((error) => {
      if (error instanceof ApiError) {
        useAuthStore.getState().clear();
        return false;
      }
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  { auth = true }: RequestOptions = {},
): Promise<T> {
  const token = auth ? useAuthStore.getState().accessToken : null;
  try {
    return await send<T>(path, init, token);
  } catch (error) {
    if (!(auth && error instanceof ApiError && error.status === 401)) {
      throw error;
    }
    if (!(await refreshSession())) {
      throw error;
    }
    return send<T>(path, init, useAuthStore.getState().accessToken);
  }
}

export interface HealthResponse {
  status: 'ok';
  database: 'up';
  uptime: number;
}

export function fetchHealth() {
  return apiRequest<HealthResponse>('/health', {}, { auth: false });
}
