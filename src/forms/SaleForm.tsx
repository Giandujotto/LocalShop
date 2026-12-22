import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { formatMoney, itemsTotal } from '../domain/money';
import { availableForSale, saveSale } from '../domain/operations';
import type { Sale } from '../domain/types';
import { Button, Field, Txt } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { COLORS, SPACE } from '../ui/theme';
import Cart from './Cart';
import CustomerPicker from './CustomerPicker';

type Props = {
  /** Vendita da modificare; se assente se ne registra una nuova. */
  original?: Sale;
  onSaved?: () => void;
};

export default function SaleForm({ original, onSaved }: Props) {
  const { products } = useApp();
  const { act, busy } = useAction();
  const { toast, showError } = useFeedback();
  const [items, setItems] = useState(original?.items ?? []);
  const [note, setNote] = useState(original?.note ?? '');
  const [isDebt, setIsDebt] = useState(original?.isDebt ?? false);
  const [debtName, setDebtName] = useState(original?.debtName ?? '');
  const [choosing, setChoosing] = useState(false);
  const total = itemsTotal(items);

  const toggleDebt = () => {
    setIsDebt(!isDebt);
    if (!isDebt && !debtName) setChoosing(true);
  };

  const save = async () => {
    const error = await act((state) => saveSale(state, { items, note, isDebt, debtName }, original?.id));
    if (error) return showError(error);
    toast(original ? 'Vendita aggiornata' : `Vendita registrata: ${formatMoney(total)}`);
    if (!original) {
      setItems([]);
      setNote('');
      setIsDebt(false);
      setDebtName('');
    }
    onSaved?.();
  };

  return (
    <View style={styles.form}>
      <Cart mode="vendita" lines={items} onChange={setItems} stockFor={(id) => availableForSale(products, id, original)} />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDebt }}
        onPress={toggleDebt}
        style={styles.toggle}
      >
        <Ionicons name={isDebt ? 'checkbox' : 'square-outline'} size={24} color={isDebt ? COLORS.debt : COLORS.muted} />
        <Txt color={isDebt ? COLORS.debt : COLORS.text}>Non ha pagato: segna come debito</Txt>
      </Pressable>
      {isDebt && (
        <Button
          kind="secondary" icon="person" label={debtName ? `Deve pagare: ${debtName}` : 'Scegli la persona'}
          onPress={() => setChoosing(true)}
        />
      )}
      {choosing && (
        <CustomerPicker
          onPick={(name) => {
            setDebtName(name);
            setChoosing(false);
          }}
          onClose={() => setChoosing(false)}
        />
      )}
      <Field
        label="Nota" hint={isDebt ? 'facoltativa' : 'facoltativa, comparirà nella Home'}
        value={note} onChangeText={setNote} multiline
      />
      <View style={styles.total}>
        <Txt color={COLORS.muted}>Totale</Txt>
        <Txt variant="title">{formatMoney(total)}</Txt>
      </View>
      <Button
        label={original ? 'Salva modifiche' : 'Conferma vendita'} icon="checkmark"
        onPress={save} disabled={busy || items.length === 0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: SPACE.lg },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 44 },
  total: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
});
