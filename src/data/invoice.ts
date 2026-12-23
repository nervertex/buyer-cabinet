import type { Order } from '../domain/order';
import url from './invoice-demo.pdf?url';

// Fingerprints of the reviewed, normalized order snapshot and its original PDF.
// Replace together only after reconciling a new document with its source.
const snapshot = 'b5fe17038adbe758b5280875dd3c32e1b5f8667629864a05224a50b8e1ac7840';
const documentHash = '2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd';

async function sha256(data: ArrayBuffer) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function matchesDocument({
  number,
  payer,
  invoice,
  currency,
  items,
  paymentStatus,
}: Order) {
  if (!invoice || paymentStatus !== 'unpaid' || !globalThis.crypto?.subtle) return false;
  const bytes = new TextEncoder().encode(
    JSON.stringify({ number, payer, invoice, currency, items }),
  );
  return (await sha256(bytes.buffer)) === snapshot;
}

export async function loadDocument(signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Файл недоступен');
  const bytes = await response.arrayBuffer();
  if ((await sha256(bytes)) !== documentHash) throw new Error('Версия PDF не совпадает');
  return new Blob([bytes], { type: 'application/pdf' });
}
