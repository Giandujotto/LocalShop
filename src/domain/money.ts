import type { SaleItem, Transaction } from './types';

const toCents = (amount: number) => Math.round(amount * 100);

export const roundMoney = (amount: number) => toCents(amount) / 100;

/** Somma in centesimi, così i decimali non accumulano errori. */
export const sumMoney = (amounts: number[]) =>
  amounts.reduce((sum, amount) => sum + toCents(amount), 0) / 100;

export const lineTotal = (item: Pick<SaleItem, 'price' | 'quantity'>) =>
  (toCents(item.price) * item.quantity) / 100;

export const itemsTotal = (items: Pick<SaleItem, 'price' | 'quantity'>[]) =>
  sumMoney(items.map(lineTotal));

export function transactionTotal(tx: Transaction): number {
  switch (tx.type) {
    case 'vendita': return itemsTotal(tx.items);
    case 'carico': return tx.totalCost;
    case 'spesa': return tx.amount;
  }
}

const isSale = (tx: Transaction) => tx.type === 'vendita';

export const totalSales = (transactions: Transaction[]) =>
  sumMoney(transactions.filter(isSale).map(transactionTotal));

/** Carichi e spese insieme. */
export const totalCosts = (transactions: Transaction[]) =>
  sumMoney(transactions.filter((tx) => !isSale(tx)).map(transactionTotal));

/** Accetta sia "1,50" sia "1.50". Restituisce null se il testo non è un importo valido. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[€\s]/g, '').replace(',', '.');
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(clean)) return null;
  return Number(clean);
}

export function parseQuantity(text: string): number | null {
  const clean = text.trim();
  if (!/^\d{1,6}$/.test(clean)) return null;
  const quantity = Number(clean);
  return quantity > 0 ? quantity : null;
}

/** Per precompilare i campi: 1.5 → "1,50". */
export const moneyInput = (amount: number) => amount.toFixed(2).replace('.', ',');

export function formatMoney(amount: number): string {
  const [whole = '0', decimals = '00'] = Math.abs(amount).toFixed(2).split('.');
  const sign = amount < 0 ? '-' : '';
  return `${sign}€\u00A0${whole.replace(/\B(?=(\d{3})+$)/g, '.')},${decimals}`;
}
