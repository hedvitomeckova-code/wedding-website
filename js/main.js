(() => {
  const WEDDING_DATE = new Date("2027-05-07T14:00:00+02:00");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const nums = {
    days: document.querySelector('[data-unit="days"]'),
    hours: document.querySelector('[data-unit="hours"]'),
    minutes: document.querySelector('[data-unit="minutes"]'),
    seconds: document.querySelector('[data-unit="seconds"]'),
  };

  function tick() {
    let diff = Math.max(0, WEDDING_DATE.getTime() - Date.now());
    const days = Math.floor(diff / 86400000);
    diff -= days * 86400000;
    const hours = Math.floor(diff / 3600000);
    diff -= hours * 3600000;
    const minutes = Math.floor(diff / 60000);
    diff -= minutes * 60000;
    const seconds = Math.floor(diff / 1000);

    nums.days.textContent = String(days);
    nums.hours.textContent = String(hours).padStart(2, "0");
    nums.minutes.textContent = String(minutes).padStart(2, "0");
    nums.seconds.textContent = String(seconds).padStart(2, "0");
  }

  tick();
  setInterval(tick, 1000);

  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  const shutter = document.querySelector(".shutter");
  const shutterPanels = shutter ? [...shutter.querySelectorAll("span")] : [];
  const preloader = document.querySelector(".preloader");
  const cursor = document.querySelector(".cursor");

  window.addEventListener(
    "scroll",
    () => {
      const scrolled = window.scrollY > 40;
      header.classList.toggle("is-scrolled", scrolled);
      document.body.classList.toggle("has-scrolled-header", scrolled);
    },
    { passive: true }
  );

  function closeMenu() {
    nav?.classList.remove("is-open");
    header?.classList.remove("menu-open");
    document.body.classList.remove("menu-open");
    toggle?.setAttribute("aria-expanded", "false");
  }

  toggle?.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  // Language dropdown
  const langRoot = document.querySelector("[data-lang-root]");
  const langTrigger = langRoot?.querySelector(".lang__trigger");
  let currentLang = "cs";
  try {
    const saved = localStorage.getItem("wedding-lang");
    if (saved && window.I18N?.[saved]) currentLang = saved;
  } catch (_) {}

  if (typeof window.applyLanguage === "function") {
    window.applyLanguage(currentLang);
  }

  function closeLang() {
    langRoot?.classList.remove("is-open");
    langTrigger?.setAttribute("aria-expanded", "false");
  }

  langTrigger?.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = !langRoot.classList.contains("is-open");
    langRoot.classList.toggle("is-open", open);
    langTrigger.setAttribute("aria-expanded", String(open));
  });

  document.querySelectorAll(".lang__option").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const lang = btn.dataset.lang;
      if (!lang) return;
      currentLang = lang;
      window.applyLanguage?.(lang);
      closeLang();
    });
  });

  document.addEventListener("click", (event) => {
    if (langRoot && !langRoot.contains(event.target)) closeLang();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeLang();
  });

  // Soft custom cursor (desktop only — keep system cursor as fallback)
  if (cursor && canHover && !reduceMotion && typeof gsap !== "undefined") {
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const mouse = { x: pos.x, y: pos.y };

    document.body.classList.add("has-custom-cursor");

    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    gsap.set(cursor, { opacity: 1, scale: 1, x: pos.x, y: pos.y });
    gsap.ticker.add(() => {
      pos.x += (mouse.x - pos.x) * 0.18;
      pos.y += (mouse.y - pos.y) * 0.18;
      gsap.set(cursor, { x: pos.x, y: pos.y });
    });

    document.querySelectorAll("a, button, .swatches li").forEach((el) => {
      el.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
      el.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
    });

    window.addEventListener("mousedown", () => cursor.classList.add("is-active"));
    window.addEventListener("mouseup", () => cursor.classList.remove("is-active"));
  } else if (cursor) {
    cursor.remove();
  }

  function easeInOutQuint(t) {
    return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
  }

  function smoothScrollTo(targetY, duration = 1100) {
    return new Promise((resolve) => {
      if (reduceMotion) {
        window.scrollTo(0, targetY);
        resolve();
        return;
      }
      const startY = window.scrollY;
      const distance = targetY - startY;
      if (Math.abs(distance) < 2) {
        resolve();
        return;
      }
      const start = performance.now();
      document.documentElement.classList.add("is-scrolling");
      const frame = (now) => {
        const t = Math.min(1, (now - start) / duration);
        window.scrollTo(0, startY + distance * easeInOutQuint(t));
        if (t < 1) requestAnimationFrame(frame);
        else {
          document.documentElement.classList.remove("is-scrolling");
          resolve();
        }
      };
      requestAnimationFrame(frame);
    });
  }

  function runShutter(mode = "close") {
    return new Promise((resolve) => {
      if (reduceMotion || !shutter || typeof gsap === "undefined") {
        resolve();
        return;
      }

      shutter.style.visibility = "visible";
      shutter.classList.toggle("is-closing", mode === "close");
      shutter.classList.toggle("is-opening", mode === "open");

      const tl = gsap.timeline({
        onComplete: () => {
          if (mode === "open") shutter.style.visibility = "hidden";
          resolve();
        },
      });

      if (mode === "close") {
        gsap.set(shutterPanels, { scaleY: 0, transformOrigin: "top" });
        tl.to(shutterPanels, {
          scaleY: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.inOut",
        });
      } else {
        gsap.set(shutterPanels, { scaleY: 1, transformOrigin: "bottom" });
        tl.to(shutterPanels, {
          scaleY: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.inOut",
        });
      }
    });
  }

  async function goToSection(hash) {
    const target = document.querySelector(hash);
    if (!target) return;
    closeMenu();

    await runShutter("close");

    const headerH =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 68;
    const top = target.getBoundingClientRect().top + window.scrollY - headerH;
    window.scrollTo(0, top);
    history.replaceState(null, "", hash);

    await runShutter("open");
    ScrollTrigger?.refresh();
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      event.preventDefault();
      goToSection(hash);
    });
  });

  if (typeof gsap === "undefined") {
    document.body.classList.remove("is-loading");
    preloader?.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  function initScrollAnimations() {
    document.querySelectorAll(".section:not(#uvod)").forEach((section) => {
      section.style.setProperty("--div-scale", 0);
      ScrollTrigger.create({
        trigger: section,
        start: "top 78%",
        once: true,
        onEnter: () => {
          gsap.to(section, {
            "--div-scale": 1,
            duration: 1.1,
            ease: "power3.out",
          });
        },
      });
    });

    // Masked heading reveals
    document.querySelectorAll(".section h2, .section .eyebrow, .section .lead").forEach((el) => {
      gsap.from(el, {
        y: 40,
        opacity: 0,
        filter: "blur(8px)",
        duration: 1.05,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          toggleActions: "play none none none",
        },
      });
    });

    // Cards / blocks — shutter-like stagger from sides
    const slideX = window.matchMedia("(max-width: 720px)").matches ? 0 : 24;
    gsap.utils.toArray(".place, .info-block, .palette, .qr-card, .gallery-card, .story > *").forEach((el, i) => {
      gsap.from(el, {
        y: 48,
        x: slideX ? (i % 2 === 0 ? -slideX : slideX) : 0,
        opacity: 0,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 90%",
          toggleActions: "play none none none",
        },
      });
    });

    gsap.from(".gift-text", {
      y: 36,
      opacity: 0,
      scale: 0.98,
      duration: 1.2,
      ease: "power3.out",
      scrollTrigger: { trigger: ".gift-text", start: "top 88%" },
    });

    // Timeline cascade
    gsap.from(".timeline li", {
      x: -30,
      opacity: 0,
      duration: 0.85,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".timeline",
        start: "top 80%",
      },
    });

    // Color swatches pop
    document.querySelectorAll(".palette").forEach((palette) => {
      gsap.from(palette.querySelectorAll(".swatches li"), {
        y: 24,
        scale: 0.85,
        opacity: 0,
        duration: 0.7,
        stagger: 0.07,
        ease: "back.out(1.4)",
        scrollTrigger: {
          trigger: palette,
          start: "top 85%",
        },
      });
    });

    gsap.from(".hero__florals--left", {
      x: -40,
      opacity: 0,
      duration: 1.4,
      ease: "power3.out",
    });
    gsap.from(".hero__florals--right", {
      x: 40,
      opacity: 0,
      duration: 1.4,
      ease: "power3.out",
    });
  }

  function playHeroIntro() {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".hero__names .mask-line > span", {
      yPercent: 115,
      duration: 1.15,
      stagger: 0.14,
    })
      .fromTo(
        ".hero__date",
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.7 },
        "-=0.45"
      )
      .fromTo(
        ".hero__intro",
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.75 },
        "-=0.45"
      )
      .fromTo(
        ".countdown",
        { opacity: 0 },
        { opacity: 1, duration: 0.7 },
        "-=0.4"
      )
      .from(".countdown__item", { y: 16, stagger: 0.08, duration: 0.65 }, "<")
      .add(() => {
        document.querySelectorAll(".hero__names .mask-line").forEach((el) => {
          el.style.overflow = "visible";
        });
        gsap.set([".hero__date", ".hero__intro", ".countdown"], { clearProps: "transform" });
      });
  }

  function finishPreloader(resolve) {
    document.body.classList.remove("is-loading");
    preloader?.remove();
    resolve();
  }

  function runPreloader() {
    return new Promise((resolve) => {
      if (reduceMotion || !preloader) {
        finishPreloader(resolve);
        return;
      }

      const safety = setTimeout(() => finishPreloader(resolve), 4000);

      const tl = gsap.timeline({
        onComplete: () => {
          clearTimeout(safety);
          finishPreloader(resolve);
        },
      });

      tl.to(".preloader__letter, .preloader__amp", {
        y: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
      })
        .to(
          ".preloader__line",
          { width: 96, duration: 0.7, ease: "power2.inOut" },
          "-=0.35"
        )
        .to(".preloader__mark", { y: -12, opacity: 0.85, duration: 0.35 }, "+=0.25")
        .to(
          preloader,
          { yPercent: -100, duration: 0.95, ease: "power4.inOut" },
          "-=0.05"
        );
    });
  }

  (async () => {
    await runPreloader();
    playHeroIntro();
    initScrollAnimations();
  })();
})();
