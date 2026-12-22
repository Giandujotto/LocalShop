import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import CustomersScreen from '../screens/CustomersScreen';
import EditTransactionScreen from '../screens/EditTransactionScreen';
import HistoryScreen from '../screens/HistoryScreen';
import HomeScreen from '../screens/HomeScreen';
import InventoryScreen from '../screens/InventoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import type { IconName } from '../ui/components';
import { COLORS, DISPLAY_FONT } from '../ui/theme';
import type { RootParams, TabParams } from './types';

const Stack = createNativeStackNavigator<RootParams>();
const Tab = createBottomTabNavigator<TabParams>();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.accent, background: COLORS.bg, card: COLORS.surface, text: COLORS.text, border: COLORS.border,
  },
};

const TAB_ICONS: Record<keyof TabParams, IconName> = {
  Home: 'storefront',
  Inventario: 'cube',
  Transazioni: 'swap-horizontal',
  Storico: 'time',
};

const Tabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarHideOnKeyboard: true,
      tabBarInactiveTintColor: COLORS.muted,
      tabBarStyle: { backgroundColor: COLORS.surface, borderTopWidth: 0 },
      tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} color={color} size={size} />,
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Inventario" component={InventoryScreen} />
    <Tab.Screen name="Transazioni" component={TransactionsScreen} />
    <Tab.Screen name="Storico" component={HistoryScreen} />
  </Tab.Navigator>
);

export default function AppNavigator() {
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.bg },
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: DISPLAY_FONT },
          headerBackTitle: 'Indietro',
        }}
      >
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false, title: 'LocalShop' }} />
        <Stack.Screen name="Impostazioni" component={SettingsScreen} options={{ title: 'Categorie e formati' }} />
        <Stack.Screen name="Clienti" component={CustomersScreen} />
        <Stack.Screen name="ModificaTransazione" component={EditTransactionScreen} options={{ title: 'Modifica' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
