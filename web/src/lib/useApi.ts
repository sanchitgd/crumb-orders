"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";

interface Result<T> {
  key: string;
  data?: T;
  error?: ApiError;
}

/**
 * Loads `path` and reloads whenever it changes. Pass null to wait.
 * Old data stays on screen while new data loads, so tables don't flicker.
 */
export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T>>({ key: "" });
  const key = path === null ? "" : `${path}#${version}`;

  useEffect(() => {
    if (path === null) return;
    let cancelled = false;
    api<T>(path)
      .then((data) => !cancelled && setResult({ key, data }))
      .catch((error: ApiError) => !cancelled && setResult((prev) => ({ key, data: prev.data, error })));
    return () => {
      cancelled = true;
    };
  }, [path, key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return {
    data: result.data,
    error: result.key === key ? result.error : undefined,
    loading: path !== null && result.key !== key,
    reload,
  };
}
