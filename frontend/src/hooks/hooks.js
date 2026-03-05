import { useState, useEffect, useRef, useCallback } from 'react';

// Debounce hook
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// WebSocket event listener hook
export function useSocketEvent(socket, event, handler) {
  const savedHandler = useRef(handler);
  useEffect(() => { savedHandler.current = handler; }, [handler]);

  useEffect(() => {
    if (!socket || !event) return;
    const fn = (...args) => savedHandler.current(...args);
    socket.on(event, fn);
    return () => socket.off(event, fn);
  }, [socket, event]);
}

// Fetch with loading/error state
export function useFetch(fetchFn, deps = [], immediate = true) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError]   = useState(null);

  const execute = useCallback(async () => {
    setLoading(true); setError(null);
    try   { const d = await fetchFn(); setData(d); }
    catch (e) { setError(e?.response?.data?.error || e.message); }
    finally { setLoading(false); }
  }, deps); // eslint-disable-line

  useEffect(() => { if (immediate) execute(); }, [execute]);
  return { data, loading, error, refetch: execute };
}

// Live metrics via WebSocket with polling fallback
export function useLiveMetrics(socket, fetchFn, interval = 30000) {
  const [metrics, setMetrics] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Polling fallback
  useEffect(() => {
    fetchFn().then(d => { setMetrics(d); setLastUpdate(new Date()); }).catch(() => {});
    const id = setInterval(() => {
      fetchFn().then(d => { setMetrics(d); setLastUpdate(new Date()); }).catch(() => {});
    }, interval);
    return () => clearInterval(id);
  }, [interval]);

  // Live WS updates
  useSocketEvent(socket, 'metrics:update', (data) => {
    setMetrics(prev => ({ ...prev, live: data }));
    setLastUpdate(new Date());
  });

  return { metrics, lastUpdate };
}

// Countdown timer for next aggregation
export function useCountdown(seconds = 60) {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => {
      setRemaining(r => r <= 1 ? seconds : r - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [seconds]);
  return remaining;
}
