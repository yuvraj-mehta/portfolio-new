import { useState, useEffect, useCallback, useRef } from "react";
import { getAllPlatformData, type AllPlatformStats } from "@/services/codingPlatformsApi";

let cache: AllPlatformStats | null = null;

export function useLiveCodingStats() {
  const [stats, setStats] = useState(cache);
  const [isLoading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController>();

  const refetch = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const next = await getAllPlatformData(controller.signal);
      if (request.current === controller) {
        cache = next;
        setStats(next);
        setFailed(false);
      }
    } catch {
      if (request.current === controller) setFailed(true);
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = undefined;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refetch();
    const poll = () => { if (!document.hidden) refetch(); };
    const timer = window.setInterval(poll, 300000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      request.current?.abort();
      request.current = undefined;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [refetch]);

  return { stats, isLoading, failed, refetch };
}
