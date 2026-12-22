import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { deleteCategory, deleteSize, saveCategory, saveSize } from '../domain/operations';
import { Button, Field, FormError, Sheet, Txt } from '../ui/components';
import { useAction, useFeedback } from '../ui/feedback';
import { plural } from '../ui/format';
import { COLORS, RADIUS, SPACE } from '../ui/theme';

type Editing = { kind: 'category' | 'size'; name?: string };

export default function SettingsScreen() {
  const { products, categories, sizes } = useApp();
  const { bottom } = useSafeAreaInsets();
  const [editing, setEditing] = useState<Editing | null>(null);
  const uses = (count: number) => (count === 0 ? 'Non usato' : plural(count, 'prodotto', 'prodotti'));

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + SPACE.xl }]}>
      <Txt color={COLORS.muted}>Se cambi un nome, i prodotti che lo usano si aggiornano da soli.</Txt>
      <View style={styles.section}>
        <Txt variant="heading">Categorie</Txt>
        {categories.map(({ name }) => (
          <Item
            key={name} name={name} detail={uses(products.filter((p) => p.type === name).length)}
            onPress={() => setEditing({ kind: 'category', name })}
          />
        ))}
        <Button kind="secondary" icon="add" label="Nuova categoria" onPress={() => setEditing({ kind: 'category' })} />
      </View>
      <View style={styles.section}>
        <Txt variant="heading">Formati</Txt>
        {sizes.map((name) => (
          <Item
            key={name} name={name} detail={uses(products.filter((p) => p.size === name).length)}
            onPress={() => setEditing({ kind: 'size', name })}
          />
        ))}
        <Button kind="secondary" icon="add" label="Nuovo formato" onPress={() => setEditing({ kind: 'size' })} />
      </View>
      {editing && <EditSheet editing={editing} onClose={() => setEditing(null)} />}
    </ScrollView>
  );
}

type ItemProps = { name: string; detail: string; onPress: () => void };

const Item = ({ name, detail, onPress }: ItemProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityHint="Modifica o elimina"
    onPress={onPress}
    style={({ pressed }) => [styles.item, pressed && styles.pressed]}
  >
    <Txt variant="strong" style={styles.flex}>{name}</Txt>
    <Txt variant="meta">{detail}</Txt>
    <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
  </Pressable>
);

function EditSheet({ editing, onClose }: { editing: Editing; onClose: () => void }) {
  const { act, busy } = useAction();
  const { toast } = useFeedback();
  const [name, setName] = useState(editing.name ?? '');
  const [error, setError] = useState<string | null>(null);
  const isCategory = editing.kind === 'category';
  const current = editing.name;

  const finish = (failure: string | null, message: string) => {
    if (failure) return setError(failure);
    toast(message);
    onClose();
  };

  const save = async () =>
    finish(
      await act((state) => (isCategory ? saveCategory(state, name, current) : saveSize(state, name, current))),
      'Salvato'
    );

  const remove = async (target: string) =>
    finish(
      await act((state) => (isCategory ? deleteCategory(state, target) : deleteSize(state, target))),
      `${target}: eliminato`
    );

  const noun = isCategory ? 'categoria' : 'formato';
  return (
    <Sheet title={current ? `Modifica ${noun}` : `${isCategory ? 'Nuova' : 'Nuovo'} ${noun}`} onClose={onClose}>
      <Field label="Nome" placeholder={isCategory ? 'Es. Gelati' : 'Es. 1,5 L'} value={name} onChangeText={setName} />
      <FormError message={error} />
      <Button label="Salva" icon="checkmark" onPress={save} disabled={busy} />
      {current !== undefined && (
        <Button kind="danger" label="Elimina" icon="trash-outline" onPress={() => remove(current)} disabled={busy} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  content: { padding: SPACE.lg, gap: SPACE.xl },
  section: { gap: SPACE.sm },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 52,
    paddingHorizontal: SPACE.lg, backgroundColor: COLORS.surface, borderRadius: RADIUS.md,
  },
});
