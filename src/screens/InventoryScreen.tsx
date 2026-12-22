import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { formatMoney, moneyInput, parseMoney } from '../domain/money';
import { DEFAULT_CATEGORY_ICON, addProduct, deleteProduct, saveCategory, saveSize, updateProduct } from '../domain/operations';
import type { Product } from '../domain/types';
import OptionPicker from '../forms/OptionPicker';
import {
  Button, Chip, Empty, Field, FormError, IconBadge, IconButton, ScreenHeader, SearchField, Sheet, Txt, type IconName,
} from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { plural } from '../ui/format';
import { COLORS, RADIUS, SPACE } from '../ui/theme';

const ICON_COLORS: Partial<Record<IconName, string>> = { beer: COLORS.restock, 'fast-food': COLORS.debt };

export default function InventoryScreen() {
  const { products, categories, sizes } = useApp();
  const navigation = useNavigation();
  const [search, setSearch] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);

  // Un filtro rinominato o eliminato dalle impostazioni non deve nascondere tutto.
  const activeCategory = categories.some((c) => c.name === category) ? category : null;
  const activeSize = size !== null && sizes.includes(size) ? size : null;
  const query = search.trim().toLowerCase();
  const visible = products
    .filter((p) =>
      (!inStockOnly || p.quantity > 0) &&
      (!activeCategory || p.type === activeCategory) &&
      (!activeSize || p.size === activeSize) &&
      p.name.toLowerCase().includes(query))
    .sort((a, b) => b.quantity - a.quantity);
  const iconOf = (type: string) => (categories.find((c) => c.name === type)?.icon ?? DEFAULT_CATEGORY_ICON) as IconName;

  return (
    <View style={styles.flex}>
      <ScreenHeader
        title="Inventario"
        subtitle={plural(visible.length, 'prodotto', 'prodotti')}
        right={<IconButton icon="options" label="Categorie e formati" color={COLORS.text} onPress={() => navigation.navigate('Impostazioni')} />}
      />
      <View style={styles.search}>
        <SearchField placeholder="Cerca prodotto" value={search} onChangeText={setSearch} />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Chip label="In stock" icon="checkmark" active={inStockOnly} onPress={() => setInStockOnly((v) => !v)} />
          {categories.map((c) => (
            <Chip
              key={c.name} label={c.name} active={activeCategory === c.name}
              onPress={() => setCategory(activeCategory === c.name ? null : c.name)}
            />
          ))}
          {sizes.map((s) => (
            <Chip key={s} label={s} active={activeSize === s} onPress={() => setSize(activeSize === s ? null : s)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={visible}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Modifica prodotto"
            onPress={() => setEditing(item)}
            style={({ pressed }) => [styles.product, pressed && styles.pressed]}
          >
            <IconBadge icon={iconOf(item.type)} color={item.quantity > 0 ? ICON_COLORS[iconOf(item.type)] ?? COLORS.accent : COLORS.muted} />
            <View style={styles.flex}>
              <Txt variant="strong">{item.name}</Txt>
              <Txt variant="meta">{item.size} · {item.type} · {formatMoney(item.price)}</Txt>
            </View>
            <View style={styles.quantity}>
              <Txt variant="heading" color={item.quantity > 0 ? COLORS.text : COLORS.danger}>{item.quantity}</Txt>
              <Txt variant="meta">{item.quantity > 0 ? 'pezzi' : 'esaurito'}</Txt>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          products.length === 0
            ? <Empty icon="cube-outline" title="Ancora nessun prodotto" text="Aggiungi il primo, poi registra un carico per metterlo in stock." />
            : <Empty icon="search" title="Nessun prodotto trovato" text="Prova a togliere qualche filtro." />
        }
      />
      <View style={styles.add}>
        <Button label="Nuovo prodotto" icon="add" onPress={() => setEditing('new')} />
      </View>
      {editing && <ProductSheet product={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </View>
  );
}

function ProductSheet({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { categories, sizes } = useApp();
  const { act, busy } = useAction();
  const { ask, showError, toast } = useFeedback();
  const [name, setName] = useState(product?.name ?? '');
  const [priceText, setPriceText] = useState(product ? moneyInput(product.price) : '');
  const [size, setSize] = useState(product?.size ?? (sizes.includes('33ml') ? '33ml' : sizes[0]!));
  const [type, setType] = useState(product?.type ?? categories[0]!.name);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const price = parseMoney(priceText);
    if (price === null) return setError('Inserisci un prezzo valido, per esempio 1,50.');
    const draft = { name, price, size, type };
    const failure = await act((state) => (product ? updateProduct(state, product.id, draft) : addProduct(state, draft)));
    if (failure) return setError(failure);
    toast(product ? 'Prodotto aggiornato' : 'Prodotto aggiunto');
    onClose();
  };

  const remove = async () => {
    if (!product) return;
    onClose();
    const yes = await ask({
      title: `Eliminare ${product.name}?`,
      message: product.quantity > 0
        ? `Ne hai ancora ${product.quantity} in stock. Le transazioni passate restano nello storico.`
        : 'Le transazioni passate restano nello storico.',
      confirm: 'Elimina', cancel: 'Annulla', danger: true,
    });
    if (!yes) return;
    const failure = await act((state) => deleteProduct(state, product.id));
    if (failure) showError(failure);
  };

  return (
    <Sheet title={product ? 'Modifica prodotto' : 'Nuovo prodotto'} onClose={onClose}>
      <Field label="Nome" placeholder="Es. Pepsi" value={name} onChangeText={setName} />
      <Field label="Prezzo (€)" placeholder="Es. 1,50" keyboardType="decimal-pad" value={priceText} onChangeText={setPriceText} />
      <OptionPicker
        label="Categoria" addLabel="Nuova categoria" placeholder="Es. Gelati"
        options={categories.map((c) => c.name)} value={type} onChange={setType} create={saveCategory}
      />
      <OptionPicker
        label="Formato" addLabel="Nuovo formato" placeholder="Es. 1,5 L"
        options={sizes} value={size} onChange={setSize} create={saveSize}
      />
      <FormError message={error} />
      <Button label={product ? 'Salva modifiche' : 'Aggiungi prodotto'} icon="checkmark" onPress={save} disabled={busy} />
      {product && <Button kind="danger" label="Elimina prodotto" icon="trash-outline" onPress={remove} disabled={busy} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  search: { paddingHorizontal: SPACE.lg },
  filters: { paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md, gap: SPACE.sm },
  list: { paddingHorizontal: SPACE.lg, paddingBottom: 96, gap: SPACE.sm },
  product: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.md, padding: SPACE.md,
    backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
  },
  quantity: { alignItems: 'flex-end' },
  add: { position: 'absolute', right: SPACE.lg, bottom: SPACE.lg },
});
