(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* Menú móvil */
  const toggle = $('.nav__toggle');
  const menu = $('#menu-movil');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* Secuencias de cuadros: giro de la máquina y del vaso */
  const small = matchMedia('(max-width:700px)').matches;
  const sequence = (count, url) => {
    const frames = [];
    return {
      count,
      load(done) {
        if (frames.length) return;
        for (let i = 0; i < count; i++) {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => { im.ok = true; if (done && frames.every(f => f.ok)) done(); };
          im.src = url(i);
          frames.push(im);
        }
      },
      ready: () => frames.length > 0 && frames.every(f => f.ok),
      draw(canvas, i) {
        const im = frames[Math.max(0, Math.min(count - 1, Math.round(i)))];
        if (!im || !im.ok || canvas.current === im) return;
        if (canvas.width !== im.naturalWidth) { canvas.width = im.naturalWidth; canvas.height = im.naturalHeight; }
        const c = canvas.getContext('2d');
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.drawImage(im, 0, 0);
        canvas.current = im;
      }
    };
  };
  const pad = n => String(n).padStart(2, '0');
  // En celular se usa uno de cada dos cuadros del vaso
  const cupStep = small ? 2 : 1;
  const cupSeq = sequence(40 / cupStep, i => `assets/img/vaso/giro/s${pad(i * cupStep)}.webp`);
  // turn: 0 = de frente, 1 = una vuelta completa
  const turnCup = (vaso, turn) => {
    const t = ((turn % 1) + 1) % 1;
    const i = Math.round(t * cupSeq.count) % cupSeq.count;
    const on = i !== 0 && cupSeq.ready();
    if (on) cupSeq.draw(vaso.querySelector('.vaso__spin'), i);
    vaso.classList.toggle('is-spinning', on);
  };

  /* Menú de batidos: 10 opciones */
  const flavors = $('#sabores');
  const tabs = $$('[role="tab"]', flavors);
  const goals = $$('.flavors__goals button', flavors);
  const word = $('.flavors__word', flavors);
  const vaso = $('#vaso');
  const splashes = $$('.flavors__splash img', flavors);
  const drinks = $$('.vaso__drink', vaso);
  const powder = $('.flavors__powder', flavors);
  const panelOf = tab => document.getElementById(tab.getAttribute('aria-controls'));
  const motion = window.gsap && !reduce;
  let current = tabs[0];

  // La palabra de atrás ocupa el ancho del escenario sin meterse en las columnas de texto
  const fitWord = () => {
    const box = word.parentElement;
    word.style.fontSize = '100px';
    const w = word.firstElementChild.getBoundingClientRect().width;
    const size = Math.min(box.clientWidth / w * 100, box.clientHeight * .5);
    word.style.fontSize = `${size}px`;
  };
  const setWord = tab => {
    const [name, plus] = $('b', tab).textContent.split(' + ');
    word.firstElementChild.textContent = plus ? `${name} +C` : name;
    fitWord();
  };
  setWord(current);
  window.addEventListener('resize', fitWord);
  if (document.fonts) document.fonts.ready.then(fitWord);

  // Los números de nutrición suben desde cero; el valor real siempre queda en el HTML
  const countUp = panel => $$('[data-n]', panel).forEach(el => {
    const end = parseFloat(el.dataset.n.replace(',', '.'));
    const dec = (el.dataset.n.split(',')[1] || '').length;
    const o = { v: 0 };
    gsap.killTweensOf(el);
    gsap.to(o, {
      v: end, duration: .9, ease: 'power2.out',
      onUpdate: () => { el.textContent = o.v.toFixed(dec).replace('.', ','); },
      onComplete: () => { el.textContent = el.dataset.n; }
    });
  });

  // Creatina en polvo cayendo dentro del vaso (solo en combos)
  let powderRun = 0;
  const pour = () => {
    const run = ++powderRun;
    const r = powder.getBoundingClientRect();
    const k = Math.min(devicePixelRatio || 1, 2);
    const W = powder.width = r.width * k;
    const H = powder.height = r.height * k;
    const c = powder.getContext('2d');
    const floor = H * .2;
    const grains = Array.from({ length: 260 }, () => ({
      t: Math.random() * .75, x: W * (.5 + (Math.random() + Math.random() - 1) * .07),
      vx: (Math.random() - .5) * W * .05, s: (Math.random() * 1.6 + .7) * k
    }));
    const t0 = performance.now();
    const step = now => {
      if (run !== powderRun) return;
      const t = (now - t0) / 1000;
      c.clearRect(0, 0, W, H);
      if (t > 1.5) return;
      c.fillStyle = '#fff';
      grains.forEach(g => {
        const q = t - g.t;
        if (q < 0) return;
        const y = -H * .02 + H * .25 * q + H * .9 * q * q;
        if (y > floor) return;
        c.globalAlpha = .92;
        c.beginPath();
        c.arc(g.x + g.vx * q * 2, y, g.s, 0, 7);
        c.fill();
      });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const showSplash = (base, animate) => {
    splashes.forEach(im => {
      const on = im.dataset.b === base;
      const was = im.classList.contains('is-on');
      im.classList.toggle('is-on', on);
      if (!motion) return;
      if (on && animate) {
        gsap.killTweensOf(im);
        gsap.fromTo(im, { scale: .35, rotation: -38, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.05, ease: 'back.out(1.25)', delay: .16 });
      } else if (!on && was) {
        gsap.killTweensOf(im);
        gsap.to(im, { scale: 1.12, rotation: 14, opacity: 0, duration: .32, ease: 'power2.in' });
      }
    });
  };
  const spin = { t: 0 };
  const spinCup = () => {
    gsap.killTweensOf([spin, vaso]);
    spin.t = 0;
    gsap.to(spin, { t: 1, duration: 1.05, ease: 'power2.inOut', onUpdate: () => turnCup(vaso, spin.t), onComplete: () => turnCup(vaso, 0) });
    gsap.timeline()
      .to(vaso, { yPercent: -7, rotation: -5, duration: .4, ease: 'power2.out' })
      .to(vaso, { yPercent: 4, rotation: 0, duration: .75, ease: 'back.out(1.6)' });
  };

  // En celular las filas se deslizan: deja a la vista el botón elegido
  const center = el => {
    const row = el.parentElement;
    if (row.scrollWidth <= row.clientWidth) return;
    const r = el.getBoundingClientRect();
    const w = row.getBoundingClientRect();
    row.scrollBy({ left: r.left + r.width / 2 - w.left - w.width / 2, behavior: reduce ? 'auto' : 'smooth' });
  };

  const pick = (tab, focus) => {
    if (focus) tab.focus();
    if (tab === current) return;
    const base = tab.dataset.base;
    const changed = base !== current.dataset.base;
    current = tab;
    flavors.dataset.flavor = base;
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panelOf(t).hidden = !on;
    });
    center(tab);
    drinks.forEach(d => d.classList.toggle('is-on', d.dataset.b === base));
    setWord(tab);
    showSplash(base, changed || motion);
    powderRun++;
    powder.getContext('2d').clearRect(0, 0, powder.width, powder.height);
    if (!motion) return;
    gsap.fromTo(word, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, ease: 'power3.out' });
    spinCup();
    countUp(panelOf(tab));
    if (tab.dataset.f.includes('-creatina')) gsap.delayedCall(.75, () => { if (current === tab) pour(); });
  };
  const visible = () => tabs.filter(t => !t.hidden);
  const move = (d, focus) => {
    const v = visible();
    pick(v[(v.indexOf(current) + d + v.length) % v.length], focus);
  };
  tabs.forEach(t => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const d = /^Arrow(Right|Down)$/.test(e.key) ? 1 : /^Arrow(Left|Up)$/.test(e.key) ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      move(d, true);
    });
  });
  goals.forEach(g => g.addEventListener('click', () => {
    goals.forEach(o => o.setAttribute('aria-pressed', String(o === g)));
    const goal = g.dataset.goal;
    tabs.forEach(t => { t.hidden = goal !== 'todos' && !t.dataset.goal.split(' ').includes(goal); });
    center(g);
    if (current.hidden) pick(visible()[0]); else center(current);
  }));

  // Deslizar el vaso con el dedo cambia de batido
  const stage = $('.flavors__stage', flavors);
  let x0 = null;
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
  stage.addEventListener('pointerup', e => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 40) move(e.clientX < x0 ? 1 : -1);
    x0 = null;
  });
  stage.addEventListener('pointercancel', () => { x0 = null; });

  // Precarga vasos y salpicaduras cuando la sección se acerca
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      [...splashes, ...drinks].forEach(g => { g.loading = 'eager'; });
      if (motion) cupSeq.load();
      io.disconnect();
    }, { rootMargin: '900px' });
    io.observe(flavors);
  }

  /* Modelos de negocio */
  const modelos = $$('.modelo');
  modelos.forEach(m => $('.modelo__btn', m).addEventListener('click', () => {
    const open = !m.classList.contains('is-open');
    modelos.forEach(o => {
      const on = o === m && open;
      o.classList.toggle('is-open', on);
      $('.modelo__btn', o).setAttribute('aria-expanded', String(on));
    });
    if (window.ScrollTrigger && !reduce) setTimeout(() => ScrollTrigger.refresh(), 650);
  }));
  $$('[data-modelo]').forEach(a => a.addEventListener('click', () => {
    $('#modelo').value = a.dataset.modelo;
    const r = $('#razon');
    if (!r.value.trim() || r.dataset.auto === r.value) {
      r.value = `Me interesa el modelo de ${a.dataset.modelo.toLowerCase()} para mi espacio.`;
      r.dataset.auto = r.value;
    }
  }));

  /* Formulario (mismo destino que el sitio anterior) */
  const form = $('#contactForm');
  const msg = $('#mensaje');
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbyUFiw7gD3dyQ8ORqrgdOTLZtAbuKnGfqcsebIMC-g5jNfqAO3tt4wi5BFiVAzacp8T/exec';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(f => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.classList.toggle('is-invalid', bad);
      f.setAttribute('aria-invalid', String(bad));
      if (bad) ok = false;
    });
    if (!ok) { msg.textContent = 'Revisa nombre, correo y mensaje.'; return; }
    const btn = $('button[type="submit"]', form);
    btn.disabled = true;
    msg.textContent = 'Enviando…';
    const data = new FormData(form);
    const espacio = (data.get('espacio') || '').toString().trim();
    if (espacio) data.set('razon', `Espacio: ${espacio}\n\n${data.get('razon')}`);
    data.delete('espacio');
    const modelo = data.get('modelo');
    if (modelo) data.set('razon', `Modelo: ${modelo}\n${data.get('razon')}`);
    data.delete('modelo');
    try {
      await fetch(ENDPOINT, { method: 'POST', body: data, mode: 'no-cors' });
      msg.textContent = '¡Gracias! Recibimos tu solicitud y te escribimos pronto.';
      form.reset();
    } catch (err) {
      msg.textContent = 'No se pudo enviar. Escríbenos por WhatsApp o inténtalo de nuevo.';
    } finally {
      btn.disabled = false;
    }
  });

  /* Barra de WhatsApp: se oculta en contacto y en el menú, para no tapar el vaso */
  const wa = $('.wa-bar');
  if ('IntersectionObserver' in window) {
    const over = new Set();
    const waIo = new IntersectionObserver(list => {
      list.forEach(en => over[en.isIntersecting ? 'add' : 'delete'](en.target));
      wa.classList.toggle('is-hidden', over.size > 0);
    }, { rootMargin: '-35% 0px -35% 0px' });
    [$('#contacto'), flavors].forEach(el => waIo.observe(el));
  }

  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Scroll suave */
  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = $(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: id === '#inicio' ? 0 : -20 });
    }));
  }

  /* HERO: la máquina gira, entrega el vaso y el batido explota detrás */
  const machine = $('.hero__machine');
  const giro = $('.m--giro');
  const cup = $('.hero__cup');
  const burst = $('.hero__burst');
  const GIRO = 24;
  const mobileSet = $('.m--still').getBoundingClientRect().height * (devicePixelRatio || 1) < 900;
  const machineSeq = sequence(GIRO, i => `assets/img/${mobileSet ? 'giro-s' : 'giro'}/m${pad(i)}.webp`);
  const st = { giro: 0, cup: -.5 };
  const drawGiro = () => {
    if (!machineSeq.ready()) return;
    machineSeq.draw(giro, st.giro * (GIRO - 1));
    machine.classList.add('has-giro');
  };
  // Los cuadros se piden después de mostrar lo principal
  const loadFrames = () => { machineSeq.load(drawGiro); cupSeq.load(() => turnCup(cup, st.cup)); };
  if (document.readyState === 'complete') loadFrames(); else window.addEventListener('load', loadFrames);

  gsap.set(machine, { xPercent: -50, x: 0 });
  gsap.set('.hero__line', { xPercent: -50, x: 0 });
  gsap.set(burst, { visibility: 'visible' });

  // Posición de la ventana donde la máquina entrega el vaso, en el último cuadro del giro
  const SLOT = { x: .309, y: .474 };
  const slot = axis => {
    const c = cup.offsetParent;
    const sx = machine.offsetLeft - machine.offsetWidth / 2 + machine.offsetWidth * SLOT.x;
    const sy = machine.offsetTop + machine.offsetHeight * SLOT.y;
    return axis === 'x'
      ? sx - (c.offsetLeft + cup.offsetLeft + cup.offsetWidth / 2)
      : sy - (c.offsetTop + cup.offsetTop + cup.offsetHeight / 2);
  };
  const slotScale = () => machine.offsetHeight * .098 / cup.offsetHeight;

  // Entrada solo con movimiento: el texto nunca queda oculto si la animación no corre
  gsap.from('.hero__line--a', { yPercent: 12, duration: 1.2, ease: 'power4.out', delay: .05 });
  gsap.from('.hero__line--b', { yPercent: 16, duration: 1.2, ease: 'power4.out', delay: .15 });
  gsap.from('.hero__float', { y: 60, duration: 1.4, ease: 'power3.out', delay: .1 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true }
  });
  tl.to('.hero__line--a', { xPercent: -95, duration: .32 }, 0)
    .to('.hero__line--b', { xPercent: -5, duration: .32 }, 0)
    .to('.hero__line', { opacity: 0, duration: .1 }, .26)
    .to('.hero__corner, .hero__foot', { opacity: 0, y: -20, duration: .1 }, 0)
    .to(st, { giro: 1, duration: .28, onUpdate: drawGiro }, 0)
    .fromTo(cup, { opacity: 0 }, { opacity: 1, duration: .03 }, .28)
    .fromTo(cup, { x: () => slot('x'), y: () => slot('y'), scale: slotScale }, { x: 0, y: 0, scale: 1, duration: .27, ease: 'power2.inOut' }, .31)
    .fromTo(cup, { rotation: 0 }, { rotation: 9, duration: .27, ease: 'power1.inOut' }, .31)
    .to(st, { cup: 0, duration: .3, ease: 'power1.out', onUpdate: () => turnCup(cup, st.cup) }, .31)
    .to(machine, { scale: .86, opacity: 0, duration: .16 }, .37)
    .fromTo('.hero__splash', { scale: .2, rotation: -50 }, { scale: 1, rotation: 0, duration: .24, ease: 'power2.out' }, .43)
    .fromTo('.hero__splash', { opacity: 0 }, { opacity: 1, duration: .05 }, .43)
    .fromTo('.hero__after span:first-child', { xPercent: -30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: .18 }, .47)
    .fromTo('.hero__after span:last-child', { xPercent: 30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: .18 }, .53)
    .to('.hero__splash', { scale: 1.07, rotation: 5, duration: .3 }, .7)
    .to(cup, { rotation: 4, y: () => -cup.offsetHeight * .03, duration: .3 }, .7);

  // Inclinación sutil con el mouse (solo escritorio)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const flt = $('.hero__float');
    const rx = gsap.quickTo(flt, 'rotationX', { duration: .8, ease: 'power3' });
    const ry = gsap.quickTo(flt, 'rotationY', { duration: .8, ease: 'power3' });
    $('.hero__stage').addEventListener('pointermove', e => {
      const r = e.currentTarget.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - .5) * 10);
      rx(-((e.clientY - r.top) / r.height - .5) * 6);
    });
  }

  /* SABORES: el batido se arma al llegar */
  ScrollTrigger.create({
    trigger: flavors, start: 'top 45%', once: true,
    onEnter: () => { showSplash(current.dataset.base, true); spinCup(); countUp(panelOf(current)); }
  });

  /* PASOS: se enciende el paso que está en el centro */
  $$('.steps__list li').forEach(li => {
    ScrollTrigger.create({ trigger: li, start: 'top 62%', end: 'bottom 62%', toggleClass: 'is-on' });
  });
  gsap.to('.steps__photo--b', {
    yPercent: -14, ease: 'none',
    scrollTrigger: { trigger: '.steps', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  /* DÓNDE: las fotos se acercan con el scroll */
  $$('.where__img img').forEach(img => {
    gsap.fromTo(img, { scale: 1.18 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom 40%', scrub: true }
    });
  });

  /* GIMNASIOS: render con paralaje */
  gsap.fromTo('.gyms__render img', { yPercent: -12 }, {
    yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: '.gyms__render', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  /* Pie: la palabra sube */
  gsap.from('.footer__word', {
    yPercent: 40, ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true }
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
