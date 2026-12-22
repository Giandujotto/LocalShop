import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppState } from '../domain/types';
import { Button, Chip, Field, FormError, IconButton, Txt } from '../ui/components';
import { useAction } from '../ui/feedback';
import { COLORS, SPACE } from '../ui/theme';

type Props = {
  label: string;
  /** Per il campo di aggiunta, es. "Nuova categoria". */
  addLabel: string;
  placeholder: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  /** Operazione che aggiunge la nuova voce ai dati. */
  create: (state: AppState, name: string) => AppState;
};

/** Scelta tra più voci, con un "+" per aggiungerne una senza uscire dalla scheda. */
export default function OptionPicker({ label, addLabel, placeholder, options, value, onChange, create }: Props) {
  const { act, busy } = useAction();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const toggle = () => {
    setAdding(!adding);
    setName('');
    setError(null);
  };

  const add = async () => {
    const failure = await act((state) => create(state, name));
    if (failure) return setError(failure);
    onChange(name.trim());
    toggle();
  };

  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <Txt variant="meta">{label}</Txt>
        <IconButton
          icon={adding ? 'close-circle' : 'add-circle'} label={adding ? 'Annulla' : addLabel}
          color={COLORS.accent} onPress={toggle}
        />
      </View>
      {adding && (
        <>
          <View style={styles.add}>
            <View style={styles.flex}>
              <Field
                label={addLabel} placeholder={placeholder} autoFocus value={name} returnKeyType="done"
                onChangeText={(text) => { setError(null); setName(text); }} onSubmitEditing={add}
              />
            </View>
            <Button kind="secondary" label="Aggiungi" onPress={add} disabled={busy || !name.trim()} />
          </View>
          <FormError message={error} />
        </>
      )}
      <View style={styles.options}>
        {options.map((option) => (
          <Chip key={option} label={option} active={value === option} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: SPACE.sm },
  header: { flexDirection: 'row', alignItems: 'center' },
  add: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm },
});
