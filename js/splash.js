
  (() => {
    const el = document.getElementById('pho-splash');
    const bar = document.getElementById('pho-splash-bar');
    const status = document.getElementById('pho-splash-status');
    if (!el || !bar || !status) return;
    const msgs = [
      'Đang trải nhựa đường...',
      'Đang dựng Bitexco...',
      'Đang kéo dây điện...',
      'Đang gọi dân về phố...'
    ];
    const duration = 4300;
    const start = performance.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      bar.style.width = '100%';
      status.textContent = msgs[msgs.length - 1];
      el.classList.add('is-hiding');
      document.body.classList.remove('is-loading');
      setTimeout(() => {
        el.style.display = 'none';
        try {
          if (localStorage.getItem('phoNho_seenIntro') !== '1' && typeof window.showNpcIntro === 'function') {
            window.showNpcIntro();
          }
        } catch (e) {
          if (typeof window.showNpcIntro === 'function') window.showNpcIntro();
        }
      }, 620);
    };
    // Đường cong tiến độ tự nhiên: khựng nhẹ ở ~35% và ~78% khoảng 0.3s như đang tải tài nguyên thật
    const calcProgress = (t) => {
      const segs = [
        [0.00, 0.28, 0.00, 0.35],
        [0.28, 0.35, 0.35, 0.35], // dừng nhẹ ~0.3s ở 35%
        [0.35, 0.68, 0.35, 0.78],
        [0.68, 0.75, 0.78, 0.78], // dừng nhẹ ~0.3s ở 78%
        [0.75, 1.00, 0.78, 1.00],
      ];
      for (const [t0, t1, v0, v1] of segs) {
        if (t <= t1) {
          const u = (t1 === t0) ? 1 : (t - t0) / (t1 - t0);
          return v0 + (v1 - v0) * (1 - Math.pow(1 - u, 1.6));
        }
      }
      return 1;
    };
    const tick = (now) => {
      if (done) return;
      const p = Math.min(1, (now - start) / duration);
      const val = calcProgress(p);
      bar.style.width = Math.round(val * 100) + '%';
      const idx = Math.min(msgs.length - 1, Math.floor(val * msgs.length));
      if (status.textContent !== msgs[idx]) status.textContent = msgs[idx];
      if (p >= 1) { finish(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    el.addEventListener('pointerdown', () => {
      if (typeof ensureAudio === 'function' && !(typeof state !== 'undefined' && state.muted)) ensureAudio();
      if (performance.now() - start >= 350) finish();
    });
  })();
  