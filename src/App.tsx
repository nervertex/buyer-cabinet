import { useEffect, useRef, useState } from 'react';
import { Building2, ChevronDown, Printer, SlidersHorizontal, X, CircleAlert } from 'lucide-react';
import { InvalidOrder, demoRepository, type OrderRepository } from './data/repository';
import type { Order } from './domain/order';
import { getScenario, scenarios, buildView, type Scenario } from './domain/scenarios';
import { Summary } from './components/Summary';
import { Positions } from './components/Positions';
import s from './App.module.css';

export function Failure({
  retry,
  reason,
}: {
  retry: () => void;
  reason?: 'timeout' | 'data' | 'network';
}) {
  return (
    <main className={s.failure} role="alert">
      <CircleAlert size={36} />
      <h1>Не удалось открыть заявку</h1>
      <p>
        {reason === 'data'
          ? 'Данные заявки не прошли проверку. Обратитесь к менеджеру.'
          : reason === 'timeout'
            ? 'Загрузка заняла слишком много времени. Повторите попытку.'
            : 'Проверьте соединение и попробуйте ещё раз. Если ошибка повторится, обратитесь к менеджеру.'}
      </p>
      <button className="primary" onClick={retry}>
        Повторить попытку
      </button>
    </main>
  );
}

type LoadState =
  | { status: 'loading' }
  | { status: 'failed'; reason: 'timeout' | 'data' | 'network' }
  | { status: 'ready'; order: Order & { hasDocument?: boolean } };

export function App({ repository = demoRepository }: { repository?: OrderRepository }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    const timer = window.setTimeout(() => {
      controller.abort();
      setState({ status: 'failed', reason: 'timeout' });
    }, 15000);
    repository
      .load(signal)
      .then((order) => {
        if (!signal.aborted) setState({ status: 'ready', order });
      })
      .catch((error: unknown) => {
        if (!signal.aborted)
          setState({
            status: 'failed',
            reason: error instanceof InvalidOrder ? 'data' : 'network',
          });
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [repository, attempt]);
  if (state.status === 'loading')
    return (
      <main className={s.skeleton} role="status">
        Загружаем заявку…
      </main>
    );
  if (state.status === 'failed')
    return (
      <Failure
        reason={state.reason}
        retry={() => {
          setState({ status: 'loading' });
          setAttempt(attempt + 1);
        }}
      />
    );
  if (!state.order.items.length)
    return (
      <main className={s.failure}>
        <h1>Заявка № {state.order.number}</h1>
        <p>В заявке пока нет позиций.</p>
      </main>
    );
  return <Cabinet order={state.order} />;
}

function Cabinet({ order }: { order: Order & { hasDocument?: boolean } }) {
  const [scenario, setScenario] = useState(() => getScenario(location.search));
  const dialog = useRef<HTMLDialogElement>(null);
  const view = buildView(order, scenario);
  useEffect(() => {
    document.title = 'Заявка № ' + order.number + ' · Снабдо';
    const onPop = () => setScenario(getScenario(location.search));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [order.number]);
  function changeScenario(value: Scenario) {
    const url = new URL(location.href);
    url.searchParams.set('demo', value);
    history.pushState(null, '', url);
    setScenario(value);
  }
  const payer = (
    <>
      <h2>Реквизиты плательщика</h2>
      <dl>
        {Object.entries({
          Организация: order.payer.name,
          ИНН: order.payer.inn,
          КПП: order.payer.kpp,
          Адрес: order.payer.address,
          'Эл. почта': order.payer.email,
        }).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
  return (
    <>
      <header className={s.header}>
        <div className="wrap">
          <div className={s.brand}>
            <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="34" height="34" />
            Снабдо
          </div>
          <span className={s.subtitle}>Кабинет покупателя</span>
          <label className={s.demo}>
            <SlidersHorizontal size={17} aria-hidden />
            Демо<span>-сценарий</span>
            <ChevronDown size={16} aria-hidden />
            <select
              aria-label="Демо-сценарий"
              value={scenario}
              onChange={(event) => changeScenario(event.target.value as Scenario)}
            >
              {Object.entries(scenarios).map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                  {key === 'partial' ? ' · исходный' : ''}
                </option>
              ))}
            </select>
          </label>
          <button
            className={s.company}
            aria-haspopup="dialog"
            onClick={() => dialog.current?.showModal()}
          >
            <span className={s.avatar}>
              <Building2 size={19} />
            </span>
            <span>
              {order.payer.name} <small>Реквизиты плательщика</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className={s.heading}>
          <h1>Заявка № {order.number}</h1>
          <span className={s.badge}>{['Получена', 'В работе', 'Подбор завершён'][view.step]}</span>
          <button
            className={s.print}
            aria-label="Распечатать заявку"
            onClick={() => window.print()}
          >
            <Printer size={18} />
            <span>Распечатать</span>
          </button>
        </div>
        <button
          className={s.mobilePayer}
          aria-label={order.payer.name + ' Реквизиты плательщика'}
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          <Building2 size={16} />
          {order.payer.name}
          <ChevronDown size={16} />
        </button>
        <Summary hasDocument={!!order.hasDocument} view={view} key={scenario} />
        <div className={s.paper}>{payer}</div>
        <Positions view={view} key={'items-' + scenario} />
        <footer>
          Демонстрационная версия · Все реквизиты вымышлены. Счёт не предназначен для оплаты.
        </footer>
      </main>
      <dialog
        ref={dialog}
        aria-label="Реквизиты плательщика"
        className={s.dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div>
          <button aria-label="Закрыть" onClick={() => dialog.current?.close()}>
            <X />
          </button>
          {payer}
          <p>Учебные реквизиты. Не используйте их для платежей.</p>
        </div>
      </dialog>
    </>
  );
}
