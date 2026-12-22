import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { formatMoney, moneyInput, parseMoney, parseQuantity, roundMoney } from '../domain/money';
import type { Product, SaleItem } from '../domain/types';
import { Button, Chip, Empty, Field, FormError, IconButton, SearchField, Sheet, Txt } from '../ui/components';
import { COLORS, SPACE } from '../ui/theme';

/** Riga di carrello: nei carichi il prezzo non viene usato. */
export type Line = SaleItem;

type Props = {
  mode: 'vendita' | 'carico';
  /** Riga da modificare; se assente si parte dalla scelta del prodotto. */
  line?: Line;
  /** Pezzi ancora aggiungibili: Infinity per i carichi. */
  availableFor: (productId: string) => number;
  onSubmit: (line: Line) => void;
  onClose: () => void;
};

export default function LineSheet({ mode, line, availableFor, onSubmit, onClose }: Props) {
  const [picked, setPicked] = useState<Line | undefined>(line);

  const pick = (product: Product) =>
    setPicked({
      productId: product.id, name: product.name, size: product.size,
      quantity: 1, price: product.price, defaultPrice: product.price,
    });

  return picked ? (
    <Details
      mode={mode} line={picked} isNew={!line} available={availableFor(picked.productId)}
      onSubmit={onSubmit} onClose={onClose}
    />
  ) : (
    <Picker mode={mode} availableFor={availableFor} onPick={pick} onClose={onClose} />
  );
}

type PickerProps = Pick<Props, 'mode' | 'availableFor' | 'onClose'> & { onPick: (product: Product) => void };

function Picker({ mode, availableFor, onPick, onClose }: PickerProps) {
  const { products } = useApp();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const selectable = products.filter((p) => availableFor(p.id) > 0);
  const found = selectable
    .filter((p) => p.name.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Sheet title="Scegli un prodotto" onClose={onClose} scroll={false}>
      <SearchField placeholder="Cerca prodotto" value={search} onChangeText={setSearch} />
      <FlatList
        data={found}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => onPick(item)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.flex}>
              <Txt variant="strong">{item.name}</Txt>
              <Txt variant="meta">
                {item.size} · {mode === 'vendita' ? `${availableFor(item.id)} disponibili` : `${item.quantity} in stock`}
              </Txt>
            </View>
            <Txt variant="strong">{formatMoney(item.price)}</Txt>
          </Pressable>
        )}
        ListEmptyComponent={
          selectable.length > 0 ? (
            <Empty icon="search" title="Nessun risultato" text={`Non c’è nessun prodotto che contiene “${search.trim()}”.`} />
          ) : (
            <Empty
              icon="cube-outline"
              title={mode === 'vendita' ? 'Niente da vendere' : 'Inventario vuoto'}
              text={mode === 'vendita' ? 'Registra un carico per avere pezzi in stock.' : 'Aggiungi prima i prodotti nell’Inventario.'}
            />
          )
        }
      />
    </Sheet>
  );
}

type DetailsProps = Pick<Props, 'mode' | 'onSubmit' | 'onClose'> & { line: Line; isNew: boolean; available: number };

function Details({ mode, line, isNew, available, onSubmit, onClose }: DetailsProps) {
  const [quantityText, setQuantityText] = useState(isNew && mode === 'carico' ? '' : String(line.quantity));
  const [priceText, setPriceText] = useState(moneyInput(line.price));
  const [error, setError] = useState<string | null>(null);
  const quantity = parseQuantity(quantityText);
  const listPrice = line.defaultPrice ?? line.price;

  const step = (delta: number) => {
    setError(null);
    setQuantityText(String(Math.min(available, Math.max(1, (quantity ?? 0) + delta))));
  };

  const submit = () => {
    const price = mode === 'vendita' ? parseMoney(priceText) : line.price;
    if (quantity === null) return setError('Inserisci una quantità valida.');
    if (quantity > available) return setError(`Ne puoi vendere al massimo ${available}.`);
    if (price === null) return setError('Inserisci un prezzo valido, per esempio 1,50.');
    onSubmit({ ...line, quantity, price });
  };

  return (
    <Sheet title={`${line.name} ${line.size}`} onClose={onClose}>
      <View style={styles.quantity}>
        <IconButton icon="remove-circle" label="Togli uno" color={COLORS.accent} onPress={() => step(-1)} disabled={(quantity ?? 0) <= 1} />
        <View style={styles.flex}>
          <Field
            label="Quantità"
            hint={mode === 'vendita' ? `${available} disponibili` : undefined}
            keyboardType="number-pad"
            value={quantityText}
            onChangeText={(text) => { setError(null); setQuantityText(text); }}
            placeholder="Es. 24"
            style={styles.quantityInput}
          />
        </View>
        <IconButton icon="add-circle" label="Aggiungi uno" color={COLORS.accent} onPress={() => step(1)} disabled={(quantity ?? 0) >= available} />
      </View>
      {mode === 'vendita' && (
        <>
          <Field
            label="Prezzo al pezzo (€)"
            hint={`listino ${formatMoney(listPrice)}`}
            keyboardType="decimal-pad"
            value={priceText}
            onChangeText={(text) => { setError(null); setPriceText(text); }}
          />
          <View style={styles.presets}>
            <Chip label="Gratis" active={parseMoney(priceText) === 0} onPress={() => setPriceText(moneyInput(0))} />
            <Chip label="Metà prezzo" active={false} onPress={() => setPriceText(moneyInput(roundMoney(listPrice / 2)))} />
            <Chip label="Listino" active={false} onPress={() => setPriceText(moneyInput(listPrice))} />
          </View>
        </>
      )}
      <FormError message={error} />
      <Button label={isNew ? 'Aggiungi' : 'Aggiorna'} icon="checkmark" onPress={submit} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { height: 420, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md },
  pressed: { opacity: 0.6 },
  quantity: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.xs },
  quantityInput: { textAlign: 'center' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
});
