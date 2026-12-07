import { useCallback, useEffect, useRef, useState } from 'react';

const INITIAL_DELAY_MS = 120_000; // 2 minutos
const REPEAT_DELAY_MS = 600_000; // 10 minutos

export function useKofiPrompt() {
  const [isVisible, setIsVisible] = useState(false);
  const nextTriggerAtRef = useRef<number>(Date.now() + INITIAL_DELAY_MS);
  const timerRef = useRef<number | null>(null);

  const scheduleCheck = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const remaining = Math.max(0, nextTriggerAtRef.current - Date.now());
    timerRef.current = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        setIsVisible(true);
      }
    }, remaining);
  }, []);

  useEffect(() => {
    scheduleCheck();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() >= nextTriggerAtRef.current) {
          setIsVisible(true);
        } else {
          scheduleCheck();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [scheduleCheck]);

  const dismissPrompt = useCallback(() => {
    setIsVisible(false);
    nextTriggerAtRef.current = Date.now() + REPEAT_DELAY_MS;
    scheduleCheck();
  }, [scheduleCheck]);

  return {
    isVisible,
    dismissPrompt,
  };
}
