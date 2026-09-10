import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

declare const __APP_COMMIT_SHA__: string;

type Props = {
  children: ReactNode;
};

const CURRENT_COMMIT = typeof __APP_COMMIT_SHA__ === 'string' ? __APP_COMMIT_SHA__ : 'dev';
const UPDATE_CHECK_INTERVAL = 30 * 60 * 1000;

export default function AppUpdateBridge({ children }: Props) {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const hasControllerChangeRef = useRef(false);
  const lastUpdateCheckRef = useRef(0);
  const shortCommit = CURRENT_COMMIT.slice(0, 7);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const handleControllerChange = () => {
      if (hasControllerChangeRef.current) return;
      hasControllerChangeRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const attachWaitingWatcher = (registration: ServiceWorkerRegistration) => {
      if (registration.waiting) {
        setUpdateAvailable(true);
      }

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            setUpdateAvailable(true);
          }
        });
      });
    };

    const ensureRegistration = async (force = false) => {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) return;
        const isNewRegistration = registrationRef.current !== registration;
        registrationRef.current = registration;
        if (isNewRegistration) attachWaitingWatcher(registration);
        const now = Date.now();
        if (!force && now - lastUpdateCheckRef.current < UPDATE_CHECK_INTERVAL) return;
        lastUpdateCheckRef.current = now;
        await registration.update();
      } catch {
        // noop
      }
    };

    void ensureRegistration(true);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void ensureRegistration();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, []);

  const handleUpdate = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);

    try {
      const registration = registrationRef.current ?? await navigator.serviceWorker.getRegistration();
      registrationRef.current = registration ?? null;

      if (registration?.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        return;
      }

      await registration?.update();
      window.location.href = `${window.location.pathname}?update=${Date.now()}${window.location.hash}`;
    } catch {
      window.location.reload();
    }
  };

  return (
    <>
      {children}
      {updateAvailable && (
        <button
          type="button"
          onClick={handleUpdate}
          className="fixed bottom-4 right-4 z-[140] inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-black text-white shadow-2xl shadow-blue-500/30 transition hover:bg-blue-700"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Atualizando…' : 'Atualizar APP'}</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">{shortCommit}</span>
        </button>
      )}
    </>
  );
}
