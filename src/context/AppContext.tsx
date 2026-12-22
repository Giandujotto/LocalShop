import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState } from '../domain/types';
import { loadState, saveState } from '../storage/storage';

type Operation = (state: AppState) => AppState;

type AppContextValue = AppState & {
  /** Applica un'operazione e la salva. Se qualcosa va storto lancia l'errore e i dati restano com'erano. */
  run: (operation: Operation) => Promise<void>;
};

type LoadStatus = 'loading' | 'ready' | 'error';

const AppContext = createContext<AppContextValue | null>(null);

type Props = {
  children: React.ReactNode;
  /** Mostrato finché i dati non sono pronti, o se la lettura fallisce. */
  fallback: (status: Exclude<LoadStatus, 'ready'>, retry: () => void) => React.ReactNode;
};

export function AppProvider({ children, fallback }: Props) {
  const [state, setState] = useState<AppState | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<AppState | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    try {
      const loaded = await loadState();
      latest.current = loaded;
      setState(loaded);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setFailed(false);
    load();
  };

  // Le operazioni vanno in coda: ognuna parte dal risultato della precedente,
  // e lo schermo si aggiorna solo dopo che il salvataggio è riuscito.
  const run = useCallback((operation: Operation) => {
    const result = queue.current.then(async () => {
      const current = latest.current;
      if (!current) throw new Error('Dati non ancora caricati');
      const next = operation(current);
      await saveState(current, next);
      latest.current = next;
      setState(next);
    });
    queue.current = result.catch(() => undefined);
    return result;
  }, []);

  const value = useMemo(() => (state ? { ...state, run } : null), [state, run]);

  if (!value) return <>{fallback(failed ? 'error' : 'loading', retry)}</>;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp va usato dentro AppProvider');
  return value;
}
