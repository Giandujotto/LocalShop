import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, DISPLAY_FONT, RADIUS, SPACE, tint } from './theme';

export type IconName = keyof typeof Ionicons.glyphMap;

// ---- Testo ----

type TxtProps = TextProps & { variant?: keyof typeof textStyles; color?: string };

export const Txt = ({ variant = 'body', color, style, ...props }: TxtProps) => (
  <Text {...props} style={[textStyles[variant], color ? { color } : null, style]} />
);

const textStyles = StyleSheet.create({
  hero: { fontFamily: DISPLAY_FONT, fontSize: 44, lineHeight: 52, color: COLORS.text },
  title: { fontFamily: DISPLAY_FONT, fontSize: 28, lineHeight: 34, color: COLORS.text },
  heading: { fontFamily: DISPLAY_FONT, fontSize: 19, lineHeight: 25, color: COLORS.text },
  strong: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: COLORS.text },
  body: { fontSize: 15, lineHeight: 21, color: COLORS.text },
  meta: { fontSize: 13, lineHeight: 18, color: COLORS.muted },
});

// ---- Pulsanti ----

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, icon, kind = 'primary', disabled, style }: ButtonProps) {
  const color = { primary: COLORS.onAccent, secondary: COLORS.text, danger: COLORS.danger }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[kind], (pressed || disabled) && styles.dimmed, style]}
    >
      {icon && <Ionicons name={icon} size={20} color={color} />}
      <Txt variant="strong" color={color} style={styles.buttonLabel}>{label}</Txt>
    </Pressable>
  );
}

type IconButtonProps = { icon: IconName; label: string; onPress: () => void; color?: string; disabled?: boolean };

export const IconButton = ({ icon, label, onPress, color = COLORS.muted, disabled }: IconButtonProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [styles.iconButton, (pressed || disabled) && styles.dimmed]}
  >
    <Ionicons name={icon} size={22} color={color} />
  </Pressable>
);

type ChipProps = { label: string; active: boolean; onPress: () => void; icon?: IconName };

export const Chip = ({ label, active, onPress, icon }: ChipProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: active }}
    onPress={onPress}
    style={[styles.chip, active && styles.chipActive]}
  >
    {icon && <Ionicons name={icon} size={16} color={active ? COLORS.onAccent : COLORS.muted} />}
    <Txt color={active ? COLORS.onAccent : COLORS.text}>{label}</Txt>
  </Pressable>
);

type SegmentedProps<T extends string> = {
  value: T;
  options: { value: T; label: string; icon: IconName }[];
  onChange: (value: T) => void;
};

export const Segmented = <T extends string>({ value, options, onChange }: SegmentedProps<T>) => (
  <View style={styles.segmented}>
    {options.map((option) => {
      const active = option.value === value;
      return (
        <Pressable
          key={option.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          onPress={() => onChange(option.value)}
          style={[styles.segment, active && styles.segmentActive]}
        >
          <Ionicons name={option.icon} size={18} color={active ? COLORS.bg : COLORS.muted} />
          <Txt variant="strong" color={active ? COLORS.bg : COLORS.muted}>{option.label}</Txt>
        </Pressable>
      );
    })}
  </View>
);

// ---- Campi ----

type FieldProps = TextInputProps & { label: string; hint?: string };

export const Field = ({ label, hint, style, ...props }: FieldProps) => (
  <View style={styles.field}>
    <Txt variant="meta">{label}{hint ? ` · ${hint}` : ''}</Txt>
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={COLORS.muted}
      selectionColor={COLORS.accent}
      {...props}
      style={[styles.input, style]}
    />
  </View>
);

export const SearchField = (props: TextInputProps & { onChangeText: (text: string) => void }) => (
  <View style={styles.search}>
    <Ionicons name="search" size={18} color={COLORS.muted} />
    <TextInput
      accessibilityLabel={props.placeholder}
      placeholderTextColor={COLORS.muted}
      selectionColor={COLORS.accent}
      autoCorrect={false}
      {...props}
      style={styles.searchInput}
    />
    {props.value ? (
      <IconButton icon="close-circle" label="Cancella ricerca" onPress={() => props.onChangeText('')} />
    ) : null}
  </View>
);

export const FormError = ({ message }: { message: string | null }) =>
  message ? <Txt color={COLORS.danger} accessibilityLiveRegion="polite">{message}</Txt> : null;

// ---- Struttura ----

type HeaderProps = { title: string; subtitle?: string; right?: React.ReactNode };

export function ScreenHeader({ title, subtitle, right }: HeaderProps) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + SPACE.lg }]}>
      <View style={styles.flex}>
        <Txt variant="title" accessibilityRole="header">{title}</Txt>
        {subtitle ? <Txt variant="meta">{subtitle}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

/** La tenda a strisce del negozio, la stessa dell'icona. */
export function Awning() {
  const { width } = useWindowDimensions();
  const stripes = Math.max(7, Math.round(width / 44) | 1);
  return (
    <View style={styles.awning} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: stripes }, (_, i) => (
        <View key={i} style={[styles.stripe, { backgroundColor: i % 2 ? COLORS.text : COLORS.accent }]} />
      ))}
    </View>
  );
}

type EmptyProps = { icon: IconName; title: string; text?: string; children?: React.ReactNode };

export const Empty = ({ icon, title, text, children }: EmptyProps) => (
  <View style={styles.empty}>
    <Ionicons name={icon} size={40} color={COLORS.border} />
    <Txt variant="heading" style={styles.centered}>{title}</Txt>
    {text ? <Txt variant="meta" style={styles.centered}>{text}</Txt> : null}
    {children}
  </View>
);

export const IconBadge = ({ icon, color }: { icon: IconName; color: string }) => (
  <View style={[styles.badge, { backgroundColor: tint(color) }]}>
    <Ionicons name={icon} size={20} color={color} />
  </View>
);

type SheetProps = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** false se il contenuto ha già una sua lista scorrevole. */
  scroll?: boolean;
};

/** Pannello dal basso. Si monta solo quando serve, così ogni apertura parte da uno stato pulito. */
export function Sheet({ title, onClose, children, scroll = true }: SheetProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.sheetRoot}>
        <Pressable accessibilityLabel="Chiudi" style={styles.sheetScrim} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: bottom + SPACE.lg }]}>
          <View style={styles.sheetHeader}>
            <Txt variant="heading" style={styles.flex} numberOfLines={2}>{title}</Txt>
            <IconButton icon="close" label="Chiudi" onPress={onClose} />
          </View>
          {scroll ? (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.sheetContent, styles.shrink]}>{children}</View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  dimmed: { opacity: 0.55 },
  centered: { textAlign: 'center' },

  button: {
    minHeight: 52, borderRadius: RADIUS.md, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.sm,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm,
  },
  buttonLabel: { flexShrink: 1, textAlign: 'center' },
  primary: { backgroundColor: COLORS.accent },
  secondary: { backgroundColor: COLORS.raised },
  danger: { backgroundColor: tint(COLORS.danger) },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },

  chip: {
    minHeight: 40, paddingHorizontal: 14, borderRadius: RADIUS.pill, flexDirection: 'row',
    alignItems: 'center', gap: 6, backgroundColor: COLORS.raised,
  },
  chipActive: { backgroundColor: COLORS.accent },

  segmented: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, padding: SPACE.xs },
  segment: {
    flex: 1, minHeight: 44, borderRadius: RADIUS.sm, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: SPACE.sm,
  },
  segmentActive: { backgroundColor: COLORS.text },

  field: { gap: 6 },
  input: {
    minHeight: 50, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border,
    backgroundColor: COLORS.bg, color: COLORS.text, fontSize: 16, paddingHorizontal: 14, paddingVertical: SPACE.md,
  },
  search: {
    minHeight: 48, borderRadius: RADIUS.md, backgroundColor: COLORS.raised,
    flexDirection: 'row', alignItems: 'center', paddingLeft: 14, gap: SPACE.sm,
  },
  searchInput: { flex: 1, minWidth: 0, color: COLORS.text, fontSize: 16, paddingVertical: SPACE.md, paddingRight: SPACE.sm },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACE.lg, paddingBottom: SPACE.md },
  awning: { flexDirection: 'row', height: 34 },
  stripe: { flex: 1, borderBottomLeftRadius: 100, borderBottomRightRadius: 100 },

  empty: { alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.xxl, paddingHorizontal: SPACE.xl },
  badge: { width: 42, height: 42, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },

  sheetRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: COLORS.scrim },
  sheetScrim: { flex: 1, minHeight: 60 },
  sheet: {
    flexShrink: 1, maxHeight: '88%', backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg,
  },
  sheetHeader: {
    flexDirection: 'row', alignItems: 'center', paddingLeft: SPACE.lg, paddingRight: SPACE.sm, paddingTop: SPACE.md,
  },
  sheetContent: { padding: SPACE.lg, paddingTop: SPACE.sm, gap: SPACE.lg },
});
