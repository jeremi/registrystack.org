// The local preview can run the exercise before the new skill is published.
// Keep the canonical address on every other host.
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  for (const url of document.querySelectorAll<HTMLElement>('[data-skill-url]')) {
    url.textContent = url.textContent?.replace('https://registrystack.org/', location.origin + '/') ?? '';
  }
}

// All panes are present in the static HTML. Only expose controls once
// their event handlers are ready. The content remains usable without JS.
for (const group of document.querySelectorAll<HTMLElement>('[data-switch]')) {
  const controls = group.querySelector<HTMLElement>('[data-controls]');
  if (!controls) continue;
  const buttons = Array.from(controls.querySelectorAll<HTMLButtonElement>('[data-choice]'));
  const panels = group.querySelectorAll<HTMLElement>('[data-pane]');
  const select = (value: string) => {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.choice === value));
    }
    for (const panel of panels) panel.hidden = panel.dataset.pane !== value;
    group.dataset.active = value;
  };
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(button.dataset.choice!));
    button.addEventListener('keydown', event => {
      const previous = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
      if (!previous && event.key !== 'ArrowRight' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      const next = buttons[(index + (previous ? -1 : 1) + buttons.length) % buttons.length];
      next.focus();
      next.click();
    });
  });
  const initial = buttons.find(button => button.dataset.choice === group.dataset.initial) ?? buttons[0];
  select(initial.dataset.choice!);
  controls.hidden = false;
}

const filters = document.querySelector<HTMLElement>('[data-filters]');
if (filters) {
  const rows = document.querySelectorAll<HTMLElement>('[data-capability]');
  const buttons = filters.querySelectorAll<HTMLButtonElement>('[data-filter]');
  const count = filters.querySelector<HTMLElement>('[data-count]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(button === other));
      let matches = 0;
      for (const row of rows) {
        row.hidden = button.dataset.filter !== 'all' && row.dataset.capability !== button.dataset.filter;
        if (!row.hidden) matches++;
      }
      if (count) count.textContent = String(matches);
    });
  }
  filters.hidden = false;
}
