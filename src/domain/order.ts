import { z } from 'zod';

const money = z.int().nonnegative();
const text = z.string().trim().min(1);
const base = z.object({
  id: z.int().positive(),
  clientName: text,
  quantity: z.int().positive(),
  unit: text,
});
const position = z.discriminatedUnion('status', [
  base.extend({
    status: z.literal('matched'),
    supplierName: text,
    supplierSku: text,
    unitPriceKopecks: money,
    lineTotalKopecks: money,
    shippingEta: text.nullable(),
  }),
  base.extend({
    status: z.literal('pending'),
    supplierName: z.null(),
    supplierSku: z.null(),
    unitPriceKopecks: z.null(),
    lineTotalKopecks: z.null(),
    shippingEta: z.null(),
  }),
]);

export type Position = z.infer<typeof position>;

export function summarize(items: Position[]) {
  let count = 0;
  let amount = 0;
  for (const item of items) {
    if (item.status === 'pending') continue;
    const cost = item.quantity * item.unitPriceKopecks;
    if (cost !== item.lineTotalKopecks || !Number.isSafeInteger(amount + cost))
      throw new Error('Некорректная сумма позиции');
    amount += cost;
    count++;
  }
  return { count, total: items.length, amount: count ? amount : null };
}

// Only these fields cross the data boundary. In particular no document URLs or service notes.
const orderSchema = z.object({
  number: text,
  currency: z.literal('RUB'),
  processedCount: z.int().nonnegative(),
  totalCount: z.int().nonnegative(),
  totalKopecks: money,
  paymentStatus: z.enum(['unpaid', 'paid']).nullish(),
  payer: z.object({
    name: text,
    inn: z.string().regex(/^\d{10}$/),
    kpp: z.string().regex(/^\d{9}$/),
    address: text,
    email: z.email(),
    isFictional: z.literal(true),
  }),
  invoice: z.object({ number: text, isTraining: z.literal(true) }).nullish(),
  items: z.array(position),
});

export type Order = z.infer<typeof orderSchema>;
export function parseOrder(data: unknown) {
  const order = orderSchema.parse(data);
  const { count, total, amount } = summarize(order.items);
  if (
    (order.invoice ? !order.paymentStatus : order.paymentStatus === 'paid') ||
    new Set(order.items.map((item) => item.id)).size !== total ||
    total !== order.totalCount ||
    count !== order.processedCount ||
    (amount ?? 0) !== order.totalKopecks
  )
    throw new Error('Данные заявки не согласованы');
  return order;
}

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export function formatMoney(kopecks: number) {
  return rubles.format(kopecks / 100);
}
const plural = new Intl.PluralRules('ru');
export function positions(n: number) {
  const form = plural.select(n);
  return form === 'one' ? 'позиция' : form === 'few' ? 'позиции' : 'позиций';
}
