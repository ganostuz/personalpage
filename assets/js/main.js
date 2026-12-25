(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('[data-theme-toggle]');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const supportedThemes = ['light', 'dark'];
  const themeFromQuery = new URLSearchParams(window.location.search).get('theme');
  const themeFromWindow = window.name.startsWith('stanislav-theme:') ? window.name.replace('stanislav-theme:', '') : null;

  const readStoredTheme = () => {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null;
    }
  };

  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const initialTheme = [themeFromQuery, readStoredTheme(), themeFromWindow].find((theme) => supportedThemes.includes(theme)) || systemTheme;
  root.dataset.theme = initialTheme;

  const effectiveTheme = () => {
    if (supportedThemes.includes(root.dataset.theme)) return root.dataset.theme;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const updateToggleLabel = () => {
    if (!toggle) return;
    toggle.setAttribute('aria-label', effectiveTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  };

  const updateThemeColor = () => {
    if (!themeColor) return;
    themeColor.setAttribute('content', effectiveTheme() === 'dark' ? '#121512' : '#f7f7f5');
  };

  const carryThemeAcrossFileLinks = (theme) => {
    if (window.location.protocol !== 'file:') return;

    document.querySelectorAll('a[href]').forEach((link) => {
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('http')) return;

      const target = new URL(href, window.location.href);
      if (target.protocol !== 'file:') return;
      target.searchParams.set('theme', theme);
      link.href = target.href;
    });
  };

  const rememberTheme = (theme) => {
    window.name = `stanislav-theme:${theme}`;

    try {
      localStorage.setItem('theme', theme);
    } catch {}

    if (window.location.protocol === 'file:') {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('theme', theme);
      window.history.replaceState(null, '', currentUrl.href);
    }

    carryThemeAcrossFileLinks(theme);
  };

  updateToggleLabel();
  updateThemeColor();
  rememberTheme(effectiveTheme());

  toggle?.addEventListener('click', () => {
    root.dataset.theme = effectiveTheme() === 'dark' ? 'light' : 'dark';
    updateToggleLabel();
    updateThemeColor();
    rememberTheme(root.dataset.theme);
  });

  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = new Date().getFullYear();
  });

  document.querySelectorAll('[data-tabs]').forEach((tabGroup) => {
    const tabs = [...tabGroup.querySelectorAll('[role="tab"]')];
    const panels = [...tabGroup.querySelectorAll('[role="tabpanel"]')];
    const tabList = tabGroup.querySelector('[role="tablist"]');
    const getSelectedTab = () => tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0];
    const updateTabIndicator = (tab) => {
      if (!tabList || !tab) return;
      tabList.style.setProperty('--tab-indicator-height', `${tab.offsetHeight}px`);
      tabList.style.setProperty('--tab-indicator-y', `${tab.offsetTop}px`);
    };

    window.requestAnimationFrame(() => updateTabIndicator(getSelectedTab()));

    const activateTab = (selectedTab) => {
      updateTabIndicator(selectedTab);

      tabs.forEach((tab) => {
        const isSelected = tab === selectedTab;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
      });

      panels.forEach((panel) => {
        panel.hidden = panel.id !== selectedTab.dataset.tab;
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (event) => {
        const previousKeys = ['ArrowLeft', 'ArrowUp'];
        const nextKeys = ['ArrowRight', 'ArrowDown'];
        let nextIndex = index;

        if (previousKeys.includes(event.key)) nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (nextKeys.includes(event.key)) nextIndex = (index + 1) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex === index) return;

        event.preventDefault();
        activateTab(tabs[nextIndex]);
        tabs[nextIndex].focus();
      });
    });

    if ('ResizeObserver' in window && tabList) {
      new ResizeObserver(() => updateTabIndicator(getSelectedTab())).observe(tabList);
    }
  });

  const revealElements = [...document.querySelectorAll([
    '.hero > *',
    '.numbered-heading',
    '.experience',
    '.featured-project',
    '.section-intro',
    '.writing-item',
    '.section-link',
    '.contact-section > *',
    '.page-title',
    '.page-intro',
    '.about-layout',
    '.about-section',
    '.page-links',
    '.project-card',
    '.back-link',
    '.article-header',
    '.article-body',
    '.site-footer',
  ].join(','))];

  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    let previousParent = null;
    let staggerIndex = 0;
    const initialViewportBottom = window.innerHeight + 32;

    revealElements.forEach((element) => {
      staggerIndex = element.parentElement === previousParent ? staggerIndex + 1 : 0;
      previousParent = element.parentElement;
      element.dataset.reveal = element.classList.contains('featured-project-reverse')
        ? 'from-right'
        : element.classList.contains('featured-project')
          ? 'from-left'
          : '';
      element.style.setProperty('--reveal-delay', `${Math.min(staggerIndex, 4) * 65}ms`);
      const bounds = element.getBoundingClientRect();
      if (bounds.top < initialViewportBottom && bounds.bottom > 0) element.classList.add('is-visible');
    });

    root.classList.add('motion-ready');

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    window.requestAnimationFrame(() => {
      revealElements.filter((element) => !element.classList.contains('is-visible')).forEach((element) => revealObserver.observe(element));
    });
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'dot-grid';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const context = canvas.getContext('2d');
  const finePointer = window.matchMedia('(pointer: fine)');
  const pointer = { x: 0, y: 0, active: false, dragging: false, lastX: 0, lastY: 0, lastCell: -1 };
  let animationFrame = 0;
  let isAnimating = false;
  let lastScrollY = window.scrollY;
  let scrollMomentum = 0;

  // background effects: twinkling stars (parked for now) and breathing waves
  const starsEnabled = false;
  const wavesEnabled = true;

  // The dots belong to the page, not the screen: one dot per cell of a page-sized grid, so they
  // scroll away with the content. Only the rows in view are simulated and drawn.
  const grid = { spacing: 0, cols: 0, rows: 0 };
  const gridArrays = [
    ['offsetX', Float32Array, 0],
    ['offsetY', Float32Array, 0],
    ['velocityX', Float32Array, 0],
    ['velocityY', Float32Array, 0],
    ['arrival', Float64Array, -Infinity], // when the wave last reached this dot
    ['directionX', Float32Array, 0],      // which way that wave was travelling
    ['directionY', Float32Array, 0],
    ['slowness', Float32Array, 1],        // uneven terrain that bends the wave fronts
  ];

  const sizeGrid = (cols, rows, keepState) => {
    gridArrays.forEach(([key, Type, initial]) => {
      const array = new Type(cols * rows).fill(initial);
      if (keepState && grid[key]) array.set(grid[key]);
      grid[key] = array;
    });
    grid.cols = cols;
    grid.rows = rows;
  };

  const pageRows = () => Math.ceil((Math.max(document.documentElement.scrollHeight, window.innerHeight) - grid.spacing / 2) / grid.spacing) + 2;

  // a few long, randomly oriented sine waves summed: smooth hills and valleys, value about -1..1
  const shapeTerrain = () => {
    const { cols, spacing, slowness } = grid;
    const waves = Array.from({ length: 4 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const frequency = (Math.PI * 2) / (180 + Math.random() * 320);
      return { fx: Math.cos(angle) * frequency, fy: Math.sin(angle) * frequency, phase: Math.random() * Math.PI * 2 };
    });
    for (let cell = 0; cell < slowness.length; cell += 1) {
      const x = (cell % cols) * spacing;
      const y = Math.floor(cell / cols) * spacing;
      const height = waves.reduce((sum, wave) => sum + Math.sin(x * wave.fx + y * wave.fy + wave.phase), 0) / waves.length;
      slowness[cell] = 1 + 0.75 * height;
    }
  };

  // minimal binary heap ordered by the first item of each entry (a time)
  const createHeap = () => {
    let items = [];
    return {
      size: () => items.length,
      peek: () => items[0],
      clear: () => { items = []; },
      push(entry) {
        items.push(entry);
        let index = items.length - 1;
        while (index > 0) {
          const parent = (index - 1) >> 1;
          if (items[parent][0] <= items[index][0]) break;
          [items[parent], items[index]] = [items[index], items[parent]];
          index = parent;
        }
      },
      pop() {
        const top = items[0];
        const last = items.pop();
        if (items.length > 0) {
          items[0] = last;
          let index = 0;
          for (;;) {
            const left = index * 2 + 1;
            const right = left + 1;
            let smallest = index;
            if (left < items.length && items[left][0] < items[smallest][0]) smallest = left;
            if (right < items.length && items[right][0] < items[smallest][0]) smallest = right;
            if (smallest === index) break;
            [items[smallest], items[index]] = [items[index], items[smallest]];
            index = smallest;
          }
        }
        return top;
      },
    };
  };

  // Breathing waves. A dot that is reached breathes once (a quick inhale, slower exhale) and
  // wakes its neighbours, then rests for a while. Resting dots can't be woken, so every wave
  // only travels into dots not activated yet, and waves that meet cancel out. Waves start from
  // ragged seed shapes every few seconds, from a mouse click, or along a mouse drag.
  const waveDuration = 1500;   // one dot's breath as the wave passes, ms
  const cellTravelTime = 110;  // average time for the wave to move one dot, ms
  const restTime = 2200;       // after being reached, a dot ignores waves for this long, ms
  const seedHold = 550;        // a seed shape breathes this long before its wave leaves, ms
  const waveQueue = createHeap();
  let lastWaveTick = 0;
  let nextSeedAt = performance.now() + 1200;

  const wake = (time, cell, directionX, directionY, hold = 0) => {
    waveQueue.push([time, cell, directionX, directionY, hold]);
  };

  const spreadWaves = (now) => {
    const { cols, rows, arrival, directionX, directionY, slowness } = grid;

    while (waveQueue.size() > 0 && waveQueue.peek()[0] <= now) {
      const [time, cell, waveX, waveY, hold] = waveQueue.pop();
      if (cell >= arrival.length || time - arrival[cell] < restTime) continue;
      arrival[cell] = time;
      directionX[cell] = waveX;
      directionY[cell] = waveY;

      const col = cell % cols;
      const row = (cell - col) / cols;
      for (let stepRow = -1; stepRow <= 1; stepRow += 1) {
        for (let stepCol = -1; stepCol <= 1; stepCol += 1) {
          if (stepCol === 0 && stepRow === 0) continue;
          const nextCol = col + stepCol;
          const nextRow = row + stepRow;
          if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows) continue;
          const next = nextCol + nextRow * cols;
          const length = Math.hypot(stepCol, stepRow);
          const nextTime = time + hold + cellTravelTime * length * slowness[next] * (0.8 + Math.random() * 0.4);
          if (nextTime - arrival[next] < restTime) continue;

          // the push direction follows the wave, smoothed with the direction it came from
          const pushX = stepCol / length + waveX * 1.5;
          const pushY = stepRow / length + waveY * 1.5;
          const pushLength = Math.hypot(pushX, pushY) || 1;
          wake(nextTime, next, pushX / pushLength, pushY / pushLength);
        }
      }
    }
  };

  // grow a ragged seed shape by adding random dots from its edge; faster terrain is preferred,
  // so the seed comes out lopsided and branching rather than round
  const growSeed = (originCol, originRow, cellCount) => {
    const { cols, rows, slowness } = grid;
    const taken = new Set([originCol + originRow * cols]);
    const edge = [[originCol, originRow]];
    const cells = [];
    while (edge.length > 0 && cells.length < cellCount) {
      const pick = Math.floor(Math.random() * edge.length);
      const [col, row] = edge[pick];
      edge[pick] = edge[edge.length - 1];
      edge.pop();
      const chance = 0.2 + 0.8 * (1.75 - slowness[col + row * cols]) / 1.5;
      if (cells.length > 0 && Math.random() > chance) continue;
      cells.push([col, row]);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([stepCol, stepRow]) => {
        const nextCol = col + stepCol;
        const nextRow = row + stepRow;
        const key = nextCol + nextRow * cols;
        if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows || taken.has(key)) return;
        taken.add(key);
        edge.push([nextCol, nextRow]);
      });
    }
    return cells;
  };

  // one to three seed shapes somewhere in view, a little apart in time
  const plantSeeds = (now) => {
    shapeTerrain();
    const { cols, rows, spacing } = grid;
    const firstRow = Math.max(0, Math.floor(window.scrollY / spacing));
    const visibleRows = Math.ceil(window.innerHeight / spacing);
    const seedCount = 1 + Math.floor(Math.random() * 3);

    for (let seed = 0; seed < seedCount; seed += 1) {
      const delay = seed === 0 ? 0 : Math.random() * 2500;
      const originCol = Math.floor(Math.random() * cols);
      const originRow = Math.min(rows - 1, firstRow + Math.floor(Math.random() * visibleRows));
      growSeed(originCol, originRow, 25 + Math.floor(Math.random() * 35)).forEach(([col, row]) => {
        const length = Math.hypot(col - originCol, row - originRow) || 1;
        wake(now + delay + Math.random() * 250, col + row * cols, (col - originCol) / length, (row - originRow) / length, seedHold);
      });
    }
  };

  const tickWaves = (now) => {
    if (!wavesEnabled || !grid.cols) return;
    // the loop was paused (hidden tab, idle phone): drop waves instead of replaying them at once
    if (now - lastWaveTick > 400) waveQueue.clear();
    lastWaveTick = now;
    if (now >= nextSeedAt) {
      plantSeeds(now);
      nextSeedAt = now + 5000 + Math.random() * 5000;
    }
    spreadWaves(now);
  };

  const cellAt = (clientX, clientY) => {
    const { spacing, cols, rows } = grid;
    const col = Math.round((clientX - spacing / 2) / spacing);
    const row = Math.round((clientY + window.scrollY - spacing / 2) / spacing);
    if (col < 0 || row < 0 || col >= cols || row >= rows) return -1;
    return col + row * cols;
  };

  // clicking starts a ring; dragging wakes the dots under the cursor, pushed the way it moves
  const stirWaves = (clientX, clientY) => {
    const cell = cellAt(clientX, clientY);
    if (cell < 0 || cell === pointer.lastCell) return;
    const moveX = clientX - pointer.lastX;
    const moveY = clientY - pointer.lastY;
    const moveLength = Math.hypot(moveX, moveY) || 1;
    pointer.lastCell = cell;
    pointer.lastX = clientX;
    pointer.lastY = clientY;
    wake(performance.now(), cell, moveX / moveLength, moveY / moveLength);
  };

  // inhale is quick (25% of the breath), exhale slower; both ease in and out
  const waveEnvelope = (progress) => (progress < 0.25
    ? Math.sin(Math.PI / 2 * progress / 0.25) ** 2
    : Math.cos(Math.PI / 2 * (progress - 0.25) / 0.75) ** 2);

  const maxPulses = 3;
  const pulses = new Map();
  let nextPulseAt = 0;

  const startPulses = (now) => {
    if (!starsEnabled || !grid.cols) return;
    pulses.forEach((pulse, cell) => {
      if (now - pulse.start >= pulse.duration) pulses.delete(cell);
    });
    if (now < nextPulseAt || pulses.size >= maxPulses) return;

    const firstRow = Math.floor(window.scrollY / grid.spacing);
    const row = firstRow + Math.floor(Math.random() * Math.ceil(window.innerHeight / grid.spacing));
    const cell = row * grid.cols + Math.floor(Math.random() * grid.cols);
    if (cell >= grid.offsetX.length || pulses.has(cell)) return;
    pulses.set(cell, { start: now, duration: 1200 + Math.random() * 800 });
    nextPulseAt = now + 600 + Math.random() * 1400;
  };

  const fitGridToPage = () => {
    if (!grid.cols) return;
    const rows = pageRows();
    if (rows > grid.rows) sizeGrid(grid.cols, rows, true);
  };

  const resizeDotGrid = () => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    const spacing = width < 600 ? 26 : 30;

    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const cols = Math.ceil((width - spacing / 2) / spacing);
    if (spacing !== grid.spacing || cols !== grid.cols) {
      grid.spacing = spacing;
      sizeGrid(cols, pageRows(), false);
      shapeTerrain();
      waveQueue.clear();
      pulses.clear();
    } else {
      fitGridToPage();
    }
  };

  const drawDotGrid = (interactive) => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    context.clearRect(0, 0, width, height);
    if (!grid.cols) return false;

    const influenceRadius = 125;
    const darkMode = root.dataset.theme === 'dark';
    const dotColor = darkMode ? '142, 213, 179' : '29, 105, 81';
    const dotRgb = darkMode ? [142, 213, 179] : [29, 105, 81];
    const crestRgb = darkMode ? [214, 252, 234] : [0, 150, 102];
    const starBlue = darkMode ? '150, 190, 255' : '40, 105, 215';
    const baseOpacity = darkMode ? 0.1 : 0.13;
    const now = performance.now();
    const scrollY = window.scrollY;
    const { spacing, cols, rows, offsetX, offsetY, velocityX, velocityY, arrival, directionX, directionY } = grid;
    const firstRow = Math.max(0, Math.floor((scrollY - spacing) / spacing));
    const lastRow = Math.min(rows - 1, Math.ceil((scrollY + height) / spacing));
    let particlesMoving = false;

    for (let row = firstRow; row <= lastRow; row += 1) {
      const pageY = spacing / 2 + row * spacing;
      const screenY = pageY - scrollY;

      for (let col = 0; col < cols; col += 1) {
        const cell = col + row * cols;
        const screenX = spacing / 2 + col * spacing;
        const currentX = screenX + offsetX[cell];
        const currentY = screenY + offsetY[cell];
        const deltaX = pointer.x - currentX;
        const deltaY = pointer.y - currentY;
        const distance = Math.hypot(deltaX, deltaY);
        const influence = pointer.active && distance < influenceRadius ? 1 - distance / influenceRadius : 0;

        if (interactive) {
          if (Math.abs(scrollMomentum) > 0.01) {
            velocityY[cell] -= scrollMomentum * 0.07;
            velocityX[cell] += Math.sin(pageY * 0.035) * scrollMomentum * 0.006;
          }

          if (influence > 0 && distance > 0) {
            const gravity = influence * 0.42;
            velocityX[cell] += deltaX / distance * gravity;
            velocityY[cell] += deltaY / distance * gravity;
          }

          velocityX[cell] += -offsetX[cell] * 0.055;
          velocityY[cell] += -offsetY[cell] * 0.055;
          velocityX[cell] *= 0.86;
          velocityY[cell] *= 0.86;
          offsetX[cell] += velocityX[cell];
          offsetY[cell] += velocityY[cell];

          const displacement = Math.hypot(offsetX[cell], offsetY[cell]);
          if (displacement > 18) {
            offsetX[cell] = offsetX[cell] / displacement * 18;
            offsetY[cell] = offsetY[cell] / displacement * 18;
          }

          particlesMoving = particlesMoving || displacement > 0.03 || Math.abs(velocityX[cell]) > 0.03 || Math.abs(velocityY[cell]) > 0.03;
        }

        // the wave: a bright crest that pushes the dot forward, then lets it swing back a little
        const waveProgress = interactive && wavesEnabled ? (now - arrival[cell]) / waveDuration : 1;
        const lift = waveProgress > 0 && waveProgress < 1 ? waveEnvelope(waveProgress) : 0;
        const ripple = lift > 0 ? Math.sin(Math.PI * 2 * waveProgress) * (1 - waveProgress) * 5 : 0;
        const drawX = currentX + directionX[cell] * ripple;
        const drawY = currentY + directionY[cell] * ripple;
        const color = lift > 0
          ? dotRgb.map((channel, index) => Math.round(channel + (crestRgb[index] - channel) * lift * 0.8)).join(', ')
          : dotColor;

        if (lift > 0.15) {
          context.beginPath();
          context.arc(drawX, drawY, 1.6 + lift * 3.4, 0, Math.PI * 2);
          context.fillStyle = `rgba(${color}, ${lift * (darkMode ? 0.09 : 0.07)})`;
          context.fill();
        }

        context.beginPath();
        context.arc(drawX, drawY, 1.05 + influence * 0.85 + lift * 0.95, 0, Math.PI * 2);
        context.fillStyle = `rgba(${color}, ${baseOpacity + influence * 0.34 + lift * 0.42})`;
        context.fill();

        const pulse = interactive && pulses.size > 0 ? pulses.get(cell) : undefined;
        if (!pulse) continue;
        const pulseProgress = (now - pulse.start) / pulse.duration;
        if (pulseProgress <= 0 || pulseProgress >= 1) continue;

        // twinkle: soft rise and fall, small white core fading through blue to the dot green
        const twinkle = Math.sin(Math.PI * pulseProgress) ** 2;
        const starRadius = 1.2 + twinkle * 2.8;
        const star = context.createRadialGradient(drawX, drawY, 0, drawX, drawY, starRadius);
        star.addColorStop(0, `rgba(255, 255, 255, ${twinkle * 0.95})`);
        star.addColorStop(0.3, `rgba(${starBlue}, ${twinkle * 0.8})`);
        star.addColorStop(0.65, `rgba(${dotColor}, ${twinkle * 0.35})`);
        star.addColorStop(1, `rgba(${dotColor}, 0)`);
        context.beginPath();
        context.arc(drawX, drawY, starRadius, 0, Math.PI * 2);
        context.fillStyle = star;
        context.fill();

        // faint four-point sparkle
        const spike = starRadius * 1.7;
        context.beginPath();
        context.moveTo(drawX - spike, drawY);
        context.lineTo(drawX + spike, drawY);
        context.moveTo(drawX, drawY - spike);
        context.lineTo(drawX, drawY + spike);
        context.lineWidth = 0.6;
        context.strokeStyle = `rgba(${starBlue}, ${twinkle * 0.4})`;
        context.stroke();
      }
    }

    return particlesMoving;
  };

  const animateDotGrid = () => {
    if (!isAnimating) return;
    const now = performance.now();
    startPulses(now);
    tickWaves(now);
    const particlesMoving = drawDotGrid(true);
    scrollMomentum *= 0.86;

    if (!finePointer.matches && Math.abs(scrollMomentum) < 0.02 && !particlesMoving) {
      isAnimating = false;
      drawDotGrid(false);
      return;
    }

    animationFrame = window.requestAnimationFrame(animateDotGrid);
  };

  const stopDotGrid = () => {
    isAnimating = false;
    window.cancelAnimationFrame(animationFrame);
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  };

  const updateDotGridState = () => {
    if (reducedMotion.matches || document.hidden) {
      stopDotGrid();
      drawDotGrid(false);
      return;
    }

    if (finePointer.matches || Math.abs(scrollMomentum) >= 0.02) {
      if (isAnimating) return;
      isAnimating = true;
      animateDotGrid();
      return;
    }

    stopDotGrid();
    drawDotGrid(false);
  };

  window.addEventListener('pointermove', (event) => {
    if (!finePointer.matches) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    if (pointer.dragging && wavesEnabled && (event.buttons & 1)) stirWaves(event.clientX, event.clientY);
  }, { passive: true });

  window.addEventListener('pointerdown', (event) => {
    if (!finePointer.matches || event.button !== 0 || !wavesEnabled || reducedMotion.matches) return;
    pointer.dragging = true;
    pointer.lastCell = -1;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    stirWaves(event.clientX, event.clientY);
  }, { passive: true });

  window.addEventListener('pointerup', () => {
    pointer.dragging = false;
  }, { passive: true });

  window.addEventListener('mouseout', (event) => {
    if (!event.relatedTarget) pointer.active = false;
  });

  window.addEventListener('resize', () => {
    resizeDotGrid();
    updateDotGridState();
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    const scrollDelta = currentScrollY - lastScrollY;
    lastScrollY = currentScrollY;
    scrollMomentum = Math.max(-5, Math.min(5, scrollMomentum + scrollDelta * 0.045));
    updateDotGridState();
  }, { passive: true });

  // the page can grow without a window resize (images loading, project cards opening)
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      fitGridToPage();
      updateDotGridState();
    }).observe(document.body);
  }

  reducedMotion.addEventListener('change', updateDotGridState);
  document.addEventListener('visibilitychange', updateDotGridState);
  new MutationObserver(updateDotGridState).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  resizeDotGrid();
  updateDotGridState();
})();
