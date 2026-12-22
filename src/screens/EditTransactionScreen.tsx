import { useHeaderHeight } from '@react-navigation/elements';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import ExpenseForm from '../forms/ExpenseForm';
import RestockForm from '../forms/RestockForm';
import SaleForm from '../forms/SaleForm';
import type { RootParams } from '../navigation/types';
import { Empty, Txt } from '../ui/components';
import { shortDate, time } from '../ui/format';
import { SPACE } from '../ui/theme';

const LABELS = { vendita: 'Vendita', carico: 'Carico', spesa: 'Spesa' } as const;

export default function EditTransactionScreen({ navigation, route }: NativeStackScreenProps<RootParams, 'ModificaTransazione'>) {
  const { transactions } = useApp();
  const { bottom } = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tx = transactions.find((t) => t.id === route.params.id);

  if (!tx) return <Empty icon="receipt-outline" title="Questa transazione non esiste più" />;

  const onSaved = () => navigation.goBack();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={styles.flex}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.xl }]}
      >
        <Txt variant="meta">
          {LABELS[tx.type]} del {shortDate(tx.date)}, ore {time(tx.date)}.
          {tx.type === 'spesa' ? '' : ' Le giacenze si aggiornano al salvataggio.'}
        </Txt>
        {tx.type === 'vendita' && <SaleForm original={tx} onSaved={onSaved} />}
        {tx.type === 'carico' && <RestockForm original={tx} onSaved={onSaved} />}
        {tx.type === 'spesa' && <ExpenseForm original={tx} onSaved={onSaved} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: SPACE.lg, gap: SPACE.lg },
});
