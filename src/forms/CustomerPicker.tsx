import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import { sameName, saveCustomer } from '../domain/operations';
import { Button, Empty, FormError, SearchField, Sheet, Txt } from '../ui/components';
import { useAction } from '../ui/feedback';
import { SPACE } from '../ui/theme';

type Props = { onPick: (name: string) => void; onClose: () => void };

/** Scelta del cliente; se la persona cercata non c'è, la si aggiunge al volo. */
export default function CustomerPicker({ onPick, onClose }: Props) {
  const { customers } = useApp();
  const { act, busy } = useAction();
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const typed = search.trim();
  const found = customers.filter((name) => name.toLowerCase().includes(typed.toLowerCase()));
  const canAdd = typed !== '' && !customers.some((name) => sameName(name, typed));

  const add = async () => {
    const failure = await act((state) => saveCustomer(state, typed));
    if (failure) setError(failure);
    else onPick(typed);
  };

  return (
    <Sheet title="Chi deve pagare?" onClose={onClose} scroll={false}>
      <SearchField placeholder="Cerca o scrivi un nome" value={search} onChangeText={setSearch} />
      {canAdd && <Button kind="secondary" icon="person-add" label={`Aggiungi “${typed}”`} onPress={add} disabled={busy} />}
      <FormError message={error} />
      <FlatList
        data={found}
        keyExtractor={(name) => name}
        keyboardShouldPersistTaps="handled"
        style={styles.list}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => onPick(item)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Txt variant="strong">{item}</Txt>
          </Pressable>
        )}
        ListEmptyComponent={
          customers.length === 0 && !typed
            ? <Empty icon="people-outline" title="Ancora nessun cliente" text="Scrivi un nome qui sopra per aggiungere il primo." />
            : null
        }
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { height: 340, flexShrink: 1 },
  row: { minHeight: 48, justifyContent: 'center', paddingVertical: SPACE.sm },
  pressed: { opacity: 0.6 },
});
