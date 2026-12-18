import type { Tx } from './types'

// Demo account activity (fictional) for the last ~2 months, newest first.
const PLAN: [day: number, title: string, amount: number, cat: Tx['category']][] = [
  [1, 'Supermarkt', -64.38, 'expense'], [2, 'Tankstelle', -71.2, 'expense'], [3, 'Streaming-Abo', -13.99, 'expense'],
  [4, 'Restaurant', -48.5, 'expense'], [6, 'Drogerie', -23.47, 'expense'], [7, 'Supermarkt', -87.12, 'expense'],
  [9, 'Online-Shop', -129.99, 'expense'], [11, 'Fitnessstudio', -39.9, 'expense'], [12, 'Café', -9.8, 'expense'],
  [14, 'Supermarkt', -52.61, 'expense'], [15, 'Strom & Gas', -118, 'expense'], [16, 'Miete', -1150, 'expense'],
  [16, 'Gehalt', 3850, 'income'], [18, 'Handyvertrag', -29.99, 'expense'], [21, 'Supermarkt', -73.05, 'expense'],
  [24, 'Kino', -27, 'expense'], [27, 'Erstattung Versicherung', 84.6, 'income'], [30, 'Tankstelle', -66.4, 'expense'],
  [33, 'Supermarkt', -91.33, 'expense'], [36, 'Restaurant', -62, 'expense'], [40, 'Online-Shop', -54.9, 'expense'],
  [44, 'Strom & Gas', -118, 'expense'], [46, 'Miete', -1150, 'expense'], [46, 'Gehalt', 3850, 'income'],
  [50, 'Supermarkt', -68.74, 'expense'], [55, 'Bahnticket', -49.9, 'expense'], [58, 'Fitnessstudio', -39.9, 'expense'],
]

export function sampleTxs(now = new Date()): Tx[] {
  return PLAN.map(([day, title, amount, category], i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - day)
    d.setHours(9 + (i * 5) % 11, (i * 17) % 60, 0, 0)
    return { id: crypto.randomUUID(), date: d.toISOString(), title, amount, category }
  })
}
