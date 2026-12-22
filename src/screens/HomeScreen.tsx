import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { inMonth } from '../domain/history';
import { formatMoney, sumMoney, totalCosts, totalSales } from '../domain/money';
import { deleteNote, markNotePaid } from '../domain/operations';
import type { Note } from '../domain/types';
import { Awning, Button, Empty, IconBadge, IconButton, Txt } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { monthName, plural, shortDate } from '../ui/format';
import { COLORS, RADIUS, SPACE } from '../ui/theme';

export default function HomeScreen() {
  const { top } = useSafeAreaInsets();
  const navigation = useNavigation();
  const { products, transactions, notes } = useApp();
  const [notesOpen, setNotesOpen] = useState(true);

  const today = new Date();
  const month = inMonth(transactions, today);
  const pieces = products.reduce((sum, p) => sum + p.quantity, 0);
  const openNotes = notes.filter((n) => !n.paid);
  const debts = sumMoney(openNotes.filter((n) => n.isDebt).map((n) => n.amount));

  const openForm = (tab: 'vendita' | 'carico') =>
    navigation.navigate('Tabs', { screen: 'Transazioni', params: { tab } });

  return (
    <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: SPACE.xxl }}>
      <Awning />
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Txt variant="heading" accessibilityRole="header" style={styles.flex}>LocalShop</Txt>
          <IconButton icon="people" label="Clienti" color={COLORS.text} onPress={() => navigation.navigate('Clienti')} />
          <IconButton icon="options" label="Categorie e formati" color={COLORS.text} onPress={() => navigation.navigate('Impostazioni')} />
        </View>

        <View>
          <Txt color={COLORS.muted}>Vendite di {monthName(today).toLowerCase()}</Txt>
          <Txt variant="hero" adjustsFontSizeToFit numberOfLines={1}>{formatMoney(totalSales(month))}</Txt>
        </View>

        <View style={styles.stats}>
          <Stat label="Spesa del mese" value={formatMoney(totalCosts(month))} color={COLORS.restock} />
          <Stat label={`Pezzi, ${plural(products.length, 'prodotto', 'prodotti')}`} value={String(pieces)} color={COLORS.text} />
          <Stat label="Debiti aperti" value={formatMoney(debts)} color={COLORS.debt} />
        </View>

        <View style={styles.actions}>
          <Button label="Nuova vendita" icon="cart" onPress={() => openForm('vendita')} style={styles.flex} />
          <Button kind="secondary" label="Nuovo carico" icon="archive" onPress={() => openForm('carico')} style={styles.flex} />
        </View>

        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: notesOpen }}
            onPress={() => setNotesOpen((v) => !v)}
            style={styles.notesHeader}
          >
            <Txt variant="heading" style={styles.flex}>Note e debiti{openNotes.length > 0 ? ` (${openNotes.length})` : ''}</Txt>
            <Ionicons name={notesOpen ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.muted} />
          </Pressable>
          {notesOpen && (
            openNotes.length === 0
              ? <Empty icon="checkmark-done" title="Nessun conto in sospeso" />
              : <View style={styles.notes}>{openNotes.map((note) => <NoteRow key={note.id} note={note} />)}</View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const Stat = ({ label, value, color }: { label: string; value: string; color: string }) => (
  <View style={styles.stat}>
    <Txt variant="heading" color={color} adjustsFontSizeToFit numberOfLines={1}>{value}</Txt>
    <Txt variant="meta">{label}</Txt>
  </View>
);

function NoteRow({ note }: { note: Note }) {
  const { act, busy } = useAction();
  const { ask, showError, toast } = useFeedback();

  const settle = async () => {
    const yes = await ask({
      title: note.isDebt ? 'Debito saldato?' : 'Segnare come pagata?',
      message: `${note.text}: ${formatMoney(note.amount)}.`,
      confirm: note.isDebt ? 'Sì, saldato' : 'Sì, pagata',
      cancel: 'Annulla',
    });
    if (!yes) return;
    const error = await act((state) => markNotePaid(state, note.id));
    if (error) showError(error);
    else toast(note.isDebt ? 'Debito saldato' : 'Nota segnata come pagata');
  };

  const remove = async () => {
    const yes = await ask({
      title: 'Eliminare la nota?',
      message: 'La vendita resta nello storico.',
      confirm: 'Elimina', cancel: 'Annulla', danger: true,
    });
    if (!yes) return;
    const error = await act((state) => deleteNote(state, note.id));
    if (error) showError(error);
  };

  return (
    <View style={styles.note}>
      <IconBadge icon={note.isDebt ? 'person' : 'document-text'} color={note.isDebt ? COLORS.debt : COLORS.muted} />
      <View style={styles.flex}>
        <Txt variant="strong">{note.text}</Txt>
        <Txt variant="meta">{formatMoney(note.amount)} · {shortDate(note.date)}</Txt>
      </View>
      <IconButton icon="checkmark-circle" label="Segna come pagato" color={COLORS.sale} onPress={settle} disabled={busy} />
      <IconButton icon="trash-outline" label="Elimina nota" onPress={remove} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.sm, gap: SPACE.xl },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  stats: { flexDirection: 'row', gap: SPACE.lg },
  stat: { flex: 1, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACE.md },
  actions: { flexDirection: 'row', gap: SPACE.sm },
  notesHeader: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  notes: { gap: SPACE.sm, marginTop: SPACE.xs },
  note: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md, paddingVertical: SPACE.md, paddingLeft: SPACE.md, gap: SPACE.sm,
  },
});
