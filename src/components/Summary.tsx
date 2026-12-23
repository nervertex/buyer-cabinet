import { useState } from 'react';
import { Check, Download, FileClock } from 'lucide-react';
import type { OrderView } from '../domain/scenarios';
import { formatMoney, positions } from '../domain/order';
import documentUrl from '../data/invoice-demo.pdf?url';
import parcel from './parcel.svg';
import s from './Summary.module.css';

function DownloadInvoice() {
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>('ready');
  async function download() {
    setStatus('loading');
    try {
      const response = await fetch(documentUrl, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error();
      const pdf = await response.blob();
      if (pdf.size !== 79481 || (await pdf.slice(0, 5).text()) !== '%PDF-') throw new Error();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(pdf);
      a.download = 'invoice-DEMO-853933.pdf';
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }
  return (
    <>
      <button className="primary" disabled={status === 'loading'} onClick={download}>
        <Download size={19} />
        {status === 'loading'
          ? 'Загружаем…'
          : status === 'failed'
            ? 'Повторить скачивание'
            : 'Скачать счёт'}
        <span>PDF · 78 КБ</span>
      </button>
      {status === 'failed' && <p role="alert">Не удалось скачать PDF. Проверьте соединение.</p>}
    </>
  );
}

export function Summary({ view: v }: { view: OrderView }) {
  const remaining = v.total - v.count;
  const lastItem = v.items.find((item) => item.status === 'pending');
  const details = [
    'Заявка у менеджера. Дальше мы подберём товары и уточним цены. От вас пока ничего не требуется.',
    (remaining === 1 && lastItem
      ? 'Ещё подбираем «' + lastItem.clientName + '».'
      : 'Продолжаем подбирать товары и уточнять цены.') + ' От вас пока ничего не требуется.',
    'Все товары подобраны. Проверьте состав предложения, пока мы готовим новый счёт.',
  ];
  return (
    <div className={s.overview}>
      <section className={s.progress} aria-label="Обработка заявки">
        <img src={parcel} alt="" />
        <div role="status">
          <h2>
            {v.count
              ? 'Подобрано ' + v.count + ' из ' + v.total + ' ' + positions(v.total)
              : 'Заявка получена'}
          </h2>
          <p>{details[v.step]}</p>
        </div>
        <ol>
          {['Заявка получена', 'Подбор товаров', 'Подбор завершён'].map((name, i) => (
            <li
              key={name}
              data-state={i < v.step || v.complete ? 'done' : i === v.step ? 'now' : 'next'}
              aria-current={i === v.step ? 'step' : undefined}
            >
              <span>
                {i < v.step || v.complete ? (
                  <Check size={15} strokeWidth={3} />
                ) : i === v.step ? (
                  <i />
                ) : (
                  i + 1
                )}
              </span>
              {name}
            </li>
          ))}
        </ol>
      </section>
      <section className={s.invoice} aria-label="Стоимость и счёт">
        <div>
          <h2>{v.invoice ? 'Счёт № ' + v.invoice.number : 'Стоимость предложения'}</h2>
          {v.invoice && <span className={s.unpaid}>Не оплачен</span>}
        </div>
        <strong>{v.amount === null ? 'Цена уточняется' : formatMoney(v.amount)}</strong>
        <p>
          {v.complete
            ? 'Все позиции учтены в сумме.'
            : v.count
              ? 'За ' + v.count + ' ' + positions(v.count) + '. Итог может измениться.'
              : 'Стоимость появится после подбора.'}
        </p>
        {v.invoice ? (
          <DownloadInvoice />
        ) : (
          <div className={s.unavailable}>
            <FileClock size={20} />
            {v.complete ? 'Готовим новый счёт' : 'Счёт пока не выставлен'}
          </div>
        )}
      </section>
    </div>
  );
}
