
/* Life Planner V9 Motion Hooks */
(() => {
  const markView = () => {
    const candidates = document.querySelectorAll(
      'main, .main-content, .content, .page, .view, .screen'
    );
    candidates.forEach(el => el.classList.add('lp-view-enter'));
  };

  const animateNewItems = (root = document) => {
    root.querySelectorAll(
      '.transaction, .transaction-item, .log-item, .workout-item, .food-item, .water-item, tr'
    ).forEach((el, i) => {
      if (!el.dataset.lpMotion) {
        el.dataset.lpMotion = '1';
        el.style.animationDelay = `${Math.min(i * 35, 210)}ms`;
        el.classList.add('lp-item-enter');
      }
    });
  };

  const observer = new MutationObserver(mutations => {
    let changed = false;
    for (const m of mutations) {
      if (m.addedNodes && m.addedNodes.length) { changed = true; break; }
    }
    if (changed) animateNewItems();
  });

  document.addEventListener('DOMContentLoaded', () => {
    markView();
    animateNewItems();
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
