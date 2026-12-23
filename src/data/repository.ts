import orderUrl from './order.json?url';
import { parseOrder, type Order } from '../domain/order';

import { matchesDocument } from './invoice';

export class InvalidOrder extends Error {}
export interface OrderRepository {
  load(signal: AbortSignal): Promise<Order & { hasDocument?: boolean }>;
}
export const demoRepository: OrderRepository = {
  async load(signal) {
    const response = await fetch(orderUrl, { signal });
    if (!response.ok) throw new Error('Не удалось получить заявку');
    const json = await response.text();
    let order: Order;
    try {
      order = parseOrder(JSON.parse(json));
    } catch {
      throw new InvalidOrder();
    }
    return { ...order, hasDocument: await matchesDocument(order) };
  },
};
