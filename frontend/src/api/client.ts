import { ApiResponse } from '../types/api';

const TOKEN_KEY = 'kafeflow_jwt';
const USER_KEY = 'kafeflow_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAuth(token: string, userJson: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, userJson);
}

export function getStoredUserJson(): string | null {
  return localStorage.getItem(USER_KEY);
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  status: number;
  errorCode?: string;

  constructor(message: string, status: number, errorCode?: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has('Content-Type') && rest.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      reqHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(path, { ...rest, headers: reqHeaders });
  const text = await res.text();
  let json: ApiResponse<T> | null = null;
  try {
    json = text ? (JSON.parse(text) as ApiResponse<T>) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    let message = json?.message || `Yêu cầu thất bại (${res.status})`;
    if (json?.data && typeof json.data === 'object' && !Array.isArray(json.data)) {
      const details = Object.values(json.data as Record<string, string>)
        .filter((v) => typeof v === 'string' && v.trim().length > 0);
      if (details.length > 0) {
        message = details.join('. ');
      }
    }
    throw new ApiError(message, res.status, json?.errorCode);
  }

  if (json && typeof json === 'object' && 'data' in json) {
    return json.data;
  }
  return json as unknown as T;
}

export function formatVnd(amount: number | undefined | null): string {
  const val = Number(amount ?? 0);
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(val);
}
