// input.js — mouse and keyboard for Emberfall.
// One delegated click handler reads data-action attributes written by
// render.js; keys mirror the same verbs so the duel is fully playable
// without a mouse: 1-8 hand, Q/W/E lanes, Space end turn, H help, M mute.

export function bindInput(stage, controller) {
  stage.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) {
      controller.onAction('background', {});
      return;
    }
    controller.onAction(target.dataset.action, target.dataset);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      controller.onKey('confirm');
    } else if (/^[1-8]$/.test(key)) {
      controller.onKey(`hand-${Number(key) - 1}`);
    } else if (key === 'q' || key === 'w' || key === 'e') {
      controller.onKey(`lane-${{ q: 0, w: 1, e: 2 }[key]}`);
    } else if (key === 'escape') {
      controller.onKey('escape');
    } else if (key === 'h') {
      controller.onKey('help');
    } else if (key === 'm') {
      controller.onKey('mute');
    }
  });
}
