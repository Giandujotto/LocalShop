import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, StatusBar, Alert, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

export default function HomeScreen({ navigation }) {
  const { products, transactions, notes, markNotePaid, deleteNote } = useApp();
  const [notesExpanded, setNotesExpanded] = useState(true);

  const activeNotes = useMemo(() => notes.filter(n => !n.paid), [notes]);

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthTx = useMemo(
    () => transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }),
    [transactions]
  );

  const monthRevenue = useMemo(
    () => monthTx
      .filter(t => t.type === 'vendita')
      .reduce((sum, t) => sum + t.items.reduce((s, i) => s + parseFloat(i.price) * parseInt(i.quantity, 10), 0), 0),
    [monthTx]
  );

  const monthCost = useMemo(
    () => monthTx
      .filter(t => t.type === 'carico')
      .reduce((sum, t) => sum + (t.totalCost || 0), 0),
    [monthTx]
  );

  const inStockSum = useMemo(() => products.reduce((sum, p) => sum + (p.quantity || 0), 0), [products]);

  const handleMarkPaid = (note) => {
    const isDebt = note.isDebt || Boolean(note.debtName);
    const title = isDebt ? 'Estingui debito' : 'Segna come pagato';
    const description = isDebt
      ? `Il debito di ${note.debtName || note.text.replace('Debito di ', '')} (€${note.amount.toFixed(2)}) verrà estinto.`
      : `"${note.text}" (€${note.amount.toFixed(2)}) sarà segnata come pagata.`;

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${description}`)) {
        markNotePaid(note.id);
      }
      return;
    }

    Alert.alert(title, description, [
      { text: 'Annulla', style: 'cancel' },
      { text: isDebt ? 'Estingui' : 'Conferma', onPress: () => markNotePaid(note.id) },
    ]);
  };

  const handleDeleteNote = (note) => {
    Alert.alert('Elimina nota', 'Sei sicuro?', [
      { text: 'Annulla', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: () => deleteNote(note.id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Ionicons name="storefront" size={36} color={COLORS.accent} />
          </View>
          <Text style={styles.title}>LocalShop</Text>
          <Text style={styles.subtitle}>Gestione Negozio</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderTopColor: COLORS.accent }]}>
            <Ionicons name="trending-up" size={22} color={COLORS.accent} />
            <Text style={[styles.statValue, { color: COLORS.accent }]}>€{monthRevenue.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Vendite mese</Text>
          </View>
          <View style={[styles.statCard, { borderTopColor: COLORS.warning }]}>
            <Ionicons name="cart" size={22} color={COLORS.warning} />
            <Text style={[styles.statValue, { color: COLORS.warning }]}>€{monthCost.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Spesa mese</Text>
          </View>
          <View style={[styles.statCard, { borderTopColor: COLORS.info }]}>
            <Ionicons name="cube" size={22} color={COLORS.info} />
            <Text style={[styles.statValue, { color: COLORS.info }]}>{inStockSum}</Text>
            <Text style={styles.statLabel}>In stock</Text>
          </View>
        </View>

        {/* Notes Accordion */}
        <TouchableOpacity
          style={styles.notesHeader}
          onPress={() => setNotesExpanded(v => !v)}
          activeOpacity={0.8}
        >
          <View style={styles.notesHeaderLeft}>
            <Ionicons name="document-text" size={18} color={COLORS.warning} />
            <Text style={styles.notesTitle}>Note & Debiti</Text>
            {activeNotes.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{activeNotes.length}</Text>
              </View>
            )}
          </View>
          <Ionicons name={notesExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.textMuted} />
        </TouchableOpacity>

        {notesExpanded && (
          <View style={styles.notesBody}>
            {activeNotes.length === 0 ? (
              <Text style={styles.emptyText}>Nessuna nota attiva 🎉</Text>
            ) : (
              activeNotes.map(note => (
                <View key={note.id} style={styles.noteCard}>
                  <Ionicons name="alert-circle" size={20} color={COLORS.warning} style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.noteText}>{note.text}</Text>
                    <Text style={styles.noteAmount}>€{note.amount.toFixed(2)} · {new Date(note.date).toLocaleDateString('it-IT')}</Text>
                  </View>
                  <TouchableOpacity onPress={() => handleMarkPaid(note)} style={styles.noteBtn}>
                    <Ionicons
                      name={note.isDebt || note.debtName ? 'wallet-outline' : 'checkmark-circle'}
                      size={22}
                      color={note.isDebt || note.debtName ? COLORS.warning : COLORS.accent}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteNote(note)} style={styles.noteBtn}>
                    <Ionicons name="trash" size={20} color={COLORS.danger} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {/* Nav Cards */}
        <Text style={styles.sectionTitle}>Menu Principale</Text>
        <View style={styles.navGrid}>
          <TouchableOpacity
            style={[styles.navCard, { borderColor: COLORS.info }]}
            onPress={() => navigation.navigate('Inventario')}
            activeOpacity={0.85}
          >
            <View style={[styles.navIcon, { backgroundColor: COLORS.infoDim }]}>
              <Ionicons name="cube-outline" size={32} color={COLORS.info} />
            </View>
            <Text style={styles.navTitle}>Inventario</Text>
            <Text style={styles.navSub}>{products.length} prodotti</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navCard, { borderColor: COLORS.accent }]}
            onPress={() => navigation.navigate('Transazioni')}
            activeOpacity={0.85}
          >
            <View style={[styles.navIcon, { backgroundColor: COLORS.accentDim }]}>
              <Ionicons name="swap-horizontal" size={32} color={COLORS.accent} />
            </View>
            <Text style={styles.navTitle}>Transazioni</Text>
            <Text style={styles.navSub}>Vendita & Carico</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navCard, { borderColor: COLORS.warning }]}
            onPress={() => navigation.navigate('Storico')}
            activeOpacity={0.85}
          >
            <View style={[styles.navIcon, { backgroundColor: COLORS.warningDim }]}>
              <Ionicons name="time-outline" size={32} color={COLORS.warning} />
            </View>
            <Text style={styles.navTitle}>Storico</Text>
            <Text style={styles.navSub}>{transactions.length} transazioni</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 20, paddingBottom: 40 },

  header: { alignItems: 'center', marginBottom: 28, marginTop: 10 },
  logoWrap: {
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: COLORS.accentDim,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2, borderColor: COLORS.accent,
  },
  title: { fontSize: SIZES.xxl, fontWeight: '800', color: COLORS.text, letterSpacing: 1 },
  subtitle: { fontSize: SIZES.md, color: COLORS.textMuted, marginTop: 4 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    padding: 14, alignItems: 'center', borderTopWidth: 3,
  },
  statValue: { fontSize: SIZES.lg, fontWeight: '700', color: COLORS.text, marginTop: 6 },
  statLabel: { fontSize: SIZES.xs, color: COLORS.textMuted, marginTop: 2 },

  notesHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.card, borderRadius: SIZES.radius,
    padding: 14, marginBottom: 2,
    borderWidth: 1, borderColor: COLORS.border,
  },
  notesHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notesTitle: { fontSize: SIZES.base, fontWeight: '700', color: COLORS.text },
  badge: {
    backgroundColor: COLORS.warning, borderRadius: 10,
    paddingHorizontal: 7, paddingVertical: 1,
  },
  badgeText: { fontSize: SIZES.xs, fontWeight: '700', color: '#000' },

  notesBody: {
    backgroundColor: COLORS.surface, borderRadius: SIZES.radius,
    padding: 12, marginBottom: 20,
    borderWidth: 1, borderColor: COLORS.border,
  },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, paddingVertical: 10 },
  noteCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 8,
    padding: 12, marginBottom: 8,
    borderLeftWidth: 3, borderLeftColor: COLORS.warning,
  },
  noteText: { fontSize: SIZES.md, color: COLORS.text, fontWeight: '600' },
  noteAmount: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  noteBtn: { padding: 4, marginLeft: 6 },

  sectionTitle: { fontSize: SIZES.lg, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  navGrid: { gap: 12 },
  navCard: {
    backgroundColor: COLORS.card, borderRadius: SIZES.radiusLg,
    padding: 20, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, gap: 16,
  },
  navIcon: {
    width: 56, height: 56, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  navTitle: { fontSize: SIZES.lg, fontWeight: '700', color: COLORS.text },
  navSub: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
});
