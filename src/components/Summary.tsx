import { useState, useRef, useLayoutEffect } from 'react';
import { Check, Download, FileClock } from 'lucide-react';
import type { OrderView } from '../domain/scenarios';
import { formatMoney, positions } from '../domain/order';
import { loadDocument } from '../data/invoice';
import parcel from './parcel.svg';
import s from './Summary.module.css';

function DownloadInvoice({ number }: { number: string }) {
  const request = useRef<AbortController | null>(null);
  useLayoutEffect(
    () => () => {
      request.current?.abort();
    },
    [],
  );

  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>('ready');
  async function download() {
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setStatus('loading');
    try {
      const pdf = await loadDocument(controller.signal);
      controller.signal.throwIfAborted();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(pdf);
      a.download = 'invoice-' + number + '.pdf';
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      setStatus('ready');
    } catch {
      setStatus('failed');
    } finally {
      window.clearTimeout(timeout);
      request.current = null;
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
      {status === 'failed' && (
        <p role="alert">Не удалось получить проверенный PDF. Повторите попытку.</p>
      )}
    </>
  );
}

export function Summary({ view: v, hasDocument }: { view: OrderView; hasDocument: boolean }) {
  const paid = v.invoice?.payment === 'paid';
  const billed = positions(v.count) === 'позиция' ? 'позицию' : positions(v.count);
  const remaining = v.total - v.count;
  const lastItem = v.items.find((item) => item.status === 'pending');
  const details = [
    'Заявка у менеджера. Дальше мы подберём товары и уточним цены. От вас пока ничего не требуется.',
    (remaining === 1 && lastItem
      ? 'Ещё подбираем «' + lastItem.clientName + '».'
      : 'Продолжаем подбирать товары и уточнять цены.') + ' От вас пока ничего не требуется.',
    v.invoiceStatus === 'preparing'
      ? 'Все товары подобраны. Проверьте состав предложения, пока мы готовим новый счёт.'
      : 'Все товары подобраны. Проверьте состав предложения.',
  ];
  return (
    <div className={s.overview}>
      <section className={s.progress} aria-label="Обработка заявки">
        <img src={parcel} alt="" />
        <div role="status">
          <h2>
            {v.count
              ? 'Подобрано ' +
                v.count +
                ' из ' +
                v.total +
                (positions(v.total) === 'позиция' ? ' позиции' : ' позиций')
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
          {v.invoice && (
            <span className={paid ? s.paid : s.unpaid}>{paid ? 'Оплачен' : 'Не оплачен'}</span>
          )}
        </div>
        <strong>{v.amount === null ? 'Цена уточняется' : formatMoney(v.amount)}</strong>
        <p>
          {v.invoice ? (
            <>
              За {v.count} {billed}. {!v.complete && 'Итог заявки может измениться. '}
              Учебный счёт. Оплачивать не нужно.
            </>
          ) : v.complete ? (
            'Все позиции учтены в сумме.'
          ) : v.count ? (
            'За ' + v.count + ' ' + billed + '. Итог может измениться.'
          ) : (
            'Стоимость появится после подбора.'
          )}
        </p>
        {v.invoice && hasDocument && !paid ? (
          <DownloadInvoice number={v.invoice.number} />
        ) : (
          <div className={s.unavailable}>
            <FileClock size={20} />
            {v.invoice
              ? paid
                ? 'В учебном PDF указан прежний статус оплаты'
                : 'PDF для этой версии недоступен'
              : v.invoiceStatus === 'preparing'
                ? 'Готовим новый счёт'
                : 'Счёт пока не выставлен'}
          </div>
        )}
      </section>
    </div>
  );
}
