import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { moneyInput, parseMoney } from '../domain/money';
import { saveRestock } from '../domain/operations';
import type { Restock } from '../domain/types';
import { Button, Field } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { plural } from '../ui/format';
import { SPACE } from '../ui/theme';
import Cart from './Cart';
import type { Line } from './LineSheet';

type Props = {
  /** Carico da modificare; se assente se ne registra uno nuovo. */
  original?: Restock;
  onSaved?: () => void;
};

export default function RestockForm({ original, onSaved }: Props) {
  const { products } = useApp();
  const { act, busy } = useAction();
  const { toast, showError } = useFeedback();
  const [lines, setLines] = useState<Line[]>(() =>
    (original?.items ?? []).map((item) => ({ ...item, price: products.find((p) => p.id === item.productId)?.price ?? 0 }))
  );
  const [costText, setCostText] = useState(original ? moneyInput(original.totalCost) : '');

  const [note, setNote] = useState(original?.note ?? '');

  const save = async () => {
    const totalCost = costText.trim() ? parseMoney(costText) : 0;
    if (totalCost === null) return showError('La spesa non è valida: scrivila per esempio così: 24,90.');
    const items = lines.map(({ productId, name, size, quantity }) => ({ productId, name, size, quantity }));
    const error = await act((state) => saveRestock(state, { items, totalCost, note }, original?.id));
    if (error) return showError(error);
    toast(original ? 'Carico aggiornato' : `Carico registrato: ${plural(items.length, 'prodotto', 'prodotti')}`);
    if (!original) {
      setLines([]);
      setCostText('');
      setNote('');
    }
    onSaved?.();
  };

  return (
    <View style={styles.form}>
      <Cart mode="carico" lines={lines} onChange={setLines} stockFor={() => Infinity} />
      <Field
        label="Spesa totale (€)" hint="facoltativa" placeholder="Es. 24,90" keyboardType="decimal-pad"
        value={costText} onChangeText={setCostText}
      />
      <Field label="Nota" hint="facoltativa" value={note} onChangeText={setNote} multiline />
      <Button
        label={original ? 'Salva modifiche' : 'Conferma carico'} icon="checkmark"
        onPress={save} disabled={busy || lines.length === 0}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: SPACE.lg } });
