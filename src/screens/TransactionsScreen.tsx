import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import ExpenseForm from '../forms/ExpenseForm';
import RestockForm from '../forms/RestockForm';
import SaleForm from '../forms/SaleForm';
import type { TabParams } from '../navigation/types';
import { ScreenHeader, Segmented } from '../ui/components';
import { SPACE } from '../ui/theme';

export default function TransactionsScreen({ navigation, route }: BottomTabScreenProps<TabParams, 'Transazioni'>) {
  const tab = route.params?.tab ?? 'vendita';

  return (
    <View style={styles.flex}>
      <ScreenHeader title="Transazioni" />
      <View style={styles.tabs}>
        <Segmented
          value={tab}
          onChange={(value) => navigation.setParams({ tab: value })}
          options={[
            { value: 'vendita', label: 'Vendita', icon: 'cart' },
            { value: 'carico', label: 'Carico', icon: 'archive' },
            { value: 'spesa', label: 'Spesa', icon: 'wallet' },
          ]}
        />
      </View>
      {/* Restano tutti montati: cambiando scheda non si perde quello che si stava scrivendo. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={tab === 'vendita' ? null : styles.hidden}><SaleForm /></View>
          <View style={tab === 'carico' ? null : styles.hidden}><RestockForm /></View>
          <View style={tab === 'spesa' ? null : styles.hidden}><ExpenseForm /></View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
  tabs: { paddingHorizontal: SPACE.lg, paddingBottom: SPACE.sm },
  content: { padding: SPACE.lg, paddingBottom: SPACE.xxl },
});
