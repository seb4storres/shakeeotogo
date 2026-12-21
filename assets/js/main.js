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

  /* Menú de batidos: 7 opciones */
  const flavors = $('#sabores');
  const tabs = $$('[role="tab"]', flavors);
  const word = $('.flavors__word', flavors);
  const panel = $('#panel-sabor');
  const glasses = $$('.flavors__glass', flavors);
  const typeEl = $('.flavors__type', flavors);
  const flavorEl = $('.flavors__flavor', flavors);
  const warnEl = $('.flavors__warn', flavors);
  const pick = (tab, focus) => {
    const d = tab.dataset;
    if (flavors.dataset.flavor === d.f) return;
    flavors.dataset.flavor = d.f;
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    if (matchMedia('(max-width:700px)').matches) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    glasses.forEach(g => g.classList.toggle('is-on', g.dataset.f === d.f));
    typeEl.textContent = d.type;
    flavorEl.textContent = d.flavorName;
    warnEl.textContent = d.warn;
    warnEl.hidden = !d.warn;
    if (window.gsap && !reduce) {
      gsap.fromTo(word, { yPercent: 18, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, ease: 'power3.out', onStart: () => { word.textContent = d.name; } });
    } else {
      word.textContent = d.name;
    }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => {
      const k = e.key;
      const d = (k === 'ArrowRight' || k === 'ArrowDown') ? 1 : (k === 'ArrowLeft' || k === 'ArrowUp') ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      pick(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });

  // Precarga las fotos de los batidos cuando la sección se acerca
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { glasses.forEach(g => { g.loading = 'eager'; }); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(flavors);
  }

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

  /* Barra de WhatsApp: se oculta cuando ya estás en contacto */
  const wa = $('.wa-bar');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => wa.classList.toggle('is-hidden', en.isIntersecting), { threshold: .2 })
      .observe($('#contacto'));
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

  /* HERO: la máquina gira y el titular se abre (la única pieza grande con movimiento) */
  const machine = $('.hero__machine');
  const front = $('.m--front');
  const side = $('.m--side');
  gsap.set(machine, { xPercent: -50, x: 0 });
  gsap.set('.hero__line', { xPercent: -50, x: 0 });

  // Entrada
  // Entrada solo con movimiento: el texto nunca queda oculto si la animación no corre
  gsap.from('.hero__line--a', { yPercent: 12, duration: 1.2, ease: 'power4.out', delay: .05 });
  gsap.from('.hero__line--b', { yPercent: 16, duration: 1.2, ease: 'power4.out', delay: .15 });
  gsap.from(machine, { y: 60, duration: 1.4, ease: 'power3.out', delay: .1 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: .6 }
  });
  tl.to('.hero__line--a', { xPercent: -95, duration: .5 }, 0)
    .to('.hero__line--b', { xPercent: -5, duration: .5 }, 0)
    .to('.hero__line', { opacity: 0, duration: .14 }, .36)
    .to('.hero__corner, .hero__foot', { opacity: 0, y: -20, duration: .18 }, 0)
    .to(front, { rotationY: -32, duration: .42 }, 0)
    .to(machine, { scale: 1.06, duration: .5 }, 0)
    .fromTo(side, { rotationY: 26 }, { rotationY: 0, duration: .32 }, .3)
    .to(front, { opacity: 0, duration: .1 }, .34)
    .to(side, { opacity: 1, duration: .1 }, .33)
    .to('.hero__sheen', { opacity: 0, duration: .05 }, .3)
    .fromTo('.hero__after span:first-child', { xPercent: -30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: .3 }, .5)
    .fromTo('.hero__after span:last-child', { xPercent: 30, opacity: 0 }, { xPercent: 0, opacity: 1, duration: .3 }, .58)
    .to(machine, { scale: 1, duration: .35 }, .6);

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
