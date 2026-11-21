// Native <dialog> helper: opens modal dialogs, wires close buttons and backdrop clicks, and restores opener focus.
// Imports: none.
// Exports: openDialog, closeDialog, wireDialog.

const openerMap = new WeakMap();

function resolveDialog(target) {
  return typeof target === 'string' ? document.querySelector(target) : target;
}

export function openDialog(target, openerEl = null) {
  const dlg = resolveDialog(target);
  if (!dlg) return;
  const trigger = openerEl || document.activeElement;
  if (trigger) openerMap.set(dlg, trigger);
  if (!dlg.open && typeof dlg.showModal === 'function') {
    dlg.showModal();
  }
}

export function closeDialog(target) {
  const dlg = resolveDialog(target);
  if (!dlg) return;
  if (dlg.open && typeof dlg.close === 'function') {
    dlg.close();
  }
}

export function wireDialog(target) {
  const dlg = resolveDialog(target);
  if (!dlg || dlg.dataset.dialogWired === 'true') return dlg;
  dlg.dataset.dialogWired = 'true';

  for (const btn of dlg.querySelectorAll('[data-dialog-close]')) {
    btn.addEventListener('click', () => closeDialog(dlg));
  }

  dlg.addEventListener('click', (event) => {
    if (event.target === dlg) {
      closeDialog(dlg);
    }
  });

  dlg.addEventListener('close', () => {
    const opener = openerMap.get(dlg);
    if (opener && typeof opener.focus === 'function') {
      opener.focus();
    }
  });

  return dlg;
}
