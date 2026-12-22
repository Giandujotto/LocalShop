/** `icon` è assegnata dall'app e compare solo nell'elenco dei prodotti. */
export type Category = { name: string; icon: string };

export type Product = {
  id: string;
  name: string;
  price: number;
  /** Nome del formato (vedi AppState.sizes). */
  size: string;
  /** Nome della categoria (vedi AppState.categories). */
  type: string;
  quantity: number;
};

/** Nome e formato sono una copia: lo storico resta leggibile anche se il prodotto cambia o sparisce. */
export type RestockItem = { productId: string; name: string; size: string; quantity: number };
export type SaleItem = RestockItem & { price: number; defaultPrice?: number };

export type Sale = {
  id: string;
  type: 'vendita';
  date: string;
  items: SaleItem[];
  note: string | null;
  isDebt: boolean;
  debtName: string | null;
};

export type Restock = {
  id: string;
  type: 'carico';
  date: string;
  items: RestockItem[];
  totalCost: number;
  /** Assente nei carichi registrati prima che la nota esistesse. */
  note?: string | null;
};

/** Uscita che non tocca il magazzino: bollette, sacchetti... */
export type Expense = {
  id: string;
  type: 'spesa';
  date: string;
  amount: number;
  note: string;
};

export type Transaction = Sale | Restock | Expense;

export type Note = {
  id: string;
  text: string;
  amount: number;
  date: string;
  transactionId?: string;
  paid: boolean;
  isDebt: boolean;
  debtName?: string;
};

export type AppState = {
  products: Product[];
  /** Dalla più recente alla più vecchia. */
  transactions: Transaction[];
  notes: Note[];
  categories: Category[];
  sizes: string[];
  /** Nomi delle persone a cui si fa credito, in ordine alfabetico. */
  customers: string[];
};

export type SaleDraft = Pick<Sale, 'items' | 'note' | 'isDebt' | 'debtName'>;
export type RestockDraft = Pick<Restock, 'items' | 'totalCost' | 'note'>;
export type ExpenseDraft = Pick<Expense, 'amount' | 'note'>;
export type ProductDraft = Pick<Product, 'name' | 'price' | 'size' | 'type'>;
