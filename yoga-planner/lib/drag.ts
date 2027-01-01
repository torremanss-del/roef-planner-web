// Drag and drop with pointer events, so it works with mouse, pen and touch.

interface DragOptions {
  /** The element that follows the pointer (a copy is made). */
  card: HTMLElement;
  /** The row things are dropped into. Its children need a data-item attribute. */
  row: HTMLElement;
  /** Called with the position to insert at. */
  onDrop: (index: number) => void;
}

/** Where in the row a card dropped at (x, y) should go; -1 when outside. */
function dropIndex(row: HTMLElement, x: number, y: number): number {
  const box = row.getBoundingClientRect();
  if (x < box.left - 30 || x > box.right + 30 || y < box.top - 40 || y > box.bottom + 40) return -1;
  const items = [...row.querySelectorAll<HTMLElement>("[data-item]")];
  const at = items.findIndex((el) => {
    const r = el.getBoundingClientRect();
    return x < r.left + r.width / 2;
  });
  return at < 0 ? items.length : at;
}

export function startDrag(event: PointerEvent, { card, row, onDrop }: DragOptions) {
  if (event.button !== 0) return;
  const startX = event.clientX;
  const startY = event.clientY;
  const box = card.getBoundingClientRect();
  let ghost: HTMLElement | null = null;
  let x = startX;
  let y = startY;
  let frame = 0;

  const mark = (index: number) => {
    const items = [...row.querySelectorAll<HTMLElement>("[data-item]")];
    items.forEach((el, i) => {
      el.toggleAttribute("data-before", i === index);
      el.toggleAttribute("data-after", index === items.length && i === items.length - 1);
    });
    row.toggleAttribute("data-over", index >= 0);
  };

  // Scrolls the row when the card is held near either end.
  const scroll = () => {
    const r = row.getBoundingClientRect();
    if (y > r.top - 40 && y < r.bottom + 40) {
      if (x < r.left + 50) row.scrollLeft -= 9;
      else if (x > r.right - 50) row.scrollLeft += 9;
    }
    frame = requestAnimationFrame(scroll);
  };

  const move = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return;
    x = e.clientX;
    y = e.clientY;
    if (!ghost) {
      if (Math.hypot(x - startX, y - startY) < 6) return;
      ghost = card.cloneNode(true) as HTMLElement;
      ghost.classList.add("drag-ghost");
      ghost.style.width = box.width + "px";
      ghost.style.height = box.height + "px";
      document.body.append(ghost);
      card.classList.add("is-dragged");
      document.documentElement.classList.add("dragging");
      frame = requestAnimationFrame(scroll);
    }
    e.preventDefault();
    ghost.style.transform = `translate(${box.left + x - startX}px, ${box.top + y - startY}px) rotate(2deg)`;
    mark(dropIndex(row, x, y));
  };

  const stop = (e: Event) => {
    if (e instanceof PointerEvent && e.pointerId !== event.pointerId) return;
    if (e instanceof KeyboardEvent && e.key !== "Escape") return;
    window.removeEventListener("pointermove", move);
    for (const type of ["pointerup", "pointercancel", "keydown"]) window.removeEventListener(type, stop);
    cancelAnimationFrame(frame);
    if (!ghost) return;
    const index = e.type === "pointerup" ? dropIndex(row, x, y) : -1;
    ghost.remove();
    card.classList.remove("is-dragged");
    document.documentElement.classList.remove("dragging");
    mark(-1);
    // The click that follows a drag should not also press a button.
    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 50);
    if (index >= 0) onDrop(index);
  };
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };

  window.addEventListener("pointermove", move, { passive: false });
  for (const type of ["pointerup", "pointercancel", "keydown"]) window.addEventListener(type, stop);
}

/** Moves an item to the position it was dropped at. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to > from ? to - 1 : to, 0, item);
  return copy;
}
