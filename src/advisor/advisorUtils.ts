/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function calculatePercentage(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 100);
}

export function parseDate(dateStr: string): Date {
  return new Date(dateStr);
}

// Group array of objects by key
export function groupBy<T, K extends keyof any>(list: T[], getKey: (item: T) => K): Record<K, T[]> {
  return list.reduce((previous, current) => {
    const group = getKey(current);
    if (!previous[group]) {
      previous[group] = [];
    }
    previous[group].push(current);
    return previous;
  }, {} as Record<K, T[]>);
}
