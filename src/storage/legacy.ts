import { DEFAULT_CATEGORY_ICON, formatName, sameName, sortNames } from '../domain/operations';
import type { AppState, Category, Note, Product, Transaction } from '../domain/types';

/** Chiavi della versione 1.x: vengono solo lette, mai modificate, e restano come copia di sicurezza. */
export const LEGACY_KEYS = {
  products: '@ls_products',
  transactions: '@ls_transactions',
  notes: '@ls_notes',
} as const;

export const DEFAULT_CATEGORIES: Category[] = [
  { name: 'Bevanda', icon: 'beer' },
  { name: 'Snack', icon: 'fast-food' },
];
export const DEFAULT_SIZES = ['25ml', '33ml', '50ml', 'Monster', 'Altro'];

type Raw = Record<string, any>;

const amount = (value: unknown) => Number.parseFloat(String(value)) || 0;
const count = (value: unknown) => Number.parseInt(String(value), 10) || 0;
const list = (json: string | null | undefined): Raw[] => (json ? JSON.parse(json) : []);

const migrateProduct = (p: Raw): Product => ({
  id: String(p.id),
  name: formatName(String(p.name ?? 'Senza nome')),
  price: amount(p.price),
  size: p.size || 'Altro',
  type: p.type || 'Snack',
  quantity: Math.max(0, count(p.quantity)),
});

function migrateTransaction(t: Raw): Transaction {
  const item = (i: Raw) => ({
    productId: String(i.productId),
    name: i.name ?? 'Prodotto eliminato',
    size: i.size ?? '',
    quantity: count(i.quantity),
  });
  const items: Raw[] = t.items ?? [];
  if (t.type === 'carico') {
    return { id: String(t.id), type: 'carico', date: t.date, items: items.map(item), totalCost: amount(t.totalCost) };
  }
  return {
    id: String(t.id),
    type: 'vendita',
    date: t.date,
    items: items.map((i) => ({
      ...item(i),
      price: amount(i.price),
      ...(i.defaultPrice == null ? {} : { defaultPrice: amount(i.defaultPrice) }),
    })),
    note: t.note?.trim() || null,
    isDebt: Boolean(t.isDebt),
    debtName: t.debtName || null,
  };
}

const migrateNote = (n: Raw): Note => ({
  id: String(n.id),
  text: n.text ?? '',
  amount: amount(n.amount),
  date: n.date,
  paid: Boolean(n.paid),
  isDebt: Boolean(n.isDebt || n.debtName),
  ...(n.debtName ? { debtName: n.debtName } : {}),
  ...(n.transactionId ? { transactionId: n.transactionId } : {}),
});

/** Aggiunge ai valori predefiniti quelli che i prodotti già usano. */
const withUsed = (defaults: string[], used: string[]) => [...new Set([...defaults, ...used])];

/** Le persone che compaiono nei debiti, senza ripetere chi è scritto con maiuscole diverse. */
export function customersFrom(transactions: Transaction[], notes: Note[]): string[] {
  const names = [...notes, ...transactions.filter((tx) => tx.type === 'vendita')].map((x) => x.debtName?.trim() ?? '');
  return sortNames(names.filter((name, i) => name && names.findIndex((other) => sameName(other, name)) === i));
}

export function migrateLegacy(raw: Record<keyof typeof LEGACY_KEYS, string | null | undefined>): AppState {
  const products = list(raw.products).map(migrateProduct);
  const names = withUsed(DEFAULT_CATEGORIES.map((c) => c.name), products.map((p) => p.type));
  const transactions = list(raw.transactions).map(migrateTransaction);
  const notes = list(raw.notes).map(migrateNote);
  return {
    products,
    transactions,
    notes,
    customers: customersFrom(transactions, notes),
    categories: names.map(
      (name) => DEFAULT_CATEGORIES.find((c) => c.name === name) ?? { name, icon: DEFAULT_CATEGORY_ICON }
    ),
    sizes: withUsed(DEFAULT_SIZES, products.map((p) => p.size)),
  };
}
