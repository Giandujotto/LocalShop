import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { formatMoney, sumMoney } from '../domain/money';
import { deleteCustomer, openDebtsOf, saveCustomer } from '../domain/operations';
import { Button, Empty, Field, FormError, IconBadge, Sheet, Txt } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { shortDate } from '../ui/format';
import { COLORS, RADIUS, SPACE } from '../ui/theme';

export default function CustomersScreen() {
  const { customers, notes } = useApp();
  const { bottom } = useSafeAreaInsets();
  /** Nome del cliente aperto; stringa vuota per uno nuovo. */
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <View style={styles.flex}>
      <FlatList
        data={customers}
        keyExtractor={(name) => name}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const debt = sumMoney(openDebtsOf(notes, item).map((n) => n.amount));
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Apri la scheda"
              onPress={() => setEditing(item)}
              style={({ pressed }) => [styles.customer, pressed && styles.pressed]}
            >
              <IconBadge icon="person" color={debt > 0 ? COLORS.debt : COLORS.muted} />
              <Txt variant="strong" style={styles.flex}>{item}</Txt>
              {debt > 0
                ? <Txt variant="strong" color={COLORS.debt}>{formatMoney(debt)}</Txt>
                : <Txt variant="meta">Nessun debito</Txt>}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Empty icon="people-outline" title="Ancora nessun cliente" text="Aggiungi le persone a cui fai credito." />
        }
      />
      <View style={[styles.footer, { paddingBottom: bottom + SPACE.lg }]}>
        <Button label="Nuovo cliente" icon="person-add" onPress={() => setEditing('')} />
      </View>
      {editing !== null && <CustomerSheet current={editing || undefined} onClose={() => setEditing(null)} />}
    </View>
  );
}

function CustomerSheet({ current, onClose }: { current?: string; onClose: () => void }) {
  const { notes } = useApp();
  const { act, busy } = useAction();
  const { toast } = useFeedback();
  const [name, setName] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  const debts = current ? openDebtsOf(notes, current) : [];

  const finish = (failure: string | null, message: string) => {
    if (failure) return setError(failure);
    toast(message);
    onClose();
  };

  return (
    <Sheet title={current ?? 'Nuovo cliente'} onClose={onClose}>
      {debts.length > 0 && (
        <View style={styles.debts}>
          <Txt variant="meta">Debiti aperti</Txt>
          {debts.map((debt) => (
            <View key={debt.id} style={styles.debt}>
              <Txt style={styles.flex}>{shortDate(debt.date)}</Txt>
              <Txt variant="strong" color={COLORS.debt}>{formatMoney(debt.amount)}</Txt>
            </View>
          ))}
        </View>
      )}
      <Field label="Nome" placeholder="Es. Mario Rossi" autoCapitalize="words" value={name} onChangeText={setName} />
      <FormError message={error} />
      <Button
        label="Salva" icon="checkmark" disabled={busy}
        onPress={async () => finish(await act((state) => saveCustomer(state, name, current)), 'Cliente salvato')}
      />
      {current && (
        <Button
          kind="danger" label="Elimina cliente" icon="trash-outline" disabled={busy}
          onPress={async () => finish(await act((state) => deleteCustomer(state, current)), 'Cliente eliminato')}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  list: { padding: SPACE.lg, gap: SPACE.sm },
  customer: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.md, padding: SPACE.md,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
  },
  footer: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm },
  debts: { gap: SPACE.sm },
  debt: { flexDirection: 'row', gap: SPACE.md },
});
