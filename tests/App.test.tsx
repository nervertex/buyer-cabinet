// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest';
import { act, render, screen, cleanup, fireEvent } from '@testing-library/react';
import { App } from '../src/App';
import raw from '../src/data/order.json';
import { parseOrder } from '../src/domain/order';
afterEach(cleanup);
it('показывает ошибку и позволяет повторить загрузку', async () => {
  let failed = true;
  render(
    <App
      repository={{
        async load() {
          if (failed) throw Error();
          return parseOrder(raw);
        },
      }}
    />,
  );
  expect(screen.getByText('Загружаем заявку…')).toBeTruthy();
  await screen.findByRole('alert');
  failed = false;
  fireEvent.click(screen.getByRole('button', { name: 'Повторить попытку' }));
  await screen.findByRole('heading', { name: 'Заявка № 853933' });
  expect(screen.queryByText(/продумайте самостоятельно/)).toBeNull();
});
it('показывает пустое состояние', async () => {
  render(
    <App
      repository={{
        async load() {
          return parseOrder({
            ...raw,
            items: [],
            totalCount: 0,
            processedCount: 0,
            totalKopecks: 0,
          });
        },
      }}
    />,
  );
  await screen.findByText('В заявке пока нет позиций.');
});

import { vi } from 'vitest';
it('прерывает зависший запрос и показывает причину', async () => {
  vi.useFakeTimers();
  try {
    let signal: AbortSignal | undefined;
    render(
      <App
        repository={{
          load(s) {
            signal = s;
            return new Promise(() => {});
          },
        }}
      />,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15001);
    });
    expect(signal?.aborted).toBe(true);
    expect(screen.getByRole('alert').textContent).toContain('слишком много времени');
  } finally {
    vi.useRealTimers();
  }
});
it('показывает сумму за одну позицию без выставленного счёта', async () => {
  const first = raw.items[0]!;
  const order = parseOrder({
    ...raw,
    invoice: null,
    items: [first, raw.items.at(-1)],
    processedCount: 1,
    totalCount: 2,
    totalKopecks: first.lineTotalKopecks,
  });
  render(
    <App
      repository={{
        async load() {
          return order;
        },
      }}
    />,
  );
  await screen.findByText(/За 1 позицию/);
  expect(screen.getByText('Счёт пока не выставлен')).toBeTruthy();
});
