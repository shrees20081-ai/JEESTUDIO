import { Ga4EventEntry, WebVitalsSnapshot } from '../types';

const GA4_STORAGE_KEY = 'jeestudio_ga4_measurement_id';
const DEFAULT_MEASUREMENT_ID = 'G-JEESTUDIO4';

type Listener = (events: Ga4EventEntry[], measurementId: string) => void;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let activeMeasurementId =
  (typeof window !== 'undefined' && window.localStorage.getItem(GA4_STORAGE_KEY)) ||
  DEFAULT_MEASUREMENT_ID;

const eventLog: Ga4EventEntry[] = [];
const listeners = new Set<Listener>();
const loadedScriptIds = new Set<string>();

function notifyListeners() {
  const snapshot = [...eventLog];
  listeners.forEach((fn) => fn(snapshot, activeMeasurementId));
}

export function isValidGa4Id(id: string): boolean {
  return /^G-[A-Z0-9]{6,16}$/i.test(id.trim());
}

export function isLiveExternalGa4Id(id: string): boolean {
  return isValidGa4Id(id) && id.trim().toUpperCase() !== DEFAULT_MEASUREMENT_ID;
}

export function getMeasurementId(): string {
  return activeMeasurementId;
}

export function ensureGtagLoaded(measurementId: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer.push(args);
    };
  }

  const normalized = measurementId.trim().toUpperCase();
  if (isLiveExternalGa4Id(normalized) && !loadedScriptIds.has(normalized)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(normalized)}`;
    script.dataset.ga4Id = normalized;
    document.head.appendChild(script);
    loadedScriptIds.add(normalized);

    window.gtag('js', new Date());
    window.gtag('config', normalized, {
      send_page_view: false,
      app_name: 'JEESTUDIO',
    });
    return true;
  }

  if (!loadedScriptIds.has('base')) {
    window.gtag('js', new Date());
    window.gtag('config', normalized, {
      send_page_view: false,
      app_name: 'JEESTUDIO',
    });
    loadedScriptIds.add('base');
  }
  return isLiveExternalGa4Id(normalized);
}

export function setMeasurementId(nextId: string): boolean {
  const normalized = nextId.trim().toUpperCase();
  if (!isValidGa4Id(normalized)) return false;
  activeMeasurementId = normalized;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(GA4_STORAGE_KEY, normalized);
  }
  ensureGtagLoaded(normalized);
  trackGa4Event('ga4_config_updated', { measurement_id: normalized });
  return true;
}

export function trackGa4Event(
  eventName: string,
  params: Record<string, string | number | boolean> = {},
): Ga4EventEntry {
  const isLive = ensureGtagLoaded(activeMeasurementId);
  const cleanParams: Record<string, string | number | boolean> = {
    ...params,
    send_to: activeMeasurementId,
  };

  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, cleanParams);
  }

  const entry: Ga4EventEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    eventName,
    params: cleanParams,
    timestamp: new Date().toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    measurementId: activeMeasurementId,
    dispatchedToGtag: isLive,
  };

  eventLog.unshift(entry);
  if (eventLog.length > 40) {
    eventLog.pop();
  }
  notifyListeners();
  return entry;
}

export function subscribeGa4Events(listener: Listener): () => void {
  listeners.add(listener);
  listener([...eventLog], activeMeasurementId);
  return () => {
    listeners.delete(listener);
  };
}

export function clearGa4EventLog(): void {
  eventLog.length = 0;
  notifyListeners();
}

export function observeWebVitals(onUpdate: (vitals: WebVitalsSnapshot) => void): () => void {
  if (typeof window === 'undefined' || typeof performance === 'undefined') {
    return () => {};
  }

  const snapshot: WebVitalsSnapshot = {
    ttfbMs: null,
    domReadyMs: null,
    lcpMs: null,
    clsScore: 0,
  };

  const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (navEntries.length > 0) {
    const nav = navEntries[0];
    snapshot.ttfbMs = Math.max(1, Math.round(nav.responseStart - nav.requestStart));
    snapshot.domReadyMs = Math.max(1, Math.round(nav.domContentLoadedEventEnd - nav.startTime));
    onUpdate({ ...snapshot });
  }

  const observers: PerformanceObserver[] = [];

  if (typeof PerformanceObserver !== 'undefined') {
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          snapshot.lcpMs = Math.round(last.startTime);
          onUpdate({ ...snapshot });
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
      observers.push(lcpObserver);
    } catch {
      // Unsupported browser observer
    }

    try {
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === 'number') {
            snapshot.clsScore = Number((snapshot.clsScore + entry.value).toFixed(3));
          }
        }
        onUpdate({ ...snapshot });
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
      observers.push(clsObserver);
    } catch {
      // Unsupported browser observer
    }
  }

  return () => {
    observers.forEach((observer) => observer.disconnect());
  };
}
