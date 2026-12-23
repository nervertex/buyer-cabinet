import { useRef, useState } from 'react';
import { Clock3, Search, X } from 'lucide-react';
import { formatMoney, type Position } from '../domain/order';
import type { OrderView } from '../domain/scenarios';
import { Product } from './Product';
import s from './Positions.module.css';

function Item({ item: p, visible }: { item: Position; visible: boolean }) {
  const pending = p.status === 'pending';
  const eta = p.shippingEta
    ?.replace(/^(\d+)-(\d+)(?= рабочих)/, '$1–$2')
    .replace(' рабочих', ' раб.')
    .replace(/ после оплаты$/, '');
  return (
    <tr className={visible ? '' : s.filtered}>
      <td>{p.id}</td>
      <td>
        <span className={s.mobile}>В заявке</span>
        {p.clientName}
      </td>
      <td>
        <span className={s.mobile}>Предложение</span>
        {pending ? (
          <span className={s.pending}>
            <Clock3 size={16} />
            Ожидает подбора
          </span>
        ) : (
          <div className={s.product}>
            <Product id={p.id} />
            <div>
              {p.supplierName}
              <small>{p.supplierSku}</small>
            </div>
          </div>
        )}
      </td>
      <td>
        <span className={s.mobile}>Кол-во</span>
        {p.quantity} {p.unit}
      </td>
      <td>
        <span className={s.mobile}>Цена за ед.</span>
        {pending ? '—' : formatMoney(p.unitPriceKopecks)}
      </td>
      <td>
        <span className={s.mobile}>Сумма</span>
        {pending ? '—' : formatMoney(p.lineTotalKopecks)}
      </td>
      <td>
        <span className={s.mobile}>Отгрузка</span>
        {eta ? (
          <>
            {eta}
            {p.shippingEta?.endsWith(' после оплаты') && <small>после оплаты</small>}
          </>
        ) : pending ? (
          '—'
        ) : (
          'Уточняется'
        )}
      </td>
    </tr>
  );
}

export function Positions({ view }: { view: OrderView }) {
  const search = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const matches = view.items.map(
    (item) =>
      (filter === 'all' || filter === item.status) &&
      [item.clientName, item.supplierName, item.supplierSku].some((name) =>
        name?.toLowerCase().includes(needle),
      ),
  );
  const count = matches.filter(Boolean).length;
  return (
    <section className={s.card} aria-label="Состав заявки">
      <div className={s.toolbar}>
        <h2>Состав заявки</h2>
        <div className={s.filters} role="group" aria-label="Фильтр позиций">
          {(
            [
              ['all', 'Все', view.total],
              ['matched', 'Подобраны', view.count],
              ['pending', 'В подборе', view.total - view.count],
            ] as const
          ).map(([key, name, num]) => (
            <button key={key} aria-pressed={key === filter} onClick={() => setFilter(key)}>
              {name} <span>{num}</span>
            </button>
          ))}
        </div>
        <div className={s.search}>
          <Search size={18} />
          <input
            ref={search}
            aria-label="Поиск по товарам"
            placeholder="Название или артикул"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              aria-label="Очистить поиск"
              onClick={() => {
                setQuery('');
                search.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <span className="sr" role="status">
        Показано {count} из {view.total}
      </span>
      <table aria-label="Товарные позиции">
        <thead>
          <tr>
            {[
              '№',
              'Ваша позиция',
              'Предложение поставщика',
              'Кол-во',
              'Цена за ед.',
              'Сумма',
              'Отгрузка',
            ].map((title) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {view.items.map((item, index) => (
            <Item key={item.id} item={item} visible={!!matches[index]} />
          ))}
        </tbody>
      </table>
      {!count && (
        <div className={s.empty}>
          <p>Таких позиций нет</p>
          <button
            onClick={() => {
              setFilter('all');
              setQuery('');
              search.current?.focus();
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
      <div className={s.total}>
        <span>
          Итого по подобранным позициям · {view.count} из {view.total}
        </span>
        <strong>{view.amount === null ? 'Уточняется' : formatMoney(view.amount)}</strong>
      </div>
      {!view.complete && (
        <p className={s.note}>
          В сумму входят только подобранные товары. После подбора остальных позиций стоимость может
          измениться.
        </p>
      )}
    </section>
  );
}
