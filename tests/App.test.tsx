// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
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
