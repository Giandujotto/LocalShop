import { totalCosts, totalSales } from './money';
import type { Transaction } from './types';

export type HistoryRow =
  | { kind: 'year' | 'month' | 'day'; key: string; date: Date; sales: number; costs: number; open: boolean }
  | { kind: 'tx'; key: string; tx: Transaction };

const LEVELS = ['year', 'month', 'day'] as const;

function groupKey(level: (typeof LEVELS)[number], date: Date) {
  const parts = [date.getFullYear(), date.getMonth(), date.getDate()];
  return `${level}_${parts.slice(0, LEVELS.indexOf(level) + 1).join('-')}`;
}

/**
 * Trasforma le transazioni (dalla più recente) in un elenco piatto anno > mese > giorno,
 * così la lista disegna solo le righe visibili. `closed` contiene le chiavi dei gruppi chiusi.
 */
export function buildHistoryRows(transactions: Transaction[], closed: ReadonlySet<string>): HistoryRow[] {
  const rows: HistoryRow[] = [];

  const addLevel = (items: Transaction[], depth: number) => {
    const level = LEVELS[depth];
    if (!level) {
      rows.push(...items.map((tx) => ({ kind: 'tx' as const, key: tx.id, tx })));
      return;
    }
    const groups = new Map<string, Transaction[]>();
    for (const tx of items) {
      const key = groupKey(level, new Date(tx.date));
      const group = groups.get(key);
      if (group) group.push(tx);
      else groups.set(key, [tx]);
    }
    for (const [key, group] of groups) {
      const open = !closed.has(key);
      rows.push({
        kind: level, key, date: new Date(group[0]!.date), open,
        sales: totalSales(group), costs: totalCosts(group),
      });
      if (open) addLevel(group, depth + 1);
    }
  };

  addLevel(transactions, 0);
  return rows;
}

export const inMonth = (transactions: Transaction[], month: Date) =>
  transactions.filter((tx) => {
    const date = new Date(tx.date);
    return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear();
  });
