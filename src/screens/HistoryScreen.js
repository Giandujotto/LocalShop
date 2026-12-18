import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, SectionList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];

function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function groupTransactions(transactions) {
  // Group by Year > Month > Day
  const byYear = {};
  for (const tx of transactions) {
    const d = new Date(tx.date);
    const year = d.getFullYear();
    const month = d.getMonth();
    const day = d.toDateString();
    if (!byYear[year]) byYear[year] = {};
    if (!byYear[year][month]) byYear[year][month] = {};
    if (!byYear[year][month][day]) byYear[year][month][day] = [];
    byYear[year][month][day].push(tx);
  }
  return byYear;
}

function TxCard({ tx }) {
  const isVendita = tx.type === 'vendita';
  const total = isVendita
    ? tx.items.reduce((s, i) => s + parseFloat(i.price) * parseInt(i.quantity, 10), 0)
    : tx.totalCost || 0;

  return (
    <View style={[styles.txCard, { borderLeftColor: isVendita ? COLORS.vendita : COLORS.carico }]}>
      <View style={[styles.txIcon, { backgroundColor: isVendita ? COLORS.dangerDim : COLORS.accentDim }]}>
        <Ionicons
          name={isVendita ? 'arrow-up-circle' : 'arrow-down-circle'}
          size={18}
          color={isVendita ? COLORS.vendita : COLORS.carico}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.txType}>{isVendita ? 'Vendita' : 'Carico'}</Text>
        {tx.isDebt && tx.debtName && (
          <View style={styles.debtBadge}>
            <Ionicons name="person" size={12} color={COLORS.warning} />
            <Text style={styles.debtBadgeText}>Debito di {tx.debtName}</Text>
          </View>
        )}
        {tx.items.map((item, idx) => (
          <Text key={idx} style={styles.txItem}>
            {item.quantity}× {item.name} {item.size}
            {isVendita ? ` @ €${parseFloat(item.price).toFixed(2)}` : ''}
          </Text>
        ))}
        {tx.note && (
          <View style={styles.txNote}>
            <Ionicons name="document-text" size={12} color={COLORS.warning} />
            <Text style={styles.txNoteText}>{tx.note}</Text>
          </View>
        )}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.txTotal, { color: isVendita ? COLORS.vendita : COLORS.carico }]}>
          {isVendita ? '+' : '-'}€{total.toFixed(2)}
        </Text>
        <Text style={styles.txTime}>
          {new Date(tx.date).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { transactions } = useApp();
  const [expandedYears, setExpandedYears] = useState({});
  const [expandedMonths, setExpandedMonths] = useState({});
  const [expandedDays, setExpandedDays] = useState({});

  const grouped = useMemo(() => groupTransactions(transactions), [transactions]);
  const years = Object.keys(grouped).sort((a, b) => b - a);

  const toggleYear = (y) => setExpandedYears(v => ({ ...v, [y]: !v[y] }));
  const toggleMonth = (k) => setExpandedMonths(v => ({ ...v, [k]: !v[k] }));
  const toggleDay = (k) => setExpandedDays(v => ({ ...v, [k]: !v[k] }));

  if (transactions.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="time-outline" size={60} color={COLORS.textDim} />
        <Text style={styles.emptyTitle}>Nessuna transazione</Text>
        <Text style={styles.emptySubtitle}>Le transazioni appariranno qui</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {years.map(year => {
        const yOpen = expandedYears[year] !== false; // default open
        const monthsInYear = Object.keys(grouped[year]).sort((a, b) => b - a);
        const yearTotal = monthsInYear.reduce((s, m) => {
          const days = Object.values(grouped[year][m]).flat();
          return s + days.reduce((ds, tx) => {
            if (tx.type === 'vendita') return ds + tx.items.reduce((is, i) => is + parseFloat(i.price) * parseInt(i.quantity, 10), 0);
            return ds;
          }, 0);
        }, 0);

        return (
          <View key={year}>
            <TouchableOpacity style={styles.yearHeader} onPress={() => toggleYear(year)} activeOpacity={0.8}>
              <Ionicons name={yOpen ? 'chevron-down' : 'chevron-forward'} size={16} color={COLORS.accent} />
              <Text style={styles.yearText}>{year}</Text>
              <Text style={styles.yearTotal}>Vendite: €{yearTotal.toFixed(2)}</Text>
            </TouchableOpacity>

            {yOpen && monthsInYear.map(month => {
              const monthKey = `${year}_${month}`;
              const mOpen = expandedMonths[monthKey] !== false;
              const daysInMonth = Object.keys(grouped[year][month]).sort((a, b) => new Date(b) - new Date(a));
              const monthTxs = daysInMonth.flatMap(d => grouped[year][month][d]);
              const monthSales = monthTxs.filter(t => t.type === 'vendita').reduce((s, t) => s + t.items.reduce((is, i) => is + parseFloat(i.price) * parseInt(i.quantity, 10), 0), 0);
              const monthCost = monthTxs.filter(t => t.type === 'carico').reduce((s, t) => s + (t.totalCost || 0), 0);

              return (
                <View key={monthKey} style={styles.monthBlock}>
                  <TouchableOpacity style={styles.monthHeader} onPress={() => toggleMonth(monthKey)} activeOpacity={0.8}>
                    <Ionicons name={mOpen ? 'chevron-down' : 'chevron-forward'} size={14} color={COLORS.warning} />
                    <Text style={styles.monthText}>{MONTHS[parseInt(month, 10)]}</Text>
                    <View style={{ flex: 1 }} />
                    <Text style={styles.monthSales}>+€{monthSales.toFixed(2)}</Text>
                    <Text style={styles.monthCost}> -€{monthCost.toFixed(2)}</Text>
                  </TouchableOpacity>

                  {mOpen && daysInMonth.map(day => {
                    const dayKey = `${monthKey}_${day}`;
                    const dOpen = expandedDays[dayKey] !== false;
                    const dayTxs = grouped[year][month][day];
                    const daySales = dayTxs.filter(t => t.type === 'vendita').reduce((s, t) => s + t.items.reduce((is, i) => is + parseFloat(i.price) * parseInt(i.quantity, 10), 0), 0);

                    return (
                      <View key={dayKey} style={styles.dayBlock}>
                        <TouchableOpacity style={styles.dayHeader} onPress={() => toggleDay(dayKey)} activeOpacity={0.8}>
                          <Ionicons name={dOpen ? 'chevron-down' : 'chevron-forward'} size={12} color={COLORS.textMuted} />
                          <Text style={styles.dayText}>{formatDate(dayTxs[0].date)}</Text>
                          <View style={{ flex: 1 }} />
                          <Text style={styles.dayCount}>{dayTxs.length} tx</Text>
                          <Text style={styles.daySales}> €{daySales.toFixed(2)}</Text>
                        </TouchableOpacity>
                        {dOpen && dayTxs.map(tx => <TxCard key={tx.id} tx={tx} />)}
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },

  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bg, gap: 12 },
  emptyTitle: { fontSize: SIZES.xl, fontWeight: '700', color: COLORS.textMuted },
  emptySubtitle: { fontSize: SIZES.md, color: COLORS.textDim },

  yearHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 3, borderLeftColor: COLORS.accent,
  },
  yearText: { fontSize: SIZES.xl, fontWeight: '800', color: COLORS.text, flex: 1 },
  yearTotal: { fontSize: SIZES.sm, color: COLORS.accent, fontWeight: '600' },

  monthBlock: { marginLeft: 12, marginBottom: 6 },
  monthHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.surface, borderRadius: 8,
    padding: 12, marginBottom: 6,
    borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 2, borderLeftColor: COLORS.warning,
  },
  monthText: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.text },
  monthSales: { fontSize: SIZES.sm, color: COLORS.carico, fontWeight: '700' },
  monthCost: { fontSize: SIZES.sm, color: COLORS.danger, fontWeight: '700' },

  dayBlock: { marginLeft: 12, marginBottom: 4 },
  dayHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 9, paddingHorizontal: 10,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  dayText: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.textMuted },
  dayCount: { fontSize: SIZES.xs, color: COLORS.textDim },
  daySales: { fontSize: SIZES.sm, color: COLORS.accent, fontWeight: '700' },

  txCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: COLORS.card, borderRadius: 8,
    padding: 12, marginBottom: 6, marginLeft: 8,
    borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 3,
  },
  txIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  txType: { fontSize: SIZES.sm, fontWeight: '700', color: COLORS.text, marginBottom: 3 },
  txItem: { fontSize: SIZES.sm, color: COLORS.textMuted },
  txNote: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  txNoteText: { fontSize: SIZES.xs, color: COLORS.warning, fontStyle: 'italic' },
  txTotal: { fontSize: SIZES.base, fontWeight: '800' },
  txTime: { fontSize: SIZES.xs, color: COLORS.textDim, marginTop: 2 },
  debtBadge: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4,
    backgroundColor: COLORS.warningDim, borderRadius: 6,
    paddingHorizontal: 7, paddingVertical: 3, marginBottom: 4,
  },
  debtBadgeText: { fontSize: SIZES.xs, color: COLORS.warning, fontWeight: '700' },
});
