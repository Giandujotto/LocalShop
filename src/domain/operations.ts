import { itemsTotal, roundMoney } from './money';
import type {
  AppState, ExpenseDraft, Note, Product, ProductDraft, RestockDraft, Sale, SaleDraft, SaleItem, Transaction,
} from './types';

/**
 * Tutte le modifiche ai dati passano da qui: funzioni pure che ricevono lo stato
 * e restituiscono quello nuovo, oppure lanciano DomainError senza cambiare nulla.
 */
export class DomainError extends Error {}

export const DEFAULT_CATEGORY_ICON = 'pricetag';

export const genId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

export const formatName = (name: string) =>
  name.trim().replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ---- Prodotti ----

function checkProduct(draft: ProductDraft): ProductDraft {
  if (!draft.name.trim()) throw new DomainError('Inserisci un nome.');
  if (!Number.isFinite(draft.price) || draft.price < 0) throw new DomainError('Inserisci un prezzo valido.');
  return { name: formatName(draft.name), price: roundMoney(draft.price), size: draft.size, type: draft.type };
}

export const addProduct = (state: AppState, draft: ProductDraft): AppState => ({
  ...state,
  products: [...state.products, { id: genId(), ...checkProduct(draft), quantity: 0 }],
});

export function updateProduct(state: AppState, id: string, draft: ProductDraft): AppState {
  const values = checkProduct(draft);
  return { ...state, products: state.products.map((p) => (p.id === id ? { ...p, ...values } : p)) };
}

export const deleteProduct = (state: AppState, id: string): AppState => ({
  ...state,
  products: state.products.filter((p) => p.id !== id),
});

// ---- Magazzino ----

type StockItem = { productId: string; quantity: number };

export const quantityOf = (items: StockItem[], productId: string) =>
  items.reduce((sum, item) => (item.productId === productId ? sum + item.quantity : sum), 0);

/** Quanto un movimento sposta la giacenza di un prodotto: negativo per le vendite. */
const stockEffect = (tx: Transaction | null, productId: string) =>
  tx && tx.type !== 'spesa' ? quantityOf(tx.items, productId) * (tx.type === 'vendita' ? -1 : 1) : 0;

/**
 * Pezzi vendibili di un prodotto. Modificando una vendita, i suoi pezzi tornano
 * disponibili; se il prodotto non esiste più si può solo mantenere o ridurre la quantità.
 */
export function availableForSale(products: Product[], productId: string, original?: Sale): number {
  const alreadySold = original ? quantityOf(original.items, productId) : 0;
  return (products.find((p) => p.id === productId)?.quantity ?? 0) + alreadySold;
}

/** Sostituisce l'effetto di `before` con quello di `after` (null = nessun movimento). */
function moveStock(products: Product[], before: Transaction | null, after: Transaction | null): Product[] {
  return products.map((product) => {
    const change = stockEffect(after, product.id) - stockEffect(before, product.id);
    if (change === 0) return product;
    const quantity = product.quantity + change;
    if (quantity < 0) {
      throw new DomainError(
        after?.type === 'vendita'
          ? `Scorte insufficienti: di ${product.name} ${product.size} mancano ${-quantity} pezzi.`
          : `Non si può fare: ${-quantity} pezzi di ${product.name} ${product.size} di questo carico risultano già venduti.`
      );
    }
    return { ...product, quantity };
  });
}

function checkItems(items: StockItem[]) {
  if (items.length === 0) throw new DomainError('Aggiungi almeno un prodotto.');
  if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity <= 0)) {
    throw new DomainError('Controlla le quantità: devono essere numeri interi maggiori di zero.');
  }
}

// ---- Note e debiti ----

const noteKind = (sale: Sale) => (sale.isDebt ? 'debt' : sale.note ? 'note' : null);

function noteFor(sale: Sale): Omit<Note, 'id' | 'date' | 'paid'> | null {
  const kind = noteKind(sale);
  if (!kind) return null;
  const base = { amount: itemsTotal(sale.items), transactionId: sale.id };
  return kind === 'debt'
    ? { ...base, text: `Debito di ${sale.debtName}`, isDebt: true, debtName: sale.debtName ?? '' }
    : { ...base, text: sale.note ?? '', isDebt: false };
}

/** Tiene allineata la nota in Home con la vendita da cui è nata. */
function syncNote(notes: Note[], before: Sale | null, after: Sale): Note[] {
  const content = noteFor(after);
  const existing = notes.find((n) => n.transactionId === after.id);
  if (!content) return existing ? notes.filter((n) => n !== existing) : notes;

  const sameKind = before !== null && noteKind(before) === noteKind(after);
  if (existing) {
    const updated: Note = {
      ...content, id: existing.id, date: existing.date, paid: sameKind ? existing.paid : false,
    };
    return notes.map((n) => (n === existing ? updated : n));
  }
  // La nota c'era ed è stata eliminata a mano: non farla ricomparire.
  if (sameKind) return notes;
  return [...notes, { ...content, id: genId(), date: after.date, paid: false }];
}

export const markNotePaid = (state: AppState, id: string): AppState => ({
  ...state,
  notes: state.notes.map((n) => (n.id === id ? { ...n, paid: true } : n)),
});

export const deleteNote = (state: AppState, id: string): AppState => ({
  ...state,
  notes: state.notes.filter((n) => n.id !== id),
});

// ---- Vendite, carichi e spese ----

function saveTransaction(state: AppState, before: Transaction | null, after: Transaction): AppState {
  return {
    ...state,
    products: moveStock(state.products, before, after),
    transactions: before
      ? state.transactions.map((tx) => (tx.id === before.id ? after : tx))
      : [after, ...state.transactions],
    notes: after.type === 'vendita'
      ? syncNote(state.notes, before as Sale | null, after)
      : state.notes,
  };
}

function findTransaction<T extends Transaction['type']>(state: AppState, id: string, type: T) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx || tx.type !== type) throw new DomainError('Questa transazione non esiste più.');
  return tx as Extract<Transaction, { type: T }>;
}

/** Registra una vendita, o ne modifica una se viene passato `id`. */
export function saveSale(state: AppState, draft: SaleDraft, id?: string): AppState {
  const before = id ? findTransaction(state, id, 'vendita') : null;
  checkItems(draft.items);
  if (draft.items.some((i) => !Number.isFinite(i.price) || i.price < 0)) {
    throw new DomainError('Controlla i prezzi: ce n’è uno non valido.');
  }
  const debtName = draft.debtName?.trim() || null;
  if (draft.isDebt && !debtName) throw new DomainError('Scegli chi deve pagare.');

  // Chi è stato tolto dai clienti può restare solo sulla vendita che lo aveva già.
  const known = [...state.customers, before?.debtName ?? ''];
  if (draft.isDebt && debtName && !known.some((name) => sameName(name, debtName))) {
    throw new DomainError(`${debtName} non è più tra i clienti: scegli di nuovo la persona.`);
  }

  // moveStock guarda solo i prodotti in inventario: quelli eliminati si controllano qui.
  for (const item of draft.items) {
    const exists = state.products.some((p) => p.id === item.productId);
    if (!exists && quantityOf(draft.items, item.productId) > availableForSale([], item.productId, before ?? undefined)) {
      throw new DomainError(`${item.name} non è più in inventario.`);
    }
  }

  const items = draft.items.map((item): SaleItem => ({
    ...item,
    defaultPrice: item.defaultPrice ?? state.products.find((p) => p.id === item.productId)?.price,
  }));
  return saveTransaction(state, before, {
    id: before?.id ?? genId(),
    type: 'vendita',
    date: before?.date ?? new Date().toISOString(),
    items,
    note: draft.note?.trim() || null,
    isDebt: draft.isDebt,
    debtName: draft.isDebt ? debtName : null,
  });
}

/** Registra un carico, o ne modifica uno se viene passato `id`. */
export function saveRestock(state: AppState, draft: RestockDraft, id?: string): AppState {
  const before = id ? findTransaction(state, id, 'carico') : null;
  checkItems(draft.items);
  if (!Number.isFinite(draft.totalCost) || draft.totalCost < 0) throw new DomainError('Inserisci una spesa valida.');
  return saveTransaction(state, before, {
    id: before?.id ?? genId(),
    type: 'carico',
    date: before?.date ?? new Date().toISOString(),
    items: draft.items,
    totalCost: roundMoney(draft.totalCost),
    note: draft.note?.trim() || null,
  });
}

/** Registra una spesa, o ne modifica una se viene passato `id`. */
export function saveExpense(state: AppState, draft: ExpenseDraft, id?: string): AppState {
  const before = id ? findTransaction(state, id, 'spesa') : null;
  const note = draft.note.trim();
  if (!note) throw new DomainError('Scrivi per cosa hai speso.');
  if (!Number.isFinite(draft.amount) || draft.amount <= 0) {
    throw new DomainError('L’importo deve essere maggiore di zero.');
  }
  return saveTransaction(state, before, {
    id: before?.id ?? genId(),
    type: 'spesa',
    date: before?.date ?? new Date().toISOString(),
    amount: roundMoney(draft.amount),
    note,
  });
}

/** Annulla una transazione: ripristina le giacenze e toglie l'eventuale nota collegata. */
export function cancelTransaction(state: AppState, id: string): AppState {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) throw new DomainError('Questa transazione non esiste più.');
  return {
    ...state,
    products: moveStock(state.products, tx, null),
    transactions: state.transactions.filter((t) => t.id !== id),
    notes: state.notes.filter((n) => n.transactionId !== id),
  };
}

// ---- Clienti ----

export const sortNames = (names: string[]) => [...names].sort((a, b) => a.localeCompare(b));

export const openDebtsOf = (notes: Note[], customer: string) =>
  notes.filter((n) => n.isDebt && !n.paid && sameName(n.debtName ?? '', customer));

/** Aggiunge un cliente, o rinomina `current` aggiornando anche le sue vendite e i suoi debiti. */
export function saveCustomer(state: AppState, name: string, current?: string): AppState {
  const saved = checkLabel(name, state.customers.filter((c) => c !== current));
  if (current === undefined) return { ...state, customers: sortNames([...state.customers, saved]) };
  const isCurrent = (debtName?: string | null) => sameName(debtName ?? '', current);
  return {
    ...state,
    customers: sortNames(state.customers.map((c) => (c === current ? saved : c))),
    transactions: state.transactions.map((tx) =>
      tx.type === 'vendita' && isCurrent(tx.debtName) ? { ...tx, debtName: saved } : tx),
    notes: state.notes.map((n) =>
      n.isDebt && isCurrent(n.debtName) ? { ...n, debtName: saved, text: `Debito di ${saved}` } : n),
  };
}

export function deleteCustomer(state: AppState, name: string): AppState {
  if (openDebtsOf(state.notes, name).length > 0) {
    throw new DomainError(`${name} ha ancora debiti aperti: prima segnali come saldati.`);
  }
  return { ...state, customers: state.customers.filter((c) => c !== name) };
}

// ---- Categorie e formati ----

function checkLabel(name: string, others: string[]): string {
  const clean = name.trim();
  if (!clean) throw new DomainError('Inserisci un nome.');
  if (others.some((other) => sameName(other, clean))) throw new DomainError(`"${clean}" esiste già.`);
  return clean;
}

function checkRemovable(inUse: number, remaining: number) {
  if (inUse > 0) {
    throw new DomainError(`È usato da ${inUse} ${inUse === 1 ? 'prodotto' : 'prodotti'}: cambialo prima lì.`);
  }
  if (remaining === 0) throw new DomainError('Deve restarne almeno uno.');
}

/** Aggiunge una categoria, o modifica `current` aggiornando anche i prodotti che la usano. */
export function saveCategory(state: AppState, name: string, current?: string): AppState {
  const others = state.categories.map((c) => c.name).filter((other) => other !== current);
  const saved = checkLabel(name, others);
  if (current === undefined) {
    return { ...state, categories: [...state.categories, { name: saved, icon: DEFAULT_CATEGORY_ICON }] };
  }
  return {
    ...state,
    categories: state.categories.map((c) => (c.name === current ? { ...c, name: saved } : c)),
    products: state.products.map((p) => (p.type === current ? { ...p, type: saved } : p)),
  };
}

export function deleteCategory(state: AppState, name: string): AppState {
  const categories = state.categories.filter((c) => c.name !== name);
  checkRemovable(state.products.filter((p) => p.type === name).length, categories.length);
  return { ...state, categories };
}

/** Aggiunge un formato, o rinomina `current` aggiornando anche i prodotti che lo usano. */
export function saveSize(state: AppState, name: string, current?: string): AppState {
  const saved = checkLabel(name, state.sizes.filter((s) => s !== current));
  if (current === undefined) return { ...state, sizes: [...state.sizes, saved] };
  return {
    ...state,
    sizes: state.sizes.map((s) => (s === current ? saved : s)),
    products: state.products.map((p) => (p.size === current ? { ...p, size: saved } : p)),
  };
}

export function deleteSize(state: AppState, name: string): AppState {
  const sizes = state.sizes.filter((s) => s !== name);
  checkRemovable(state.products.filter((p) => p.size === name).length, sizes.length);
  return { ...state, sizes };
}
