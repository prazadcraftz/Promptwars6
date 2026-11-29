import type { CitedFactor } from '../features/impact/factors';
import type { StrategyMatch } from '../features/plan/types';
import { el, installFocusTrap } from './dom';
import type { UiDictionary } from './i18n';

export interface ChatTurn {
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

export function openFactorsModal(doc: Document, strategy: StrategyMatch, allFactors: readonly CitedFactor[], dict: UiDictionary): void {
  const overlay = el(doc, 'div', { className: 'fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4' });
  const dialog = el(doc, 'div', {
    className: 'vl-card max-h-[85vh] w-full max-w-lg overflow-y-auto p-5 space-y-3',
    attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'factors-modal-title' },
  });
  const titleText = dict.strategyTitles[strategy.id] ?? strategy.id;
  dialog.append(el(doc, 'h2', { className: 'text-lg font-bold', attrs: { id: 'factors-modal-title' }, text: `${dict.howCalculated}: ${titleText}` }));

  for (const factor of allFactors.filter((f) => strategy.factorIds.includes(f.id))) {
    dialog.append(el(doc, 'div', { className: 'vl-card p-3 text-sm space-y-1' },
      el(doc, 'p', { className: 'font-semibold', text: `${factor.source} (${factor.provenance})` }),
      el(doc, 'p', { className: 'vl-muted text-xs', text: `${String(factor.value)} ${factor.unit} — ${factor.note}` }),
    ));
  }

  const closeBtn = el(doc, 'button', { className: 'vl-btn-primary rounded px-4 py-2 text-sm font-medium', attrs: { type: 'button' }, text: dict.closeLabel });
  dialog.append(closeBtn);
  overlay.append(dialog);
  doc.body.append(overlay);
  const cleanup = installFocusTrap(dialog, doc, () => { overlay.remove(); });
  closeBtn.addEventListener('click', () => { cleanup(); overlay.remove(); });
}

function buildChatForm(
  doc: Document,
  dict: UiDictionary,
  onSubmitText: (text: string) => void,
): { form: HTMLFormElement; setPending: (pending: boolean) => void } {
  const input = el(doc, 'input', {
    className: 'vl-btn-ghost flex-1 rounded px-3 py-2 text-sm',
    attrs: { type: 'text', placeholder: dict.chatPlaceholder, 'aria-label': dict.chatPlaceholder },
  });
  const sendBtn = el(doc, 'button', { className: 'vl-btn-primary rounded px-4 py-2 text-sm font-medium', attrs: { type: 'submit' }, text: dict.chatSend });
  const form = el(doc, 'form', { className: 'flex gap-2' }, input, sendBtn);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q.length === 0) return;
    input.value = '';
    onSubmitText(q);
  });
  return {
    form,
    setPending: (pending: boolean): void => {
      input.disabled = pending;
      sendBtn.disabled = pending;
      sendBtn.textContent = pending ? dict.chatSending : dict.chatSend;
    },
  };
}

function renderChatMessages(doc: Document, thread: HTMLElement, history: readonly ChatTurn[], pendingLabel: string | null): void {
  const nodes = history.map((t) => el(doc, 'p', { className: 'vl-card p-2', text: `${t.role === 'user' ? 'You' : 'VayuLens'}: ${t.text}` }));
  if (pendingLabel !== null) nodes.push(el(doc, 'p', { className: 'vl-card p-2 vl-muted italic', text: `VayuLens: ${pendingLabel}` }));
  thread.replaceChildren(...nodes);
}

function buildDrawerHeader(doc: Document, dict: UiDictionary): { header: HTMLElement; closeBtn: HTMLButtonElement } {
  const closeBtn = el(doc, 'button', { className: 'vl-btn-ghost rounded px-3 py-1 text-sm', attrs: { type: 'button' }, text: dict.closeLabel });
  const header = el(doc, 'div', { className: 'flex items-center justify-between gap-2' },
    el(doc, 'h2', { className: 'text-lg font-bold', attrs: { id: 'chat-drawer-title' }, text: dict.chatTitle }),
    closeBtn,
  );
  return { header, closeBtn };
}

export function openChatDrawer(
  doc: Document,
  dict: UiDictionary,
  history: ChatTurn[],
  onAsk: (question: string) => Promise<{ answer: string; citedMetricLabel: string }>,
): void {
  const overlay = el(doc, 'div', { className: 'fixed inset-0 z-50 flex justify-end bg-black/50' });
  const dialog = el(doc, 'div', {
    className: 'vl-card flex h-full w-full max-w-md flex-col justify-between p-4 rounded-none',
    attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'chat-drawer-title' },
  });
  const thread = el(doc, 'div', { className: 'my-3 flex-1 space-y-2 overflow-y-auto text-sm' });
  renderChatMessages(doc, thread, history, null);

  const controls = buildChatForm(doc, dict, (q) => {
    history.push({ role: 'user', text: q });
    controls.setPending(true);
    renderChatMessages(doc, thread, history, dict.chatSending);
    void onAsk(q)
      .then((res) => { history.push({ role: 'assistant', text: `${res.answer} [${res.citedMetricLabel}]` }); })
      .catch(() => { history.push({ role: 'assistant', text: dict.chatError }); })
      .finally(() => { controls.setPending(false); renderChatMessages(doc, thread, history, null); });
  });

  const { header, closeBtn } = buildDrawerHeader(doc, dict);
  dialog.append(header, thread, controls.form);
  overlay.append(dialog);
  doc.body.append(overlay);
  const cleanup = installFocusTrap(dialog, doc, () => { overlay.remove(); });
  closeBtn.addEventListener('click', () => { cleanup(); overlay.remove(); });
}
