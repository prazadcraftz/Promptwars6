export interface ElOptions {
  readonly className?: string;
  readonly text?: string;
  readonly attrs?: Readonly<Record<string, string>>;
}

function applyAttributes(node: Element, attrs: Readonly<Record<string, string>> | undefined): void {
  if (attrs === undefined) return;
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
}

export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  opts?: ElOptions,
  ...children: ReadonlyArray<Node | string>
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (opts?.className !== undefined) node.className = opts.className;
  if (opts?.text !== undefined) node.textContent = opts.text;
  applyAttributes(node, opts?.attrs);
  if (children.length > 0) node.append(...children);
  return node;
}

export function svgEl(
  doc: Document,
  tag: string,
  attrs: Readonly<Record<string, string>> = {},
  ...children: readonly Element[]
): SVGElement {
  const node = doc.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
  if (children.length > 0) node.append(...children);
  return node;
}

const FOCUSABLE_SELECTOR = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

function collectFocusable(container: HTMLElement): HTMLElement[] {
  const nodes = container.querySelectorAll(FOCUSABLE_SELECTOR);
  const items: HTMLElement[] = [];
  for (const n of nodes) {
    if (n instanceof HTMLElement) items.push(n);
  }
  return items;
}

function handleTabTrap(event: KeyboardEvent, items: readonly HTMLElement[], doc: Document): void {
  const first = items[0];
  const last = items[items.length - 1];
  if (first === undefined || last === undefined) return;
  if (event.shiftKey && doc.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && doc.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function installFocusTrap(container: HTMLElement, doc: Document, onClose: () => void): () => void {
  const previous = doc.activeElement;
  collectFocusable(container)[0]?.focus();

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cleanup();
      onClose();
      return;
    }
    if (event.key === 'Tab') {
      handleTabTrap(event, collectFocusable(container), doc);
    }
  };
  const cleanup = (): void => {
    doc.removeEventListener('keydown', onKeyDown);
    if (previous instanceof HTMLElement) previous.focus();
  };
  doc.addEventListener('keydown', onKeyDown);
  return cleanup;
}
