import { describe, expect, it } from 'vitest';
import raw from '../src/data/order.json';
import { parseOrder, summarize, formatMoney, positions } from '../src/domain/order';
import { buildView, getScenario } from '../src/domain/scenarios';
const order = parseOrder(raw);
describe('Заявка', () => {
  it('проверяет суммы в целых копейках', () => {
    expect(summarize(order.items)).toEqual({ count: 9, total: 10, amount: 13178600 });
    expect(formatMoney(13178600).replace(/\s/g, ' ')).toBe('131 786 ₽');
    expect(formatMoney(345)).toContain('3,45');
  });
  it('не включает служебный текст и URL', () => {
    expect(order).not.toHaveProperty('processingNote');
    expect(order.invoice).not.toHaveProperty('url');
    expect(order.payer.inn).toBe('0000000000');
  });
  it('отличает отсутствие цены от нуля', () => {
    expect(summarize(order.items.filter((item) => item.status === 'pending')).amount).toBeNull();
    expect(summarize([]).amount).toBeNull();
  });
  it.each([
    { totalKopecks: 0 },
    { processedCount: 1 },
    { totalCount: 11 },
    { currency: 'USD' },
    { invoice: { number: 'test', isTraining: false } },
  ])('отклоняет несовместимые метаданные %j', (change) => {
    expect(() => parseOrder({ ...raw, ...change })).toThrow();
  });
  it.each([
    { id: 2 },
    { quantity: 0 },
    { unitPriceKopecks: null },
    { unitPriceKopecks: 1 },
    { lineTotalKopecks: 0 },
  ])('проверяет строки %j', (change) => {
    const data = structuredClone(raw);
    Object.assign(data.items[0]!, change);
    expect(() => parseOrder(data)).toThrow();
  });
  it('склоняет существительные', () =>
    expect([1, 2, 5, 11, 21].map(positions)).toEqual([
      'позиция',
      'позиции',
      'позиций',
      'позиций',
      'позиция',
    ]));
});
describe('Сценарии', () => {
  it.each([
    ['received', 0, null],
    ['matching', 4, 5473400],
    ['partial', 9, 13178600],
    ['completed', 10, 13658600],
  ] as const)('%s', (scenario, count, amount) => {
    const view = buildView(order, scenario);
    expect(view.count).toBe(count);
    expect(view.amount).toBe(amount);
    expect(Boolean(view.invoice)).toBe(scenario === 'partial');
    expect(order.items.at(-1)?.status).toBe('pending');
  });
  it('не связывает оплату с подбором', () => {
    const paid = buildView({ ...order, paymentStatus: 'paid' }, 'partial');
    expect(paid.step).toBe(1);
    expect(paid.invoice).toBeNull();
  });
  it('игнорирует неизвестный сценарий', () =>
    expect(getScenario('?demo=constructor')).toBe('partial'));
});
