/* SwapMystery interactive front-end demo. */
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
  const number = new Intl.NumberFormat('en-US');
  const STORAGE_KEY = 'swapmystery_waitlist';
  const WAITLIST_BASE = 2847;

  const pairs = (entries) => entries.map(([name, value]) => ({ name, value }));
  const range = (depositName, depositValue, items) => ({
    deposit: { name: depositName, value: depositValue },
    items: pairs(items)
  });

  // Every possible reward is in its selected band and worth at least the deposit.
  const catalog = {
    cs2: {
      label: 'CS2 Skin', short: 'CS2', icon: 'skin',
      ranges: {
        '5-10': range('AK-47 | Slate', 6.40, [
          ['USP-S | Cortex', 7.80], ['AK-47 | Elite Build', 8.90],
          ['M4A4 | Desert-Strike', 9.70], ['AWP | Atheris', 9.80],
          ['Desert Eagle | Mecha Industries', 9.40], ['MP9 | Starlight Protector', 6.80]
        ]),
        '10-25': range('AWP | Atheris', 14.20, [
          ['AK-47 | Redline', 18.40], ['M4A4 | Neo-Noir', 22.60],
          ['USP-S | Kill Confirmed', 24.80], ['AWP | Neo-Noir', 16.90],
          ['Desert Eagle | Printstream', 24.50], ['AK-47 | The Empress', 21.70]
        ]),
        '25-50': range('M4A1-S | Player Two', 31.50, [
          ['AK-47 | Neon Rider', 44.80], ['M4A1-S | Night Terror', 36.50],
          ['AWP | Chromatic Aberration', 39.90], ['AK-47 | Nightwish', 47.20],
          ['M4A4 | The Coalition', 49.50], ['USP-S | Printstream', 34.80]
        ])
      }
    },
    gift: {
      label: 'Gift Card', short: 'GIFT', icon: 'gift',
      ranges: {
        '5-10': range('Steam Gift Card', 5.00, [
          ['Amazon Gift Card', 7.50], ['Google Play Gift Card', 10.00],
          ['Steam Gift Card', 8.00], ['PlayStation Store Gift Card', 10.00],
          ['Xbox Gift Card', 7.50], ['Apple Gift Card', 9.00]
        ]),
        '10-25': range('Amazon Gift Card', 12.50, [
          ['Steam Gift Card', 20.00], ['PlayStation Store Gift Card', 25.00],
          ['Amazon Gift Card', 18.00], ['Xbox Gift Card', 22.50],
          ['Google Play Gift Card', 15.00], ['Apple Gift Card', 24.00]
        ]),
        '25-50': range('Steam Gift Card', 30.00, [
          ['PlayStation Store Gift Card', 40.00], ['Amazon Gift Card', 45.00],
          ['Xbox Gift Card', 35.00], ['Apple Gift Card', 50.00],
          ['Steam Gift Card', 42.50], ['Google Play Gift Card', 32.50]
        ])
      }
    },
    game: {
      label: 'Game Key', short: 'KEY', icon: 'key',
      ranges: {
        '5-10': range('Stardew Valley', 6.80, [
          ['Terraria', 9.99], ['Vampire Survivors', 7.40],
          ['Undertale', 8.20], ['Celeste', 9.80],
          ['Hotline Miami', 7.99], ['Papers, Please', 9.50]
        ]),
        '10-25': range('Balatro', 14.99, [
          ['Hades II', 24.99], ['Dave the Diver', 19.99],
          ['Hollow Knight: Silksong', 19.99], ['Core Keeper', 15.60],
          ['Cult of the Lamb', 22.99], ['Risk of Rain 2', 17.50]
        ]),
        '25-50': range('Cyberpunk 2077', 29.99, [
          ['Elden Ring', 49.99], ['Baldur\'s Gate 3', 44.99],
          ['Helldivers 2', 39.99], ['Metaphor: ReFantazio', 49.95],
          ['Black Myth: Wukong', 47.99], ['Final Fantasy VII Remake', 36.50]
        ])
      }
    },
    subscription: {
      label: 'Subscription Code', short: 'PASS', icon: 'subscription',
      ranges: {
        '5-10': range('Crunchyroll · 1 month', 7.99, [
          ['Xbox PC Game Pass · 1 month', 9.99], ['EA Play · 1 month', 8.50],
          ['Nintendo Switch Online · 3 months', 9.99], ['Discord Nitro Basic · 3 months', 8.99],
          ['Apple Music · 1 month', 9.99], ['Crunchyroll · 1 month', 9.99]
        ]),
        '10-25': range('Spotify Premium · 1 month', 11.99, [
          ['PlayStation Plus · 1 month', 15.99], ['Game Pass Ultimate · 1 month', 17.99],
          ['YouTube Premium · 1 month', 13.99], ['Netflix Gift Subscription · 1 month', 20.00],
          ['Disney+ Premium · 1 month', 13.99], ['Xbox Game Pass · 3 months', 24.99]
        ]),
        '25-50': range('PlayStation Plus · 3 months', 31.99, [
          ['Game Pass Ultimate · 3 months', 49.99], ['Spotify Premium · 3 months', 35.99],
          ['YouTube Premium · 3 months', 41.99], ['Nintendo Switch Online · 12 months', 39.99],
          ['PlayStation Plus Extra · 1 month', 34.99], ['EA Play · 12 months', 49.99]
        ])
      }
    }
  };

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const getSelected = (name) => $(`input[name="${name}"]:checked`).value;
  const currentRange = () => catalog[getSelected('category')].ranges[getSelected('value-range')];
  const rangeLabel = (value) => `€${value.replace('-', '–')}`;

  const demo = {
    setup: $('#demo-setup'),
    roll: $('#demo-roll'),
    result: $('#demo-result'),
    track: $('#roulette-track'),
    window: $('#roulette-window'),
    escrow: $('#escrow-banner'),
    progress: $('#roll-progress-bar'),
    announcer: $('#demo-announcer'),
    depositButton: $('#deposit-button'),
    rollAgainButton: $('#roll-again-button'),
    isRolling: false,
    escrowTimer: null,
    animation: null
  };

  function artContents(categoryKey, variant = 0) {
    const category = catalog[categoryKey];
    return `<span class="art-ring"></span><svg class="icon variant-icon-${variant % 4}"><use href="#icon-${category.icon}"></use></svg><span class="art-code">${category.short} / VERIFIED</span>`;
  }

  function setArt(element, categoryKey, variant = 0) {
    element.className = element.className.replace(/variant-\d/g, '').trim();
    element.classList.add(`variant-${variant % 4}`);
    element.innerHTML = artContents(categoryKey, variant);
  }

  function updateDepositPreview() {
    const categoryKey = getSelected('category');
    const rangeKey = getSelected('value-range');
    const category = catalog[categoryKey];
    const selection = category.ranges[rangeKey];
    setArt($('#deposit-art'), categoryKey, Object.keys(catalog).indexOf(categoryKey));
    $('#deposit-category').textContent = category.label.toUpperCase();
    $('#deposit-name').textContent = selection.deposit.name;
    $('#deposit-value').textContent = money.format(selection.deposit.value);
    $('#match-rule-text').textContent = `Matched within ${category.label} · ${rangeLabel(rangeKey)}`;
  }

  function setStep(activeStep) {
    $$('.demo-stepper li').forEach((step) => {
      const stepNumber = Number(step.dataset.step);
      step.classList.toggle('is-active', stepNumber === activeStep);
      step.classList.toggle('is-complete', stepNumber < activeStep);
      if (stepNumber === activeStep) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
  }

  function announce(message) {
    demo.announcer.textContent = '';
    window.setTimeout(() => { demo.announcer.textContent = message; }, 30);
  }

  function eligibleItems(categoryKey, rangeKey) {
    const selection = catalog[categoryKey].ranges[rangeKey];
    return selection.items.filter((item) =>
      item.value >= selection.deposit.value && item.value <= Number(rangeKey.split('-')[1])
    );
  }

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function rouletteCard(item, categoryKey, index) {
    const category = catalog[categoryKey];
    return `<div class="roulette-card"><div class="item-art roulette-art variant-${index % 4}">${artContents(categoryKey, index)}</div><div class="roulette-card-info"><div><strong>${item.name}</strong><span>${category.short} · VERIFIED</span></div><strong>${money.format(item.value)}</strong></div></div>`;
  }

  function prepareRoulette(winner, categoryKey, rangeKey) {
    const items = eligibleItems(categoryKey, rangeKey);
    const winningIndex = 19;
    const cards = Array.from({ length: 25 }, (_, index) =>
      rouletteCard(index === winningIndex ? winner : randomItem(items), categoryKey, index)
    );
    demo.track.innerHTML = cards.join('');
    demo.track.style.transform = 'translate3d(0, 0, 0)';
    return winningIndex;
  }

  function setEscrowSecured() {
    demo.escrow.classList.add('is-secured');
    $('#escrow-title').textContent = 'Escrow secured';
    $('#escrow-description').textContent = 'Both items locked · value guarantee active';
    $('#escrow-badge').innerHTML = '<span class="spinner"></span>SECURED';
    announce('Escrow secured. Rolling for a surprise item of equal or higher value.');
  }

  async function runRoulette(winner, categoryKey, rangeKey) {
    const winningIndex = prepareRoulette(winner, categoryKey, rangeKey);
    const firstCard = $('.roulette-card', demo.track);
    const viewportWidth = demo.window.clientWidth;
    const cardWidth = firstCard.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(demo.track).gap) || 0;
    const step = cardWidth + gap;
    const startIndex = 2;
    const startX = viewportWidth / 2 - (startIndex * step + cardWidth / 2);
    const endX = viewportWidth / 2 - (winningIndex * step + cardWidth / 2);
    const duration = reducedMotion.matches ? 350 : 4300;

    demo.track.style.transform = `translate3d(${startX}px, 0, 0)`;
    demo.window.classList.add('is-spinning');
    demo.progress.classList.remove('is-running');
    void demo.progress.offsetWidth;
    if (!reducedMotion.matches) demo.progress.classList.add('is-running');
    else demo.progress.style.width = '100%';
    $('#roll-status-text').textContent = 'Matching category, value, and a little bit of luck…';

    demo.animation = demo.track.animate(
      [{ transform: `translate3d(${startX}px, 0, 0)` }, { transform: `translate3d(${endX}px, 0, 0)` }],
      { duration, easing: 'cubic-bezier(.10,.68,.08,1)', fill: 'forwards' }
    );

    try { await demo.animation.finished; } catch (_) { return; }
    demo.track.style.transform = `translate3d(${endX}px, 0, 0)`;
    demo.animation.cancel();
    demo.animation = null;
    demo.window.classList.remove('is-spinning');
    revealResult(winner, categoryKey, rangeKey);
  }

  function makeBurst() {
    const burst = $('#result-burst');
    burst.innerHTML = '';
    if (reducedMotion.matches) return;
    for (let index = 0; index < 14; index += 1) {
      const particle = document.createElement('span');
      const angle = (Math.PI * 2 * index) / 14;
      const distance = 90 + Math.random() * 100;
      particle.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
      particle.style.setProperty('--y', `${Math.sin(angle) * distance}px`);
      particle.style.setProperty('--r', `${120 + Math.random() * 280}deg`);
      particle.style.animationDelay = `${Math.random() * 100}ms`;
      burst.appendChild(particle);
    }
  }

  function revealResult(winner, categoryKey, rangeKey) {
    const category = catalog[categoryKey];
    const deposit = category.ranges[rangeKey].deposit;
    const difference = winner.value - deposit.value;
    demo.roll.hidden = true;
    demo.result.hidden = false;
    demo.isRolling = false;
    demo.rollAgainButton.disabled = false;
    setStep(3);
    setArt($('#result-art'), categoryKey, Math.floor(Math.random() * 4));
    $('#result-title').textContent = winner.name;
    $('#result-meta').textContent = `${category.label} · ${rangeLabel(rangeKey)} value band`;
    $('#result-value').textContent = money.format(winner.value);
    $('#result-gain').textContent = difference > 0 ? `+${money.format(difference)} value` : 'Equal value match';
    $('#result-deposit-value').textContent = money.format(deposit.value);
    $('#result-received-value').textContent = money.format(winner.value);
    makeBurst();
    announce(`Swap complete. You received ${winner.name}, worth ${money.format(winner.value)}. Your deposit was worth ${money.format(deposit.value)}.`);
    $('#result-title').focus({ preventScroll: true });
  }

  function startRoll() {
    if (demo.isRolling) return;
    const categoryKey = getSelected('category');
    const rangeKey = getSelected('value-range');
    const winner = randomItem(eligibleItems(categoryKey, rangeKey));
    demo.isRolling = true;
    demo.depositButton.disabled = true;
    demo.rollAgainButton.disabled = true;
    window.clearTimeout(demo.escrowTimer);
    if (demo.animation) demo.animation.cancel();
    demo.progress.classList.remove('is-running');
    demo.progress.style.width = '';
    demo.setup.hidden = true;
    demo.result.hidden = true;
    demo.roll.hidden = false;
    demo.track.innerHTML = '';
    demo.escrow.classList.remove('is-secured');
    $('#escrow-title').textContent = 'Securing both items in escrow…';
    $('#escrow-description').textContent = 'Verifying category and value band';
    $('#escrow-badge').innerHTML = '<span class="spinner"></span>SECURING';
    $('#roll-band').textContent = `${catalog[categoryKey].label.toUpperCase()} · ${rangeLabel(rangeKey)}`;
    $('#roll-status-text').textContent = 'Finding a surprise worth the wait…';
    setStep(2);
    announce('Deposit received. Securing both items in escrow.');

    demo.escrowTimer = window.setTimeout(() => {
      setEscrowSecured();
      runRoulette(winner, categoryKey, rangeKey);
    }, reducedMotion.matches ? 180 : 800);
  }

  function resetDemo() {
    window.clearTimeout(demo.escrowTimer);
    if (demo.animation) demo.animation.cancel();
    demo.animation = null;
    demo.isRolling = false;
    demo.depositButton.disabled = false;
    demo.rollAgainButton.disabled = false;
    demo.roll.hidden = true;
    demo.result.hidden = true;
    demo.setup.hidden = false;
    demo.window.classList.remove('is-spinning');
    setStep(1);
    updateDepositPreview();
  }

  $$('input[name="category"], input[name="value-range"]').forEach((input) => {
    input.addEventListener('change', updateDepositPreview);
  });
  demo.depositButton.addEventListener('click', startRoll);
  demo.rollAgainButton.addEventListener('click', startRoll);
  $('#change-item-button').addEventListener('click', resetDemo);

  $$('.category-try').forEach((link) => {
    link.addEventListener('click', () => {
      resetDemo();
      const input = $(`input[name="category"][value="${link.dataset.category}"]`);
      input.checked = true;
      updateDepositPreview();
    });
  });

  // Scroll reveals stay optional: all content remains visible without JavaScript.
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' });
    reveals.forEach((element) => revealObserver.observe(element));
  } else {
    reveals.forEach((element) => element.classList.add('is-visible'));
  }

  // Waitlist: submit directly to Formspree, with local duplicate prevention.
  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xdezbvyv';
  const waitlistForm = $('#waitlist-form');
  const emailInput = $('#waitlist-email');
  const emailError = $('#email-error');
  const successPanel = $('#waitlist-success');
  const waitlistSubmitButton = $('#waitlist-submit-button');
  const defaultSubmitButtonContent = waitlistSubmitButton.innerHTML;
  const waitlistReferral = (new URLSearchParams(window.location.search).get('ref') || '').trim();
  const countElement = $('#waitlist-count');
  let storedSignup = null;
  let counterVisible = false;
  let waitlistSubmitting = false;

  function readSignup() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return value && typeof value.email === 'string' ? value : null;
    } catch (_) { return null; }
  }

  function saveSignup(email) {
    const signup = { email, joinedAt: new Date().toISOString() };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(signup)); } catch (_) { /* Demo still works in private mode. */ }
    return signup;
  }

  function animateCounter(target, from = null, duration = 900) {
    const start = from === null ? Number(countElement.textContent.replace(/\D/g, '')) || 0 : from;
    if (reducedMotion.matches || start === target) {
      countElement.textContent = number.format(target);
      return;
    }
    const startedAt = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      countElement.textContent = number.format(Math.round(start + (target - start) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function updateCount(animate = true) {
    const target = WAITLIST_BASE + (storedSignup ? 1 : 0);
    if (animate && counterVisible) animateCounter(target);
    else countElement.textContent = number.format(target);
  }

  function showSuccess(alreadyJoined = false) {
    waitlistForm.hidden = true;
    successPanel.hidden = false;
    $('#waitlist-success-title').textContent = alreadyJoined ? "You're already on the list." : "You're on the list.";
    $('#success-email').textContent = storedSignup.email;
  }

  storedSignup = readSignup();
  if (storedSignup) showSuccess(true);
  updateCount(false);

  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      if (entries[0].isIntersecting) {
        counterVisible = true;
        const target = WAITLIST_BASE + (storedSignup ? 1 : 0);
        animateCounter(target, Math.max(0, target - 327), 1300);
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    counterObserver.observe(countElement);
  } else {
    counterVisible = true;
  }

  function validateEmail() {
    const email = emailInput.value.trim();
    let message = '';
    if (!email) message = 'Enter your email to reserve a spot.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !emailInput.validity.valid) {
      message = 'Enter a valid email, like you@example.com.';
    }
    emailError.textContent = message;
    emailInput.setAttribute('aria-invalid', message ? 'true' : 'false');
    return message ? null : email;
  }

  emailInput.addEventListener('input', () => {
    if (emailError.textContent) {
      emailError.textContent = '';
      emailInput.setAttribute('aria-invalid', 'false');
    }
  });

  waitlistForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (waitlistSubmitting) return;
    if (storedSignup) {
      showSuccess(true);
      return;
    }
    const email = validateEmail();
    if (!email) {
      emailInput.focus();
      return;
    }

    waitlistSubmitting = true;
    waitlistSubmitButton.disabled = true;
    waitlistSubmitButton.setAttribute('aria-busy', 'true');
    waitlistSubmitButton.innerHTML = '<span class="spinner" aria-hidden="true"></span>Saving your spot…';
    emailInput.readOnly = true;
    emailError.textContent = '';

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'waitlist', referral: waitlistReferral })
      });
      if (!response.ok) throw new Error(`Formspree returned ${response.status}`);

      storedSignup = saveSignup(email);
      updateCount(true);
      showSuccess(false);
      successPanel.focus({ preventScroll: true });
    } catch (_) {
      emailError.textContent = 'We couldn’t save your spot. Please check your connection and try again.';
      emailInput.focus();
    } finally {
      waitlistSubmitting = false;
      waitlistSubmitButton.disabled = false;
      waitlistSubmitButton.removeAttribute('aria-busy');
      waitlistSubmitButton.innerHTML = defaultSubmitButtonContent;
      emailInput.readOnly = false;
    }
  });

  // 1v1 Battle Mode: a timed, fully simulated opponent and swap sequence.
  const battleOpponents = [
    { username: 'NeonViper', level: 38, initials: 'NV' },
    { username: 'GhostProtocol', level: 52, initials: 'GP' },
    { username: 'PixelReaper', level: 27, initials: 'PR' },
    { username: 'NovaKnight', level: 44, initials: 'NK' },
    { username: 'MoonlitByte', level: 31, initials: 'MB' },
    { username: 'RareDrop', level: 61, initials: 'RD' },
    { username: 'CtrlAltWin', level: 35, initials: 'CW' }
  ];

  const battle = {
    shell: $('#battle-shell'),
    arena: $('#battle-arena'),
    playerSlot: $('#player-battle-slot'),
    opponentSlot: $('#opponent-battle-slot'),
    opponentIdentity: $('#opponent-identity'),
    lobby: $('#battle-lobby'),
    result: $('#battle-result'),
    pickGrid: $('#battle-pick-grid'),
    category: $('#battle-category'),
    range: $('#battle-range'),
    findButton: $('#find-opponent-button'),
    liveText: $('#battle-live-text'),
    thinking: $('#battle-thinking'),
    vsBadge: $('#vs-badge'),
    phase: $('#arena-phase'),
    caption: $('#versus-caption'),
    timers: [],
    opponent: null,
    opponentItem: null,
    selectedItem: null,
    pickOptions: [],
    active: false
  };

  function battleWait(milliseconds) {
    const duration = reducedMotion.matches ? Math.min(milliseconds, 220) : milliseconds;
    return new Promise((resolve) => {
      const timer = window.setTimeout(resolve, duration);
      battle.timers.push(timer);
    });
  }

  function clearBattleTimers() {
    battle.timers.forEach((timer) => window.clearTimeout(timer));
    battle.timers = [];
  }

  function setBattleLive(message, thinking = false) {
    battle.liveText.textContent = message;
    battle.thinking.hidden = !thinking;
  }

  function setVersus(label, phase, caption, modifier = '') {
    battle.vsBadge.className = `vs-badge${modifier ? ` ${modifier}` : ''}`;
    battle.vsBadge.innerHTML = `<span>${label}</span>`;
    battle.phase.textContent = phase;
    battle.caption.textContent = caption;
  }

  function battleItemCard(item, categoryKey, owner, preview = false, variant = 0) {
    return `<div class="battle-item-card${preview ? ' is-pick-preview' : ' is-revealing'}"><span class="slot-owner">${owner}</span><div class="item-art battle-item-art variant-${variant % 4}">${artContents(categoryKey, variant)}</div><div class="battle-item-info"><span>${catalog[categoryKey].short} · ARENA VERIFIED</span><h4>${item.name}</h4><strong>${money.format(item.value)}</strong></div></div>`;
  }

  function battleMysteryCard(owner, subtitle) {
    return `<div class="battle-box-card"><div class="battle-box-visual"><svg class="icon"><use href="#icon-lock"></use></svg></div><strong>${owner}</strong><span>${subtitle}</span></div>`;
  }

  function battleEmptyCard(searching = false) {
    return `<div class="battle-empty-card"><div class="empty-radar"><svg class="icon"><use href="#icon-${searching ? 'spark' : 'box'}"></use></svg></div><strong>${searching ? 'Scanning the arena…' : 'Opponent slot open'}</strong><span>${searching ? 'MATCHMAKING IN PROGRESS' : 'FIND A PLAYER TO BEGIN'}</span></div>`;
  }

  function renderWaitingOpponent(searching = false) {
    battle.opponentIdentity.innerHTML = `<div class="battle-avatar opponent-avatar is-empty${searching ? ' is-searching' : ''}"><span>?</span><i></i></div><div class="battle-identity-copy"><strong>${searching ? 'Searching…' : 'Waiting…'}</strong><span>${searching ? 'SCANNING ONLINE PLAYERS' : 'NO OPPONENT YET'}</span></div>`;
    battle.opponentSlot.innerHTML = battleEmptyCard(searching);
  }

  function renderOpponentIdentity(activity = 'ONLINE · READY') {
    const opponent = battle.opponent;
    const variant = battleOpponents.indexOf(opponent) % 4;
    battle.opponentIdentity.innerHTML = `<div class="battle-avatar opponent-avatar avatar-${variant}"><span>${opponent.initials}</span><i></i></div><div class="battle-identity-copy"><strong>${opponent.username}</strong><span>LEVEL ${opponent.level} · ${activity}</span></div>`;
  }

  function randomOpponent() {
    return randomItem(battleOpponents);
  }

  function shuffled(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[target]] = [copy[target], copy[index]];
    }
    return copy;
  }

  function renderBattlePickPreview() {
    battle.playerSlot.innerHTML = battleItemCard(battle.selectedItem, battle.category.value, 'YOUR SECRET PICK', true, 0);
  }

  function generateBattlePicks() {
    const items = eligibleItems(battle.category.value, battle.range.value);
    battle.pickOptions = shuffled(items).slice(0, 3);
    battle.selectedItem = battle.pickOptions[0];
    battle.pickGrid.innerHTML = battle.pickOptions.map((item, index) => `
      <button class="battle-pick" type="button" data-pick-index="${index}" aria-pressed="${index === 0}">
        <div class="item-art battle-pick-art variant-${index}">${artContents(battle.category.value, index)}</div>
        <span class="battle-pick-copy"><span>SECRET OPTION 0${index + 1}</span><strong>${item.name}</strong><small>${money.format(item.value)}</small></span>
      </button>`).join('');
    renderBattlePickPreview();
  }

  function prepareBattle({ keepOpponent = false } = {}) {
    clearBattleTimers();
    battle.active = false;
    if (!keepOpponent) battle.opponent = null;
    battle.opponentItem = null;
    battle.result.hidden = true;
    battle.lobby.hidden = false;
    battle.arena.classList.remove('is-searching');
    battle.findButton.disabled = false;
    battle.findButton.querySelector('span').textContent = keepOpponent && battle.opponent ? 'Start rematch' : 'Find opponent';
    battle.category.disabled = false;
    battle.range.disabled = false;
    setVersus('VS', keepOpponent && battle.opponent ? 'REMATCH' : 'LOBBY', keepOpponent && battle.opponent ? 'SAME RIVAL · NEW PICK' : 'READY TO BATTLE');
    setBattleLive(keepOpponent && battle.opponent ? `${battle.opponent.username} wants a rematch. Pick your next item.` : 'Choose your secret item, then find an opponent.');
    if (battle.opponent) {
      renderOpponentIdentity('REMATCH READY');
      battle.opponentSlot.innerHTML = battleMysteryCard('Opponent\'s next pick', 'HIDDEN UNTIL REVEAL');
    } else {
      renderWaitingOpponent(false);
    }
    generateBattlePicks();
    $('#battle-online-count').textContent = number.format(900 + Math.floor(Math.random() * 700));
  }

  function chooseOpponentItem() {
    const eligible = eligibleItems(battle.category.value, battle.range.value)
      .filter((item) => item.value >= battle.selectedItem.value);
    const differentItems = eligible.filter((item) => item.name !== battle.selectedItem.name);
    return randomItem(differentItems.length ? differentItems : eligible);
  }

  async function animateBattleSwap() {
    const playerCard = $('.battle-item-card', battle.playerSlot);
    const opponentCard = $('.battle-item-card', battle.opponentSlot);
    const playerRect = playerCard.getBoundingClientRect();
    const opponentRect = opponentCard.getBoundingClientRect();
    const dx = opponentRect.left - playerRect.left;
    const dy = opponentRect.top - playerRect.top;
    const duration = reducedMotion.matches ? 100 : 1250;
    const options = { duration, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'forwards' };
    const playerAnimation = playerCard.animate([
      { transform: 'translate(0,0) rotate(0) scale(1)', offset: 0 },
      { transform: `translate(${dx / 2}px,${dy / 2 - 58}px) rotate(7deg) scale(1.08)`, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) rotate(0) scale(1)`, offset: 1 }
    ], options);
    const opponentAnimation = opponentCard.animate([
      { transform: 'translate(0,0) rotate(0) scale(1)', offset: 0 },
      { transform: `translate(${-dx / 2}px,${-dy / 2 + 58}px) rotate(-7deg) scale(1.08)`, offset: .5 },
      { transform: `translate(${-dx}px,${-dy}px) rotate(0) scale(1)`, offset: 1 }
    ], options);
    try { await Promise.all([playerAnimation.finished, opponentAnimation.finished]); } catch (_) { return; }

    // Commit the visual crossing by moving each card into its new owner's slot.
    battle.playerSlot.appendChild(opponentCard);
    battle.opponentSlot.appendChild(playerCard);
    playerAnimation.cancel();
    opponentAnimation.cancel();
    $('.slot-owner', opponentCard).textContent = 'YOU RECEIVED';
    $('.slot-owner', playerCard).textContent = 'OPPONENT RECEIVED';
  }

  function showBattleResult() {
    const difference = battle.opponentItem.value - battle.selectedItem.value;
    battle.active = false;
    battle.result.hidden = false;
    setArt($('#battle-gave-art'), battle.category.value, 0);
    setArt($('#battle-received-art'), battle.category.value, 1);
    $('#battle-gave-name').textContent = battle.selectedItem.name;
    $('#battle-gave-value').textContent = money.format(battle.selectedItem.value);
    $('#battle-received-name').textContent = battle.opponentItem.name;
    $('#battle-received-value').textContent = money.format(battle.opponentItem.value);
    $('#battle-result-gain').textContent = difference > .004 ? `+${money.format(difference)}` : 'EVEN SWAP';
    $('#battle-value-note').textContent = difference > .004 ? 'Your value guarantee held.' : 'Equal value. Totally new surprise.';
    $('#battle-result-subtitle').textContent = `${catalog[battle.category.value].label} · ${rangeLabel(battle.range.value)} · Both items swapped securely.`;
    setBattleLive(`Battle complete. You received ${battle.opponentItem.name} from ${battle.opponent.username}.`);
    setVersus('DONE', 'COMPLETE', 'WELL PLAYED', 'is-final');
    $('#battle-result-title').focus({ preventScroll: true });
    battle.result.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
  }

  async function startBattle() {
    if (battle.active || !battle.selectedItem) return;
    clearBattleTimers();
    battle.active = true;
    battle.lobby.hidden = true;
    battle.result.hidden = true;
    battle.category.disabled = true;
    battle.range.disabled = true;
    battle.opponentItem = chooseOpponentItem();
    battle.playerSlot.innerHTML = battleMysteryCard('Your item is locked', 'SECRET UNTIL REVEAL');

    if (!battle.opponent) {
      battle.arena.classList.add('is-searching');
      renderWaitingOpponent(true);
      setVersus('VS', 'MATCHMAKING', 'SCANNING THE ARENA');
      setBattleLive('Finding a worthy opponent in your value band…');
      await battleWait(1700);
      battle.opponent = randomOpponent();
    } else {
      await battleWait(350);
    }

    battle.arena.classList.remove('is-searching');
    renderOpponentIdentity('CHOOSING ITEM');
    battle.opponentSlot.innerHTML = battleMysteryCard('Opponent\'s pick', 'CHOOSING IN SECRET');
    setVersus('VS', 'MATCHED', `${battle.opponent.username.toUpperCase()} · LEVEL ${battle.opponent.level}`);
    setBattleLive(`${battle.opponent.username} joined. Opponent is choosing…`, true);
    await battleWait(1500);

    renderOpponentIdentity('ITEM LOCKED');
    battle.opponentSlot.innerHTML = battleMysteryCard('Opponent\'s pick', 'LOCKED · READY TO OPEN');
    setBattleLive('Both items locked. Get ready for the reveal.');
    setVersus('3', 'REVEAL IN', 'BOTH BOXES OPEN TOGETHER', 'is-countdown');
    for (const count of [3, 2, 1]) {
      battle.vsBadge.innerHTML = `<span>${count}</span>`;
      await battleWait(850);
    }

    battle.playerSlot.innerHTML = battleItemCard(battle.selectedItem, battle.category.value, 'YOUR ITEM', false, 0);
    battle.opponentSlot.innerHTML = battleItemCard(battle.opponentItem, battle.category.value, 'OPPONENT\'S ITEM', false, 1);
    setVersus('OPEN', 'REVEAL', 'THE MYSTERY IS OUT', 'is-final');
    setBattleLive(`${battle.opponent.username} brought ${battle.opponentItem.name}. Items swapping…`);
    await battleWait(900);
    setVersus('SWAP', 'EXCHANGE', 'CROSSING ITEMS', 'is-final');
    await animateBattleSwap();
    await battleWait(350);
    showBattleResult();
  }

  battle.pickGrid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-pick-index]');
    if (!button || battle.active) return;
    battle.selectedItem = battle.pickOptions[Number(button.dataset.pickIndex)];
    $$('[data-pick-index]', battle.pickGrid).forEach((pick) => pick.setAttribute('aria-pressed', String(pick === button)));
    renderBattlePickPreview();
    setBattleLive(`${battle.selectedItem.name} selected. Your pick stays hidden in battle.`);
  });
  battle.findButton.addEventListener('click', startBattle);
  battle.category.addEventListener('change', () => prepareBattle());
  battle.range.addEventListener('change', () => prepareBattle());
  $('#rematch-button').addEventListener('click', () => prepareBattle({ keepOpponent: true }));
  $('#new-opponent-button').addEventListener('click', () => prepareBattle());
  prepareBattle();

  // Referral HQ: local-only rewards driven by qualified first swaps.
  const referralMilestones = [
    { count: 3, name: 'Early Supporter', description: 'A founding badge on your profile.', icon: 'badge' },
    { count: 5, name: 'Priority matchmaking', description: 'Skip ahead in 1v1 Battle queues.', icon: 'spark' },
    { count: 10, name: 'Zero-fee victory lap', description: 'No platform fee on your next 5 swaps.', icon: 'scale' }
  ];
  const referralFriends = [
    { name: 'MayaK', initials: 'MK', status: 'earned', time: '2D AGO' },
    { name: 'LootGoblin', initials: 'LG', status: 'swapped', time: '1D AGO' },
    { name: 'PixelPal', initials: 'PP', status: 'joined', time: 'JUST JOINED' }
  ];
  const referralStatus = {
    joined: { label: 'Signed up', icon: 'mail', className: '' },
    swapped: { label: 'Completed first swap', icon: 'transfer', className: 'is-qualified' },
    earned: { label: 'Reward earned · +1 reroll each', icon: 'reroll', className: 'is-earned' }
  };
  const referralProgressBar = $('#referral-progress-bar');
  const referralProgressTrack = $('#referral-progress-track');
  const simulateInviteButton = $('#simulate-invite-button');
  const referralAnnouncer = $('#referral-announcer');
  let referralProgressStarted = false;
  let previousReferralTokens = null;
  let referralBusy = false;
  let simulatedFriendIndex = 0;
  let appliedReferralCode = '';

  function qualifiedReferralCount() {
    return referralFriends.filter((friend) => friend.status !== 'joined').length;
  }

  function referralProgressWidth() {
    const qualified = qualifiedReferralCount();
    const next = referralMilestones.find((milestone) => qualified < milestone.count);
    if (!next) return 100;
    const nextIndex = referralMilestones.indexOf(next);
    const start = nextIndex === 0 ? 0 : referralMilestones[nextIndex - 1].count;
    return Math.max(0, Math.min(100, ((qualified - start) / (next.count - start)) * 100));
  }

  function renderReferralDashboard() {
    const qualified = qualifiedReferralCount();
    const earned = referralFriends.filter((friend) => friend.status === 'earned').length;
    const next = referralMilestones.find((milestone) => qualified < milestone.count);
    $('#qualified-friend-count').textContent = qualified;
    const tokenCount = $('#referral-token-count');
    tokenCount.textContent = earned;
    if (previousReferralTokens !== null && previousReferralTokens !== earned) {
      tokenCount.classList.remove('is-bumping');
      void tokenCount.offsetWidth;
      tokenCount.classList.add('is-bumping');
    }
    previousReferralTokens = earned;

    if (next) {
      const nextIndex = referralMilestones.indexOf(next);
      const start = nextIndex === 0 ? 0 : referralMilestones[nextIndex - 1].count;
      const remaining = next.count - qualified;
      $('#next-milestone-label').textContent = `NEXT: ${next.name.toUpperCase()}`;
      $('#milestone-progress-count').textContent = `${qualified} / ${next.count}`;
      $('#milestone-progress-note').textContent = `${remaining} more qualified friend${remaining === 1 ? '' : 's'} to unlock ${next.count === 3 ? 'your badge' : next.count === 5 ? 'priority matchmaking' : 'five zero-fee swaps'}.`;
      referralProgressTrack.setAttribute('aria-valuemin', '0');
      referralProgressTrack.setAttribute('aria-valuemax', String(next.count - start));
      referralProgressTrack.setAttribute('aria-valuenow', String(qualified - start));
      referralProgressTrack.setAttribute('aria-valuetext', `${qualified} of ${next.count} friends for ${next.name}`);
    } else {
      $('#next-milestone-label').textContent = 'ALL MILESTONES UNLOCKED';
      $('#milestone-progress-count').textContent = '10 / 10';
      $('#milestone-progress-note').textContent = 'Every free platform perk is now unlocked. Well played.';
      referralProgressTrack.setAttribute('aria-valuemin', '0');
      referralProgressTrack.setAttribute('aria-valuemax', '10');
      referralProgressTrack.setAttribute('aria-valuenow', '10');
      referralProgressTrack.setAttribute('aria-valuetext', 'All referral milestones unlocked');
    }
    referralProgressBar.dataset.width = `${referralProgressWidth()}%`;
    if (referralProgressStarted) referralProgressBar.style.width = referralProgressBar.dataset.width;

    $('#milestone-list').innerHTML = referralMilestones.map((milestone) => {
      const unlocked = qualified >= milestone.count;
      const isNext = next && next.count === milestone.count;
      const state = unlocked ? 'UNLOCKED' : isNext ? 'NEXT REWARD' : 'LOCKED';
      const stateIcon = unlocked ? 'check' : isNext ? 'arrow' : 'lock';
      return `<article class="milestone-card${unlocked ? ' is-unlocked' : isNext ? ' is-next' : ''}"><span class="milestone-icon"><svg class="icon"><use href="#icon-${milestone.icon}"></use></svg></span><div class="milestone-copy"><span>${milestone.count} QUALIFIED FRIENDS</span><h4>${milestone.name}</h4><p>${milestone.description}</p></div><span class="milestone-state"><svg class="icon"><use href="#icon-${stateIcon}"></use></svg>${state}</span></article>`;
    }).join('');

    $('#referral-friend-list').innerHTML = referralFriends.map((friend) => {
      const status = referralStatus[friend.status];
      return `<li class="referral-friend"><span class="friend-avatar" aria-hidden="true">${friend.initials}</span><div class="friend-copy"><div class="friend-name-row"><strong>${friend.name}</strong><span>${friend.time}</span></div><span class="friend-status ${status.className}"><svg class="icon"><use href="#icon-${status.icon}"></use></svg>${status.label}</span></div></li>`;
    }).join('');

    const allUnlocked = qualified >= referralMilestones[referralMilestones.length - 1].count;
    simulateInviteButton.disabled = referralBusy || allUnlocked;
    simulateInviteButton.querySelector('span').textContent = allUnlocked ? 'All milestones unlocked' : referralBusy ? 'Invite in progress…' : 'Simulate an invite';
  }

  if ('IntersectionObserver' in window) {
    const referralProgressObserver = new IntersectionObserver((entries, observer) => {
      if (!entries[0].isIntersecting) return;
      referralProgressStarted = true;
      requestAnimationFrame(() => { referralProgressBar.style.width = referralProgressBar.dataset.width; });
      observer.disconnect();
    }, { threshold: 0.5 });
    referralProgressObserver.observe(referralProgressTrack);
  } else {
    referralProgressStarted = true;
  }
  renderReferralDashboard();
  if (referralProgressStarted) referralProgressBar.style.width = referralProgressBar.dataset.width;

  async function copyInviteLink() {
    const input = $('#invite-link');
    const button = $('#copy-invite-button');
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(input.value);
        copied = true;
      } else {
        input.focus();
        input.select();
        copied = document.execCommand('copy');
      }
    } catch (_) { copied = false; }
    if (!copied) {
      input.focus();
      input.select();
    }
    button.classList.toggle('is-copied', copied);
    button.innerHTML = `<svg class="icon"><use href="#icon-${copied ? 'check' : 'copy'}"></use></svg><span>${copied ? 'Copied!' : 'Link selected'}</span>`;
    referralAnnouncer.textContent = copied ? 'Personal invite link copied to clipboard.' : 'Invite link selected. Press Control or Command and C to copy.';
    window.setTimeout(() => {
      button.classList.remove('is-copied');
      button.innerHTML = '<svg class="icon"><use href="#icon-copy"></use></svg><span>Copy link</span>';
    }, 2200);
  }
  $('#copy-invite-button').addEventListener('click', copyInviteLink);

  $('#friend-code').addEventListener('input', () => {
    $('#referral-code-error').textContent = '';
    $('#friend-code').setAttribute('aria-invalid', 'false');
  });

  $('#referral-code-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('#friend-code');
    const code = input.value.trim().toUpperCase();
    const error = $('#referral-code-error');
    if (!code) {
      error.textContent = 'Enter a friend\'s invite code to see your reward.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    if (code === 'TAHA2026') {
      error.textContent = 'That\'s your own code. Self-invites do not count.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    appliedReferralCode = code;
    error.textContent = '';
    input.setAttribute('aria-invalid', 'false');
    input.value = code;
    input.disabled = true;
    $('#apply-code-button').disabled = true;
    $('#apply-code-button').textContent = 'Applied';
    const reward = $('#referral-code-reward');
    reward.hidden = false;
    reward.classList.remove('is-unlocked');
    $('#code-reward-state').textContent = 'INVITE ACCEPTED · REWARD RESERVED';
    $('#code-reward-title').textContent = 'Your free reroll is waiting.';
    $('#code-reward-description').textContent = `Code ${code} accepted. Complete your first real swap to unlock 1 Reroll Token for you and 1 for your friend.`;
    const simulateSwap = $('#simulate-referred-swap-button');
    simulateSwap.hidden = false;
    simulateSwap.disabled = false;
    simulateSwap.textContent = 'Simulate first swap';
    referralAnnouncer.textContent = 'Invite code accepted. Your reroll reward is reserved until your first swap.';
  });

  $('#simulate-referred-swap-button').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = 'Confirming first swap…';
    await new Promise((resolve) => window.setTimeout(resolve, reducedMotion.matches ? 100 : 750));
    const reward = $('#referral-code-reward');
    reward.classList.add('is-unlocked');
    $('#code-reward-state').textContent = 'FIRST SWAP VERIFIED · REWARDS UNLOCKED';
    $('#code-reward-title').textContent = '+1 reroll for you. +1 for your friend.';
    $('#code-reward-description').textContent = `You and the friend behind ${appliedReferralCode} can now reject one revealed item and roll again. Demo reward unlocked.`;
    button.hidden = true;
    referralAnnouncer.textContent = 'First swap verified. Both Reroll Tokens are unlocked.';
  });

  simulateInviteButton.addEventListener('click', () => {
    if (referralBusy || qualifiedReferralCount() >= 10) return;
    const demoNames = [
      ['NovaFriend', 'NF'], ['SkinCollector', 'SC'], ['LuckyByte', 'LB'],
      ['SwapCadet', 'SC'], ['MysteryMax', 'MM'], ['RerollRaven', 'RR'],
      ['KeyMaster', 'KM'], ['GiftGhost', 'GG'], ['ArenaAlly', 'AA']
    ];
    const [name, initials] = demoNames[simulatedFriendIndex % demoNames.length];
    simulatedFriendIndex += 1;
    const friend = { name, initials, status: 'joined', time: 'NOW' };
    referralFriends.unshift(friend);
    referralBusy = true;
    renderReferralDashboard();
    referralAnnouncer.textContent = `${name} signed up with your invite. Waiting for their first swap.`;
    const swapDelay = reducedMotion.matches ? 150 : 1100;
    const rewardDelay = reducedMotion.matches ? 300 : 2200;
    window.setTimeout(() => {
      friend.status = 'swapped';
      renderReferralDashboard();
      referralAnnouncer.textContent = `${name} completed their first swap. Both rewards are being issued.`;
    }, swapDelay);
    window.setTimeout(() => {
      friend.status = 'earned';
      referralBusy = false;
      renderReferralDashboard();
      referralAnnouncer.textContent = `Reward earned. You and ${name} each received one Reroll Token.`;
    }, rewardDelay);
  });

  // Small global polish.
  const header = $('#site-header');
  const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 18);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  $('#current-year').textContent = new Date().getFullYear();
  updateDepositPreview();
})();
