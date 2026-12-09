import { useEffect } from 'react';
import { AppState } from 'react-native';

export function useStopPreviewOnBackground(stopFn: () => void): void {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background' || s === 'inactive') stopFn(); });
    return () => sub.remove();
  }, [stopFn]);
}
