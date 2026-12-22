import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { buildHistoryRows, type HistoryRow } from '../domain/history';
import { formatMoney, lineTotal, transactionTotal } from '../domain/money';
import { cancelTransaction } from '../domain/operations';
import type { Transaction } from '../domain/types';
import { Button, Empty, IconBadge, ScreenHeader, Sheet, Txt } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { dayName, monthName, plural, shortDate, time } from '../ui/format';
import { COLORS, RADIUS, SPACE } from '../ui/theme';

export default function HistoryScreen() {
  const { transactions } = useApp();
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<Transaction | null>(null);
  const rows = useMemo(() => buildHistoryRows(transactions, closed), [transactions, closed]);

  const toggle = (key: string) =>
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  return (
    <View style={styles.flex}>
      <ScreenHeader title="Storico" subtitle={plural(transactions.length, 'transazione', 'transazioni')} />
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={styles.list}
        renderItem={({ item }) =>
          item.kind === 'tx'
            ? <TransactionRow tx={item.tx} onPress={() => setSelected(item.tx)} />
            : <GroupRow row={item} onPress={() => toggle(item.key)} />
        }
        ListEmptyComponent={
          <Empty icon="receipt-outline" title="Ancora nessuna transazione" text="Vendite, carichi e spese compariranno qui." />
        }
      />
      {selected && <TransactionSheet tx={selected} onClose={() => setSelected(null)} />}
    </View>
  );
}

type Group = Exclude<HistoryRow, { kind: 'tx' }>;

function GroupRow({ row, onPress }: { row: Group; onPress: () => void }) {
  const title = {
    year: String(row.date.getFullYear()),
    month: monthName(row.date),
    day: dayName(row.date),
  }[row.kind];
  const variant = ({ year: 'title', month: 'heading', day: 'strong' } as const)[row.kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: row.open }}
      onPress={onPress}
      style={[styles.group, row.kind === 'month' && styles.month]}
    >
      <Ionicons name={row.open ? 'chevron-down' : 'chevron-forward'} size={16} color={COLORS.muted} />
      <Txt variant={variant} style={styles.flex}>{title}</Txt>
      {row.costs > 0 && <Txt variant="meta" color={COLORS.restock}>-{formatMoney(row.costs)}</Txt>}
      {row.sales > 0 && <Txt variant="meta" color={COLORS.sale}>+{formatMoney(row.sales)}</Txt>}
    </Pressable>
  );
}

const LOOKS = {
  vendita: { label: 'Vendita', cancel: 'Annulla vendita', canceled: 'Vendita annullata', icon: 'cart', color: COLORS.sale, sign: '+' },
  carico: { label: 'Carico', cancel: 'Annulla carico', canceled: 'Carico annullato', icon: 'archive', color: COLORS.restock, sign: '-' },
  spesa: { label: 'Spesa', cancel: 'Annulla spesa', canceled: 'Spesa annullata', icon: 'wallet', color: COLORS.restock, sign: '-' },
} as const;

function cancelMessage(tx: Transaction) {
  switch (tx.type) {
    case 'vendita':
      return `I pezzi venduti tornano in stock${tx.isDebt || tx.note ? ' e la nota collegata viene tolta dalla Home' : ''}. Non si può ripristinare.`;
    case 'carico':
      return 'I pezzi caricati vengono tolti dallo stock. Non si può ripristinare.';
    case 'spesa':
      return 'La spesa viene tolta dai totali. Non si può ripristinare.';
  }
}

function TransactionRow({ tx, onPress }: { tx: Transaction; onPress: () => void }) {
  const { icon, color, sign } = LOOKS[tx.type];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Apri per modificare o annullare"
      onPress={onPress}
      style={({ pressed }) => [styles.tx, pressed && styles.pressed]}
    >
      <IconBadge icon={icon} color={color} />
      <View style={styles.flex}>
        {tx.type !== 'spesa' && tx.items.map((item, i) => (
          <Txt key={i}>{item.quantity} × {item.name} <Txt variant="meta">{item.size}</Txt></Txt>
        ))}
        {tx.type === 'vendita' && tx.isDebt && <Txt variant="meta" color={COLORS.debt}>Debito di {tx.debtName}</Txt>}
        {tx.note ? <Txt variant={tx.type === 'spesa' ? 'body' : 'meta'}>{tx.note}</Txt> : null}
      </View>
      <View style={styles.amount}>
        <Txt variant="strong" color={color}>{sign}{formatMoney(transactionTotal(tx))}</Txt>
        <Txt variant="meta">{time(tx.date)}</Txt>
      </View>
    </Pressable>
  );
}

function TransactionSheet({ tx, onClose }: { tx: Transaction; onClose: () => void }) {
  const navigation = useNavigation();
  const { act, busy } = useAction();
  const { ask, showError, toast } = useFeedback();
  const look = LOOKS[tx.type];

  const edit = () => {
    onClose();
    navigation.navigate('ModificaTransazione', { id: tx.id });
  };

  const cancel = async () => {
    onClose();
    const yes = await ask({
      title: `${look.cancel}?`,
      message: cancelMessage(tx),
      confirm: 'Sì, annulla', cancel: 'No', danger: true,
    });
    if (!yes) return;
    const error = await act((state) => cancelTransaction(state, tx.id));
    if (error) showError(error);
    else toast(look.canceled);
  };

  return (
    <Sheet title={`${look.label} del ${shortDate(tx.date)}, ${time(tx.date)}`} onClose={onClose}>
      <View style={styles.items}>
        {tx.type === 'vendita' && tx.items.map((item, i) => (
              <Row key={i} left={`${item.quantity} × ${item.name} ${item.size}`} right={formatMoney(lineTotal(item))} />
            ))}
        {tx.type === 'carico' && tx.items.map((item, i) => <Row key={i} left={`${item.name} ${item.size}`} right={`${item.quantity} pz`} />)}
        {tx.note ? <Txt color={tx.type === 'spesa' ? COLORS.text : COLORS.muted}>{tx.note}</Txt> : null}
      </View>
      <View style={styles.total}>
        <Txt color={COLORS.muted}>{tx.type === 'vendita' ? 'Totale' : 'Spesa totale'}</Txt>
        <Txt variant="title">{formatMoney(transactionTotal(tx))}</Txt>
      </View>
      <Button label="Modifica" icon="pencil" onPress={edit} disabled={busy} />
      <Button kind="danger" label={look.cancel} icon="arrow-undo" onPress={cancel} disabled={busy} />
    </Sheet>
  );
}

const Row = ({ left, right }: { left: string; right: string }) => (
  <View style={styles.row}>
    <Txt style={styles.flex}>{left}</Txt>
    <Txt variant="strong">{right}</Txt>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  list: { paddingHorizontal: SPACE.lg, paddingBottom: SPACE.xxl, gap: SPACE.sm },
  group: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 44 },
  month: { borderTopWidth: 1, borderTopColor: COLORS.border },
  tx: {
    flexDirection: 'row', gap: SPACE.md, padding: SPACE.md,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
  },
  amount: { alignItems: 'flex-end' },
  items: { gap: SPACE.sm },
  row: { flexDirection: 'row', gap: SPACE.md },
  total: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
    borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACE.md,
  },
});
