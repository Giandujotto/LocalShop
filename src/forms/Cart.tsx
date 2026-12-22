import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatMoney, lineTotal } from '../domain/money';
import { quantityOf } from '../domain/operations';
import { Button, Empty, IconButton, Txt } from '../ui/components';
import { COLORS, RADIUS, SPACE } from '../ui/theme';
import LineSheet, { type Line } from './LineSheet';

/** Inserisce la riga al posto di `index` (o in fondo), unendola a quella uguale se c'è già. */
export function placeLine(lines: Line[], line: Line, index: number): Line[] {
  const rest = lines.filter((_, i) => i !== index);
  const twin = rest.findIndex((l) => l.productId === line.productId && l.price === line.price);
  if (twin >= 0) return rest.map((l, i) => (i === twin ? { ...l, quantity: l.quantity + line.quantity } : l));
  return index < lines.length ? lines.map((l, i) => (i === index ? line : l)) : [...lines, line];
}

type Props = {
  mode: 'vendita' | 'carico';
  lines: Line[];
  onChange: (lines: Line[]) => void;
  /** Pezzi totali disponibili per prodotto, senza contare il carrello. */
  stockFor: (productId: string) => number;
};

/** Elenco dei prodotti di una vendita o di un carico, con aggiunta e modifica delle righe. */
export default function Cart({ mode, lines, onChange, stockFor }: Props) {
  const [editing, setEditing] = useState<number | null>(null);
  const isSale = mode === 'vendita';
  const otherLines = lines.filter((_, i) => i !== editing);

  return (
    <View style={styles.cart}>
      {lines.length === 0 && (
        <Empty
          icon={isSale ? 'cart-outline' : 'archive-outline'}
          title={isSale ? 'Carrello vuoto' : 'Nessun prodotto nel carico'}
        />
      )}
      {lines.map((line, index) => (
        <View key={`${line.productId}_${line.price}`} style={styles.line}>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Modifica quantità o prezzo"
            onPress={() => setEditing(index)}
            style={styles.lineMain}
          >
            <View style={styles.flex}>
              <Txt variant="strong">{line.name}</Txt>
              <Txt variant="meta">
                {line.size} · {isSale ? `${line.quantity} × ${formatMoney(line.price)}` : `${line.quantity} pz`}
              </Txt>
            </View>
            {isSale && <Txt variant="strong">{formatMoney(lineTotal(line))}</Txt>}
          </Pressable>
          <IconButton
            icon="close" label={`Togli ${line.name}`}
            onPress={() => onChange(lines.filter((_, i) => i !== index))}
          />
        </View>
      ))}
      <Button kind="secondary" icon="add" label="Aggiungi prodotto" onPress={() => setEditing(lines.length)} />
      {editing !== null && (
        <LineSheet
          mode={mode}
          line={lines[editing]}
          availableFor={(id) => (isSale ? stockFor(id) - quantityOf(otherLines, id) : Infinity)}
          onSubmit={(line) => {
            onChange(placeLine(lines, line, editing));
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  cart: { gap: SPACE.sm },
  line: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md },
  lineMain: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md, paddingLeft: SPACE.lg,
  },
});
