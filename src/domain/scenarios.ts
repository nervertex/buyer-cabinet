import { summarize, type Order, type Position } from './order';

export const scenarios = {
  received: 'Заявка получена',
  matching: 'Начало подбора',
  partial: 'Частичный подбор',
  paid: 'Счёт оплачен',
  completed: 'Подбор завершён',
};
export type Scenario = keyof typeof scenarios;
export function getScenario(search: string): Scenario {
  const key = new URLSearchParams(search).get('demo');
  return key && Object.hasOwn(scenarios, key) ? (key as Scenario) : 'partial';
}

function demoItem(item: Position, index: number, scenario: Scenario): Position {
  if (scenario === 'received' || (scenario === 'matching' && index >= 4))
    return {
      ...item,
      status: 'pending',
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    };
  if (scenario === 'completed' && item.status === 'pending' && item.id === 10)
    return {
      ...item,
      status: 'matched',
      supplierName: 'Тройник ПВХ DN160/110, 45°',
      supplierSku: 'DEMO-010',
      unitPriceKopecks: 120000,
      lineTotalKopecks: 120000 * item.quantity,
      shippingEta: '5-7 рабочих дней после оплаты',
    };
  return item;
}

export function buildView(order: Order, scenario: Scenario) {
  const items = order.items.map((item, index) => demoItem(item, index, scenario));
  const summary = summarize(items);
  const complete = summary.total > 0 && summary.total === summary.count;
  const step = complete ? 2 : summary.count > 0 ? 1 : 0;
  const issued = (scenario === 'partial' || scenario === 'paid') && order.invoice;
  const invoice = issued
    ? {
        number: issued.number,
        payment: scenario === 'paid' ? ('paid' as const) : order.paymentStatus,
      }
    : null;
  const invoiceStatus = invoice ? 'issued' : scenario === 'completed' ? 'preparing' : 'not_issued';
  return { items, ...summary, complete, step, invoice, invoiceStatus };
}
export type OrderView = ReturnType<typeof buildView>;
