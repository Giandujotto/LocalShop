import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatMoney, moneyInput, parseMoney } from '../domain/money';
import { saveExpense } from '../domain/operations';
import type { Expense } from '../domain/types';
import { Button, Field, Txt } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { SPACE } from '../ui/theme';

type Props = {
  /** Spesa da modificare; se assente se ne registra una nuova. */
  original?: Expense;
  onSaved?: () => void;
};

export default function ExpenseForm({ original, onSaved }: Props) {
  const { act, busy } = useAction();
  const { toast, showError } = useFeedback();
  const [note, setNote] = useState(original?.note ?? '');
  const [amountText, setAmountText] = useState(original ? moneyInput(original.amount) : '');

  const save = async () => {
    const amount = parseMoney(amountText);
    if (amount === null) return showError('L’importo non è valido: scrivilo per esempio così: 24,90.');
    const error = await act((state) => saveExpense(state, { amount, note }, original?.id));
    if (error) return showError(error);
    toast(original ? 'Spesa aggiornata' : `Spesa registrata: ${formatMoney(amount)}`);
    if (!original) {
      setNote('');
      setAmountText('');
    }
    onSaved?.();
  };

  return (
    <View style={styles.form}>
      {!original && <Txt variant="meta">Per bollette, sacchetti e tutto ciò che non va in magazzino.</Txt>}
      <Field label="Per cosa" placeholder="Es. Bolletta luce" value={note} onChangeText={setNote} />
      <Field
        label="Importo (€)" placeholder="Es. 24,90" keyboardType="decimal-pad"
        value={amountText} onChangeText={setAmountText}
      />
      <Button
        label={original ? 'Salva modifiche' : 'Conferma spesa'} icon="checkmark"
        onPress={save} disabled={busy || !note.trim() || !amountText.trim()}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: SPACE.lg } });
