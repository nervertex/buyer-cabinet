import orderUrl from './order.json?url';
import { parseOrder, type Order } from '../domain/order';

export interface OrderRepository {
  load(signal: AbortSignal): Promise<Order>;
}
export const demoRepository: OrderRepository = {
  async load(signal) {
    const response = await fetch(orderUrl, { signal });
    if (!response.ok) throw new Error('Не удалось получить заявку');
    return parseOrder(await response.json());
  },
};
