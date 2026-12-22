import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveSale } from '../src/domain/operations';
import { changedEntries, loadState, saveState } from '../src/storage/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const LEGACY: [string, string][] = [
  ['@ls_products', JSON.stringify([
    { id: 'p1', name: 'pepsi', price: 1.5, size: '33ml', type: 'Bevanda', quantity: 7 },
    { id: 'p2', name: 'Gelato', price: 2, size: 'Coppetta', type: 'Freddi', quantity: 0 },
  ])],
  ['@ls_transactions', JSON.stringify([
    { id: 't2', type: 'vendita', items: [{ productId: 'p1', name: 'Pepsi', size: '33ml', quantity: 3, price: 1.5, defaultPrice: 1.5 }],
      note: 'ciao', isDebt: true, debtName: 'Mario', date: '2026-05-02T10:00:00.000Z' },
    { id: 't1', type: 'carico', items: [{ productId: 'p1', quantity: '10', name: 'Pepsi', size: '33ml' }], totalCost: 8.5, date: '2026-04-30T10:00:00.000Z' },
  ])],
  ['@ls_notes', JSON.stringify([
    { id: 'n1', text: 'Debito di Mario', amount: 4.5, date: '2026-05-02T10:00:00.000Z', transactionId: 't2', paid: false, isDebt: true, debtName: 'Mario' },
  ])],
];

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

test('aggiornando dalla 1.x non si perde nulla e i vecchi dati restano intatti', async () => {
  await AsyncStorage.multiSet(LEGACY);
  const state = await loadState();
  expect(state.products.map((p) => [p.name, p.quantity])).toEqual([['Pepsi', 7], ['Gelato', 0]]);
  expect(state.transactions.map((t) => t.id)).toEqual(['t2', 't1']);
  expect(state.transactions[1]).toMatchObject({ totalCost: 8.5, items: [{ quantity: 10 }] });
  expect(state.notes).toHaveLength(1);
  expect(state.categories.map((c) => c.name)).toEqual(['Bevanda', 'Snack', 'Freddi']);
  expect(state.sizes).toContain('Coppetta');
  expect(state.customers).toEqual(['Mario']);
  expect(await AsyncStorage.multiGet(LEGACY.map(([key]) => key))).toEqual(LEGACY);
  // Dal secondo avvio legge i dati nuovi, identici.
  expect(await loadState()).toEqual(state);
});

test('una vendita viene salvata con una sola scrittura e senza riscrivere gli altri mesi', async () => {
  await AsyncStorage.multiSet(LEGACY);
  const state = await loadState();
  const next = saveSale(state, { items: [{ productId: 'p1', name: 'Pepsi', size: '33ml', quantity: 1, price: 1.5 }], note: 'x', isDebt: false, debtName: null });
  expect(changedEntries(state, next).map(([key]) => key).sort())
    .toEqual(['@ls2_notes', '@ls2_products', `@ls2_tx_${new Date().toISOString().slice(0, 7)}`]);
  jest.clearAllMocks();
  await saveState(state, next);
  expect(AsyncStorage.multiSet).toHaveBeenCalledTimes(1);
  expect(await loadState()).toEqual(next);
});

test('con dati illeggibili si ferma senza scrivere niente', async () => {
  await AsyncStorage.setItem('@ls_products', '{rotto');
  jest.clearAllMocks();
  await expect(loadState()).rejects.toThrow();
  expect(AsyncStorage.multiSet).not.toHaveBeenCalled();
});

test('legge anche i dati 2.0 salvati prima che esistessero i clienti', async () => {
  await AsyncStorage.multiSet(LEGACY);
  const state = await loadState();
  await AsyncStorage.removeItem('@ls2_customers');
  expect(await loadState()).toEqual(state);
});

test('si ferma se mancano i prodotti', async () => {
  await AsyncStorage.multiSet(LEGACY);
  await loadState();
  await AsyncStorage.removeItem('@ls2_products');
  await expect(loadState()).rejects.toThrow('Dati mancanti');
});
