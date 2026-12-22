import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppState, Note, Transaction } from '../domain/types';
import { LEGACY_KEYS, customersFrom, migrateLegacy } from './legacy';

const PREFIX = '@ls2_';
const CUSTOMERS = `${PREFIX}customers`;
const META = `${PREFIX}meta`;
const PRODUCTS = `${PREFIX}products`;
const NOTES = `${PREFIX}notes`;
const TX_PREFIX = `${PREFIX}tx_`;

/**
 * Le transazioni sono divise per mese: ogni salvataggio riscrive solo il mese toccato
 * e nessun valore si avvicina ai 2 MB, oltre i quali Android non riesce più a leggerlo.
 */
function byMonth(transactions: Transaction[]) {
  const months = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const key = TX_PREFIX + tx.date.slice(0, 7);
    const month = months.get(key);
    if (month) month.push(tx);
    else months.set(key, [tx]);
  }
  return months;
}

const sameItems = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((item, i) => item === b[i]);

/** Le sole voci cambiate tra due stati. Con `previous` null restituisce tutto. */
export function changedEntries(previous: AppState | null, next: AppState): [string, string][] {
  const entries: [string, string][] = [];
  if (previous?.categories !== next.categories || previous?.sizes !== next.sizes) {
    entries.push([META, JSON.stringify({ version: 2, categories: next.categories, sizes: next.sizes })]);
  }
  if (previous?.products !== next.products) entries.push([PRODUCTS, JSON.stringify(next.products)]);
  if (previous?.customers !== next.customers) entries.push([CUSTOMERS, JSON.stringify(next.customers)]);
  if (previous?.notes !== next.notes) entries.push([NOTES, JSON.stringify(next.notes)]);
  if (previous?.transactions !== next.transactions) {
    const before = byMonth(previous?.transactions ?? []);
    const after = byMonth(next.transactions);
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      const month = after.get(key) ?? [];
      if (!sameItems(before.get(key) ?? [], month)) entries.push([key, JSON.stringify(month)]);
    }
  }
  return entries;
}

/** Un'unica multiSet: su Android è una transazione SQLite, quindi o passa tutto o niente. */
export async function saveState(previous: AppState | null, next: AppState) {
  const entries = changedEntries(previous, next);
  if (entries.length > 0) await AsyncStorage.multiSet(entries);
}

/** Legge i dati; al primo avvio dopo l'aggiornamento converte quelli della versione 1.x. */
export async function loadState(): Promise<AppState> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(PREFIX));

  if (!keys.includes(META)) {
    const old = new Map(await AsyncStorage.multiGet(Object.values(LEGACY_KEYS)));
    const migrated = migrateLegacy({
      products: old.get(LEGACY_KEYS.products),
      transactions: old.get(LEGACY_KEYS.transactions),
      notes: old.get(LEGACY_KEYS.notes),
    });
    await saveState(null, migrated);
    return migrated;
  }

  const saved = new Map(await AsyncStorage.multiGet(keys));
  const read = (key: string) => {
    const json = saved.get(key);
    // Meglio fermarsi che mostrare un negozio vuoto e poi sovrascrivere i dati veri.
    if (json == null) throw new Error(`Dati mancanti: ${key}`);
    return JSON.parse(json);
  };
  const { categories, sizes } = read(META);
  const notes: Note[] = read(NOTES);
  const transactions: Transaction[] = keys.filter((key) => key.startsWith(TX_PREFIX)).sort().reverse().flatMap(read);
  return {
    categories,
    sizes,
    products: read(PRODUCTS),
    notes,
    transactions,
    // I primi salvataggi della 2.0 non avevano ancora i clienti: si ricavano dai debiti.
    customers: keys.includes(CUSTOMERS) ? read(CUSTOMERS) : customersFrom(transactions, notes),
  };
}
