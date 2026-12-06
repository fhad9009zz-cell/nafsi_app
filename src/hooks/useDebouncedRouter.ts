import { useCallback, useRef } from 'react';
import { type Href, useRouter } from 'expo-router';

const DEBOUNCE_MS = 450;

export function useDebouncedRouter() {
  const router = useRouter();
  const lastNavTimeRef = useRef<number>(0);

  const canNavigate = (): boolean => {
    const now = Date.now();
    if (now - lastNavTimeRef.current < DEBOUNCE_MS) {
      return false;
    }
    lastNavTimeRef.current = now;
    return true;
  };

  const pushDebounced = useCallback(
    (href: Href) => {
      if (!canNavigate()) return;
      router.push(href);
    },
    [router]
  );

  const replaceDebounced = useCallback(
    (href: Href) => {
      if (!canNavigate()) return;
      router.replace(href);
    },
    [router]
  );

  const backDebounced = useCallback(() => {
    if (!canNavigate()) return;
    if (router.canGoBack()) {
      router.back();
    }
  }, [router]);

  return {
    pushDebounced,
    replaceDebounced,
    backDebounced,
  };
}
