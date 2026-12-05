(() => {
  'use strict';

  // Image fade-in
  document.querySelectorAll('.fade-img').forEach((img) => {
    const show = () => img.classList.add('is-in');
    if (img.complete) {
      show();
    } else {
      img.addEventListener('load', show, { once: true });
      img.addEventListener('error', show, { once: true });
    }
  });

  // Dot-matrix eye patterns (11x5 grid: 0=empty, 1=lid, 2=sclera, 3=pupil)
  const EYE_OPEN = [
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 2, 2, 2, 3, 2, 2, 2, 1, 0],
    [1, 2, 2, 2, 3, 3, 3, 2, 2, 2, 1],
    [0, 1, 2, 2, 2, 3, 2, 2, 2, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0]
  ];

  const EYE_CLOSED = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ];

  function createEye(container) {
    if (!container) return null;
    const grid = document.createElement('div');
    grid.className = 'dot-eye';
    grid.style.gridTemplateColumns = 'repeat(11, auto)';
    const cells = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 11; c++) {
        const cell = document.createElement('span');
        cell.className = 'dot-eye-cell';
        grid.appendChild(cell);
        cells.push(cell);
      }
    }
    container.appendChild(grid);

    function setOpen(open) {
      const pattern = open ? EYE_OPEN : EYE_CLOSED;
      let idx = 0;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 11; c++) {
          const val = pattern[r][c];
          const cell = cells[idx++];
          cell.className = 'dot-eye-cell';
          if (val === 1) cell.classList.add('is-lid');
          else if (val === 2) cell.classList.add('is-sclera');
          else if (val === 3) cell.classList.add('is-pupil');
        }
      }
    }

    return { setOpen };
  }

  const heroEye = createEye(document.getElementById('hero-eye'));
  if (heroEye) heroEye.setOpen(true);

  // Surveillance-cannot-reach simulation
  const simEyeEl = document.getElementById('sim-eye');
  const simEyeLabel = document.getElementById('sim-eye-label');
  const simSeal = document.getElementById('sim-seal');
  const simText = document.getElementById('sim-text');
  const simStatus = document.getElementById('sim-status');

  if (!simEyeEl || !simText) return;

  const simEye = createEye(simEyeEl);
  const ENTRY = '雨がやんだので、ベランダの鉢に水をやった。静かな夜だ。';
  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderCompletedStatic() {
    simEye.setOpen(false);
    simEyeLabel.textContent = '監視: 遮断済み';
    simEyeLabel.classList.remove('is-watching');
    simText.textContent = ENTRY;
    simText.classList.remove('is-obscured');
    simSeal.textContent = 'LOCKED';
    simSeal.classList.add('is-locked');
    simStatus.textContent = '端末内に保存 — 外部送信なし';
  }

  if (reducedMotion) {
    renderCompletedStatic();
    return;
  }

  let charIndex = 0;
  let eyeOpen = false;
  let inView = false;
  let timer = 0;
  let phase = 'typing'; // 'typing' | 'sealed'
  let tickCount = 0;

  function updateView() {
    simEye.setOpen(eyeOpen);
    if (eyeOpen) {
      simEyeLabel.textContent = '監視: 走査中';
      simEyeLabel.classList.add('is-watching');
      simText.classList.add('is-obscured');
    } else {
      simEyeLabel.textContent = '監視: 待機中';
      simEyeLabel.classList.remove('is-watching');
      simText.classList.remove('is-obscured');
    }

    if (phase === 'sealed') {
      simSeal.textContent = 'LOCKED';
      simSeal.classList.add('is-locked');
      simStatus.textContent = '端末内に保存 — 外部送信なし';
    } else {
      simSeal.textContent = '';
      simSeal.classList.remove('is-locked');
      simStatus.textContent = 'ローカル記録中...';
    }
  }

  function step() {
    if (!inView || document.hidden) return;

    tickCount++;
    if (phase === 'typing') {
      // Periodically open the eye during typing
      if (tickCount % 16 === 6) {
        eyeOpen = true;
      } else if (tickCount % 16 === 12) {
        eyeOpen = false;
      }

      if (charIndex < ENTRY.length) {
        charIndex++;
        simText.textContent = ENTRY.slice(0, charIndex);
      } else {
        phase = 'sealed';
        eyeOpen = false;
        tickCount = 0;
      }
      updateView();
      timer = window.setTimeout(step, 95);
    } else {
      // Hold sealed state, then reset quietly
      if (tickCount >= 18) {
        charIndex = 0;
        phase = 'typing';
        eyeOpen = false;
        tickCount = 0;
        simText.textContent = '';
        updateView();
        timer = window.setTimeout(step, 350);
      } else {
        timer = window.setTimeout(step, 150);
      }
    }
  }

  function start() {
    if (timer) return;
    updateView();
    timer = window.setTimeout(step, 200);
  }

  function stop() {
    if (timer) {
      window.clearTimeout(timer);
      timer = 0;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (inView) start();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView && !document.hidden) start();
        else stop();
      },
      { threshold: 0.2 }
    );
    io.observe(simEyeEl.closest('.sim-frame') || simEyeEl);
  } else {
    inView = true;
    start();
  }
})();
