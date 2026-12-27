// Selecting and sorting the entries of a list.
import Sortable from 'sortablejs';

const CONTROLS = 'input, textarea, button, select, option';

// A click selects an entry, with ctrl it is added or removed. Several entries can be selected by moving
// the mouse over them or with shift. "cancel" is a selector for the parts of an entry that do not select.
export function makeSelectable(list, { multiple = false, cancel = '', selected, stop } = {}) {
  const ignored = cancel ? `${CONTROLS}, ${cancel}` : CONTROLS;
  const entries = () => [...list.children].filter((x) => x.localName === 'li');
  const entryOf = (target) => entries().find((x) => x.contains(target));
  let lastClicked;

  list.addEventListener('mousedown', (event) => {
    const first = entryOf(event.target);
    if (event.button !== 0 || !first || event.target.closest(ignored)) return;
    event.preventDefault(); // Do not mark the text.
    document.activeElement?.blur();

    const toggle = multiple && (event.ctrlKey || event.metaKey);
    const kept = new Set(toggle ? entries().filter((x) => x.classList.contains('ui-selected')) : []);
    const anchor = multiple && event.shiftKey && lastClicked?.isConnected ? lastClicked : first;
    lastClicked = anchor;
    let marked = [];

    const mark = (last) => {
      const all = entries();
      const [from, to] = [all.indexOf(anchor), all.indexOf(last)].sort((a, b) => a - b);
      marked = multiple ? all.slice(from, to + 1) : [last];
      const remove = marked.length === 1 && kept.has(first);
      all.forEach((x) => {
        const isMarked = marked.includes(x);
        x.classList.toggle('ui-selecting', isMarked && !remove);
        x.classList.toggle('ui-selected', kept.has(x) && !(isMarked && remove));
      });
      if (remove) marked = [];
    };
    const onMove = (moveEvent) => {
      const entry = entryOf(moveEvent.target);
      if (entry) mark(entry);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      marked.forEach((x) => {
        x.classList.remove('ui-selecting');
        x.classList.add('ui-selected');
      });
      marked.forEach((x) => selected?.(x));
      stop?.();
    };
    mark(first);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

// The entries are moved with their handle. onMoved(entry, position) is called if the order has changed.
export function makeSortable(list, onMoved) {
  Sortable.create(list, {
    handle: '.handle',
    draggable: 'li',
    animation: 150,
    forceFallback: true, // Looks the same in all browsers and scrolls long lists.
    onEnd: ({ item, oldIndex, newIndex }) => {
      if (oldIndex !== newIndex) onMoved(item, newIndex);
    },
  });
}
