import { currentToken, saveSession } from "./session";
import type { Problem } from "./types";

/** An error from the API, with the server's own message and any field errors. */
export class ApiError extends Error {
  constructor(public readonly problem: Problem) {
    super(problem.detail ?? problem.title ?? `Request failed (${problem.status})`);
  }
  get fieldErrors(): Record<string, string> {
    return this.problem.errors ?? {};
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = currentToken();
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError({ status: 0, title: "Can't reach the server", detail: "Check that the API is running." });
  }

  if (response.status === 401 && token) {
    saveSession(null); // expired or revoked: the app shell sends the user back to sign-in
  }
  if (!response.ok) {
    let problem: Problem = { status: response.status };
    try {
      problem = { ...problem, ...(await response.json()) };
    } catch {
      // not JSON (for example a proxy error page)
    }
    if (response.status === 403 && !problem.detail) problem.detail = "Your account can't do that.";
    if (response.status >= 500 && !problem.detail) problem.detail = "The server had a problem. Try again.";
    throw new ApiError(problem);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export const postJson = <T>(path: string, body: unknown) =>
  api<T>(path, { method: "POST", body: JSON.stringify(body) });
export const putJson = <T>(path: string, body: unknown) =>
  api<T>(path, { method: "PUT", body: JSON.stringify(body) });
export const patchJson = <T>(path: string, body: unknown) =>
  api<T>(path, { method: "PATCH", body: JSON.stringify(body) });
