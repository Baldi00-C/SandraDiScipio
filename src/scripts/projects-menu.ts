/** Small delays so the band neither flashes nor closes on a slanted movement. */
const OPEN_DELAY = 80;
const CLOSE_DELAY = 180;

/**
 * Wires the projects band of the desktop menu (D-134): it opens when a mouse
 * rests on the menu item, or with the arrow button (keyboard and touch), and
 * closes when the mouse or the focus leaves, with Esc or a click outside.
 */
export function setupProjectsMenu(root: Document): void {
  const item = root.querySelector<HTMLElement>("[data-projects-menu]");
  const button = item?.querySelector<HTMLButtonElement>("[data-projects-toggle]");
  if (!item || !button) return;

  let timer: number | undefined;
  const isOpen = () => item.hasAttribute("data-open");

  const setOpen = (open: boolean) => {
    window.clearTimeout(timer);
    item.toggleAttribute("data-open", open);
    button.setAttribute("aria-expanded", String(open));
  };

  const schedule = (open: boolean, delay: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => setOpen(open), delay);
  };

  item.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") schedule(true, OPEN_DELAY);
  });
  item.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") schedule(false, CLOSE_DELAY);
  });

  button.addEventListener("click", () => setOpen(!isOpen()));

  item.addEventListener("focusout", (event) => {
    const next = event.relatedTarget as Node | null;
    if (next && !item.contains(next)) setOpen(false);
  });

  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isOpen()) return;
    const hadFocus = item.contains(root.activeElement);
    setOpen(false);
    if (hadFocus) button.focus();
  });

  root.addEventListener("pointerdown", (event) => {
    if (isOpen() && !item.contains(event.target as Node)) setOpen(false);
  });
}
