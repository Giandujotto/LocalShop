import { buildHistoryRows } from '../src/domain/history';
import { formatMoney, itemsTotal, parseMoney, parseQuantity, totalCosts, totalSales } from '../src/domain/money';
import {
  availableForSale, cancelTransaction, deleteCategory, deleteNote, deleteProduct, deleteSize, formatName,
  deleteCustomer, markNotePaid, saveCategory, saveCustomer, saveExpense, saveRestock, saveSale, saveSize,
} from '../src/domain/operations';
import type { AppState, Sale } from '../src/domain/types';

const base: AppState = {
  products: [
    { id: 'a', name: 'Pepsi', price: 1.5, size: '33ml', type: 'Bevanda', quantity: 10 },
    { id: 'b', name: 'Pringles', price: 2, size: 'Altro', type: 'Snack', quantity: 0 },
  ],
  transactions: [], notes: [],
  categories: [{ name: 'Bevanda', icon: 'beer' }, { name: 'Snack', icon: 'fast-food' }],
  sizes: ['33ml', '50ml', 'Altro'],
  customers: ['Mario'],
};
const line = (quantity: number, price = 1.5, productId = 'a') => ({ productId, name: 'Pepsi', size: '33ml', quantity, price });
const sale = (quantity: number, extra = {}) => ({ items: [line(quantity)], note: '', isDebt: false, debtName: '', ...extra });
const restock = (quantity: number, totalCost = 5) => ({ items: [{ productId: 'a', name: 'Pepsi', size: '33ml', quantity }], totalCost });
const stock = (s: AppState, id = 'a') => s.products.find((p) => p.id === id)?.quantity;
const lastId = (s: AppState) => s.transactions[0]!.id;

test('importi: virgola, punto, errori e arrotondamento', () => {
  expect(parseMoney('1,50')).toBe(1.5);
  expect(parseMoney(' € 1.5')).toBe(1.5);
  expect(parseMoney('0')).toBe(0);
  for (const bad of ['', 'abc', '-1', '1,2,3', '1.234,50', '1,555']) expect(parseMoney(bad)).toBeNull();
  expect(parseQuantity('0')).toBeNull();
  expect(parseQuantity('1.5')).toBeNull();
  expect(itemsTotal([{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }])).toBe(0.3);
  expect(formatMoney(1234567.5)).toBe('€\u00A01.234.567,50');
  expect(formatName('caffè èclair PEPSI')).toBe('Caffè Èclair Pepsi');
});

test('non si vende più dello stock, nemmeno dividendo il prodotto su più righe', () => {
  expect(stock(saveSale(base, sale(10)))).toBe(0);
  expect(() => saveSale(base, sale(11))).toThrow('mancano 1 pezzi');
  expect(() => saveSale(base, sale(0, { items: [line(6), line(6, 1)] }))).toThrow('Scorte insufficienti');
  expect(() => saveSale(base, sale(1, { items: [line(1, 1, 'sparito')] }))).toThrow('non è più in inventario');
});

test('modificare una vendita riallinea stock, id e data', () => {
  const sold = saveSale(base, sale(8));
  const original = sold.transactions[0] as Sale;
  expect(availableForSale(sold.products, 'a', original)).toBe(10);
  const edited = saveSale(sold, sale(10), original.id);
  expect(stock(edited)).toBe(0);
  expect(edited.transactions).toHaveLength(1);
  expect(edited.transactions[0]).toMatchObject({ id: original.id, date: original.date });
  expect(() => saveSale(sold, sale(11), original.id)).toThrow('Scorte insufficienti');
});

test('annullare una vendita ripristina lo stock e toglie il debito', () => {
  const sold = saveSale(base, sale(4, { isDebt: true, debtName: 'Mario' }));
  expect(sold.notes[0]).toMatchObject({ text: 'Debito di Mario', amount: 6, paid: false });
  const undone = cancelTransaction(sold, lastId(sold));
  expect(stock(undone)).toBe(10);
  expect(undone.notes).toEqual([]);
  expect(undone.transactions).toEqual([]);
});

test('la nota segue le modifiche della vendita', () => {
  const sold = saveSale(base, sale(2, { isDebt: true, debtName: 'Mario' }));
  const id = lastId(sold);
  const paid = markNotePaid(sold, sold.notes[0]!.id);
  expect(saveSale(paid, sale(4, { isDebt: true, debtName: 'Mario' }), id).notes[0]).toMatchObject({ amount: 6, paid: true });
  expect(saveSale(sold, sale(2), id).notes).toEqual([]);
  const removed = deleteNote(sold, sold.notes[0]!.id);
  expect(saveSale(removed, sale(3, { isDebt: true, debtName: 'Mario' }), id).notes).toEqual([]);
  const plain = saveSale(base, sale(1));
  expect(saveSale(plain, sale(1, { note: 'dopo' }), lastId(plain)).notes).toHaveLength(1);
  expect(() => saveSale(base, sale(1, { isDebt: true, debtName: ' ' }))).toThrow('chi deve pagare');
});

test('un carico già venduto non si può togliere, ma si può correggere', () => {
  const loaded = saveRestock(base, restock(20));
  const id = lastId(loaded);
  const sold = saveSale(loaded, sale(25));
  expect(() => cancelTransaction(sold, id)).toThrow('già venduti');
  expect(stock(saveRestock(sold, restock(15), id))).toBe(0);
  expect(stock(cancelTransaction(loaded, id))).toBe(10);
});

test('si annulla anche una vendita di un prodotto eliminato', () => {
  const sold = deleteProduct(saveSale(base, sale(2)), 'a');
  const id = lastId(sold);
  expect(saveSale(sold, sale(1), id).transactions[0]).toMatchObject({ items: [{ quantity: 1 }] });
  expect(() => saveSale(sold, sale(3), id)).toThrow('non è più in inventario');
  expect(cancelTransaction(sold, id).transactions).toEqual([]);
});

test('categorie e formati: rinomina a cascata, niente doppioni né eliminazioni in uso', () => {
  const renamed = saveCategory(base, 'Bibite', 'Bevanda');
  expect(renamed.products[0]!.type).toBe('Bibite');
  expect(renamed.categories[0]).toEqual({ name: 'Bibite', icon: 'beer' });
  expect(saveSize(base, '33cl', '33ml').products[0]!.size).toBe('33cl');
  expect(() => saveSize(base, ' altro ')).toThrow('esiste già');
  expect(() => deleteCategory(base, 'Bevanda')).toThrow('È usato da 1 prodotto');
  expect(deleteSize(base, '50ml').sizes).toEqual(['33ml', 'Altro']);
  expect(() => deleteSize({ ...base, products: [], sizes: ['x'] }, 'x')).toThrow('almeno uno');
});

test('clienti: scelta obbligata, rinomina a cascata, non si elimina chi ha debiti', () => {
  expect(() => saveSale(base, sale(1, { isDebt: true, debtName: 'Luca' }))).toThrow('non è più tra i clienti');
  expect(() => saveCustomer(base, ' mario ')).toThrow('esiste già');
  expect(saveCustomer(base, 'Anna').customers).toEqual(['Anna', 'Mario']);
  const sold = saveSale(base, sale(1, { isDebt: true, debtName: 'Mario' }));
  const renamed = saveCustomer(sold, 'Mario Rossi', 'Mario');
  expect(renamed.notes[0]).toMatchObject({ text: 'Debito di Mario Rossi', debtName: 'Mario Rossi' });
  expect(renamed.transactions[0]).toMatchObject({ debtName: 'Mario Rossi' });
  expect(() => deleteCustomer(sold, 'Mario')).toThrow('debiti aperti');
  const removed = deleteCustomer(markNotePaid(sold, sold.notes[0]!.id), 'Mario');
  expect(removed.customers).toEqual([]);
  expect(saveSale(removed, sale(2, { isDebt: true, debtName: 'Mario' }), lastId(sold)).notes).toHaveLength(1);
});

test('spese: contano nelle uscite, non toccano lo stock, si modificano e si annullano', () => {
  const free = saveRestock(base, { ...restock(5, 0), note: ' omaggio ' });
  expect(free.transactions[0]).toMatchObject({ totalCost: 0, note: 'omaggio' });
  const spent = saveExpense(saveRestock(base, restock(5, 10)), { amount: 40.5, note: ' Bolletta ' });
  expect(spent.transactions[0]).toMatchObject({ type: 'spesa', amount: 40.5, note: 'Bolletta' });
  expect(totalCosts(spent.transactions)).toBe(50.5);
  expect(totalSales(spent.transactions)).toBe(0);
  expect(stock(spent)).toBe(15);
  const id = lastId(spent);
  expect(totalCosts(saveExpense(spent, { amount: 30, note: 'Bolletta' }, id).transactions)).toBe(40);
  const undone = cancelTransaction(spent, id);
  expect(totalCosts(undone.transactions)).toBe(10);
  expect(stock(undone)).toBe(15);
  expect(() => saveExpense(base, { amount: 0, note: 'x' })).toThrow('maggiore di zero');
  expect(() => saveExpense(base, { amount: 5, note: ' ' })).toThrow('per cosa');
});

test('storico: raggruppa per anno, mese e giorno e rispetta i gruppi chiusi', () => {
  const at = (id: string, date: string): Sale =>
    ({ id, type: 'vendita', date, items: [line(1)], note: null, isDebt: false, debtName: null });
  const txs = [at('3', '2026-12-02T12:00:00Z'), at('2', '2026-12-01T12:00:00Z'), at('1', '2025-05-01T12:00:00Z')];
  expect(buildHistoryRows(txs, new Set()).map((r) => r.kind))
    .toEqual(['year', 'month', 'day', 'tx', 'day', 'tx', 'year', 'month', 'day', 'tx']);
  const rows = buildHistoryRows(txs, new Set(['year_2026']));
  expect(rows[0]).toMatchObject({ open: false, sales: 3 });
  expect(rows).toHaveLength(5);
});
