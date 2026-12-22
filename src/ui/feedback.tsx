import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { DomainError } from '../domain/operations';
import type { AppState } from '../domain/types';
import { Button, Txt } from './components';
import { COLORS, RADIUS, SPACE } from './theme';

type Question = { title: string; message?: string; confirm: string; cancel?: string; danger?: boolean };

type FeedbackValue = {
  /** Finestra di conferma: si risolve in true solo se l'utente conferma. */
  ask: (question: Question) => Promise<boolean>;
  showError: (message: string) => void;
  /** Breve messaggio di riuscita che sparisce da solo. */
  toast: (message: string) => void;
};

const FeedbackContext = createContext<FeedbackValue | null>(null);

const TOAST_MS = 3000;

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const { top } = useSafeAreaInsets();
  const [question, setQuestion] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  const [toastText, setToastText] = useState<{ message: string } | null>(null);

  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toastText]);

  const value = useMemo<FeedbackValue>(() => {
    const ask = (q: Question) =>
      new Promise<boolean>((resolve) => {
        setQuestion({
          ...q,
          answer: (yes) => {
            setQuestion(null);
            resolve(yes);
          },
        });
      });
    return {
      ask,
      showError: (message) => void ask({ title: 'Operazione non riuscita', message, confirm: 'Ho capito' }),
      toast: (message) => setToastText({ message }),
    };
  }, []);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {toastText && (
        <View pointerEvents="none" style={[styles.toastWrap, { top: top + SPACE.sm }]}>
          <View style={styles.toast} accessibilityLiveRegion="polite">
            <Ionicons name="checkmark-circle" size={20} color={COLORS.bg} />
            <Txt variant="strong" color={COLORS.bg} style={styles.shrink}>{toastText.message}</Txt>
          </View>
        </View>
      )}
      {question && (
        <Modal
          visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent
          onRequestClose={() => question.answer(false)}
        >
          <View style={styles.scrim}>
            <View style={styles.dialog}>
              <Txt variant="heading">{question.title}</Txt>
              {question.message ? <Txt color={COLORS.muted}>{question.message}</Txt> : null}
              <View style={styles.actions}>
                {question.cancel && (
                  <Button kind="secondary" label={question.cancel} onPress={() => question.answer(false)} style={styles.action} />
                )}
                <Button
                  kind={question.danger ? 'danger' : 'primary'}
                  label={question.confirm}
                  onPress={() => question.answer(true)}
                  style={styles.action}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback va usato dentro FeedbackProvider');
  return value;
}

/**
 * Esegue un'operazione sui dati ignorando i doppi tocchi.
 * `act` restituisce null se è riuscita, altrimenti il messaggio da mostrare.
 */
export function useAction() {
  const { run } = useApp();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  const act = useCallback(async (operation: (state: AppState) => AppState): Promise<string | null> => {
    if (running.current) return 'Attendi la fine del salvataggio.';
    running.current = true;
    setBusy(true);
    try {
      await run(operation);
      return null;
    } catch (error) {
      if (error instanceof DomainError) return error.message;
      console.error(error);
      return 'Salvataggio non riuscito. I dati sono rimasti com’erano: controlla lo spazio libero e riprova.';
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [run]);

  return { act, busy };
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  toastWrap: { position: 'absolute', left: SPACE.lg, right: SPACE.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, backgroundColor: COLORS.sale,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md,
  },
  scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACE.xl, backgroundColor: COLORS.scrim },
  dialog: {
    width: '100%', maxWidth: 420, gap: SPACE.md, padding: SPACE.xl,
    borderRadius: RADIUS.lg, backgroundColor: COLORS.surface,
  },
  actions: { flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.sm },
  action: { flex: 1 },
});
