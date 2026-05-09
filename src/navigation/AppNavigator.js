import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

import HomeScreen from '../screens/HomeScreen';
import InventoryScreen from '../screens/InventoryScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import HistoryScreen from '../screens/HistoryScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: COLORS.surface },
  headerTintColor: COLORS.text,
  headerTitleStyle: { fontWeight: '700', fontSize: 18 },
  headerBackTitle: 'Indietro',
  contentStyle: { backgroundColor: COLORS.bg },
};

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={screenOptions}>
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Inventario"
          component={InventoryScreen}
          options={{
            title: 'Inventario',
            headerRight: () => <Ionicons name="cube" size={22} color={COLORS.info} style={{ marginRight: 4 }} />,
          }}
        />
        <Stack.Screen
          name="Transazioni"
          component={TransactionsScreen}
          options={{
            title: 'Transazioni',
            headerRight: () => <Ionicons name="swap-horizontal" size={22} color={COLORS.accent} style={{ marginRight: 4 }} />,
          }}
        />
        <Stack.Screen
          name="Storico"
          component={HistoryScreen}
          options={{
            title: 'Storico',
            headerRight: () => <Ionicons name="time" size={22} color={COLORS.warning} style={{ marginRight: 4 }} />,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
