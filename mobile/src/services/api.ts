import { API_URL } from "@/services/config";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as JSON, or as multipart when it is FormData. */
  body?: unknown;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** The server's error code (see backend/docs/API.md), or "network" when the server was not reached. */
    readonly code: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const TIMEOUT_MS = 35000;
const UPLOAD_TIMEOUT_MS = 90000;

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export function authHeaders(): Record<string, string> {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

function isFileReadFailure(cause: unknown) {
  const message = cause instanceof Error ? cause.message : String(cause ?? "");
  return /Missing ['"]READ['"] permission|FileSystemFile\.bytes|Could not read this file/i.test(message);
}

/** True only when the server was not reached. Request-building errors are not a missing connection. */
function isNetworkFailure(cause: unknown) {
  if (cause instanceof Error && cause.name === "AbortError") return true;
  const message = cause instanceof Error ? cause.message : String(cause ?? "");
  if (/FormData|BodyInit|Unsupported FormDataPart|READ permission|FileSystemFile\.bytes/i.test(message)) return false;
  if (cause instanceof TypeError) return true;
  // Expo reports a request it could not finish, a timeout included, as "fetch failed: ...".
  return /network request failed|failed to fetch|fetch failed|network error|internet/i.test(message);
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  retried = false
): Promise<T> {
  const { method = "GET", body } = options;
  const upload = body instanceof FormData;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), upload ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);

  let response: Response;
  let data;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      // For uploads, fetch sets the multipart content type and boundary itself.
      headers: { ...(upload ? {} : { "Content-Type": "application/json" }), ...authHeaders() },
      body: upload ? body : body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    // Read inside the time limit, or an answer that stops half way would keep the screen waiting for ever.
    data = await response.json().catch((cause) => {
      if (controller.signal.aborted) throw cause;
      return null;
    });
  } catch (cause) {
    const unreachable = controller.signal.aborted || isNetworkFailure(cause);
    // A phone that slept or changed network loses the requests on their way. Reading again is safe; saving is not.
    if (unreachable && method === "GET" && !retried) return apiRequest<T>(path, options, true);
    if (__DEV__) {
      if (unreachable) console.warn(`No answer from the server for ${path}`);
      else console.error(`API request to ${path} failed`, cause);
    }
    if (isFileReadFailure(cause)) {
      throw new ApiError("Could not read this file", 0, "file_read");
    }
    if (unreachable) {
      throw new ApiError("Could not reach the server. Check your connection and try again.", 0, "network");
    }
    throw new ApiError("Something went wrong. Please try again.", 0, "unknown");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    if (response.status === 401 && authToken) onUnauthorized?.();
    const code = typeof data?.code === "string" ? data.code : "unknown";
    if (code === "database" && method === "GET" && !retried) return apiRequest<T>(path, options, true);
    throw new ApiError(
      data?.message ?? "Something went wrong. Please try again.",
      response.status,
      code
    );
  }

  return data as T;
}
