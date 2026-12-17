const SITE_CONFIG = {
  whatsappNumber: "212661234567",
  coachName: "Salma",
  activeOffer: "Reset Féminin 30",
  googleSheetsUrl: "",
  clarityId: "",
  metaPixelId: ""
};

(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Mesure : rien n'est chargé tant que l'ID est vide */
  const load = src => {
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.append(s);
  };
  if (SITE_CONFIG.clarityId) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    load("https://www.clarity.ms/tag/" + encodeURIComponent(SITE_CONFIG.clarityId));
  }
  if (SITE_CONFIG.metaPixelId) {
    const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    window._fbq = window._fbq || f;
    Object.assign(f, { push: f, loaded: true, version: "2.0", queue: [] });
    load("https://connect.facebook.net/en_US/fbevents.js");
    f("set", "autoConfig", false, SITE_CONFIG.metaPixelId); // pas de lecture automatique de la page
    f("init", SITE_CONFIG.metaPixelId);
    f("track", "PageView");
  }
  // Ni nom, ni numéro, ni objectif ne partent vers les outils de mesure
  const track = name => window.clarity && window.clarity("event", name);

  /* Formulaire */
  const form = $("#booking-form");
  const nameInput = $("#name"), phoneInput = $("#phone"), goal = $("#goal"), commit = $("#commit");
  const button = $('button[type="submit"]', form);
  form.noValidate = true;
  form.setAttribute("data-clarity-mask", "true");

  const setError = (el, bad) => {
    el.setAttribute("aria-invalid", String(bad));
    $("#" + el.id + "-err").hidden = !bad;
  };

  // 06.., 07.., +212.., 00212.., chiffres arabes -> 212XXXXXXXXX
  const normalizePhone = raw => {
    const d = raw
      .replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632)
      .replace(/\D/g, "")
      .replace(/^00/, "")
      .replace(/^212/, "")
      .replace(/^0/, "");
    return /^[67]\d{8}$/.test(d) ? "212" + d : null;
  };

  $$("[data-goal]").forEach(link => link.addEventListener("click", () => {
    goal.value = link.dataset.goal;
    setError(goal, false);
    track("cta_clicked");
  }));

  form.addEventListener("focusin", () => track("form_started"), { once: true });
  form.addEventListener("input", e => {
    if (e.target.getAttribute("aria-invalid") === "true") setError(e.target, false);
  });

  const query = new URLSearchParams(location.search);
  const source = ["utm_source", "utm_medium", "utm_campaign"].map(k => query.get(k)).filter(Boolean).join(" / ") || "sans UTM";
  const sent = new Set();
  let leadTracked = false;

  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = nameInput.value.trim().replace(/\s+/g, " ");
    const phone = normalizePhone(phoneInput.value);
    const checks = [
      [nameInput, name.split(" ").length < 2],
      [phoneInput, !phone],
      [goal, !goal.value],
      [commit, !commit.checked]
    ];
    checks.forEach(([el, bad]) => setError(el, bad));
    const invalid = checks.find(([, bad]) => bad);
    if (invalid) return invalid[0].focus();

    const goalText = goal.options[goal.selectedIndex].text;
    const message = `Salam ${SITE_CONFIG.coachName}, je suis ${name}. Mon objectif : ${goalText}. Je suis prête à faire l’appel bilan de 15 min et à m’engager si le programme me convient. Mon WhatsApp : ${phone}`;
    const url = `https://wa.me/${SITE_CONFIG.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

    // Google Sheets : envoi en arrière-plan, sans attendre la réponse
    const key = phone + goal.value;
    if (SITE_CONFIG.googleSheetsUrl && !sent.has(key)) {
      sent.add(key);
      fetch(SITE_CONFIG.googleSheetsUrl, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ name, phone, goal: goalText, offer: SITE_CONFIG.activeOffer, commitment: "oui", source })
      }).catch(() => sent.delete(key));
    }

    if (!leadTracked) {
      leadTracked = true;
      track("lead_submitted");
      if (window.fbq) window.fbq("track", "Lead");
    }

    let help = $("#wa-help");
    if (!help) {
      help = document.createElement("p");
      help.id = "wa-help";
      help.className = "note";
      help.innerHTML = '<a class="link">WhatsApp ne s’ouvre pas ? Touche ici.</a>';
      form.append(help);
    }
    help.firstChild.href = url;

    button.disabled = true;
    setTimeout(() => { button.disabled = false; }, 3000);
    const go = () => { window.location.href = url; };
    // 300 ms de marge pour le Meta Pixel, uniquement s'il est activé
    SITE_CONFIG.metaPixelId ? setTimeout(go, 300) : go();
  });
  addEventListener("pageshow", () => { button.disabled = false; });

  /* Barre de progression */
  const bar = $(".progress");
  const paint = () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
  };
  addEventListener("scroll", paint, { passive: true });
  addEventListener("resize", paint);
  paint();

  /* Avant / Après : glisser ou toucher, clavier via le range */
  const ba = $(".ba"), range = $('input[type="range"]', ba);
  const setPos = value => {
    const p = Math.max(0, Math.min(100, value));
    ba.style.setProperty("--pos", p + "%");
    range.value = p;
  };
  const fromPointer = e => {
    const r = ba.getBoundingClientRect();
    setPos((e.clientX - r.left) / r.width * 100);
  };
  range.addEventListener("input", () => setPos(Number(range.value)));
  ba.addEventListener("pointerdown", e => ba.setPointerCapture(e.pointerId));
  ["pointerdown", "keydown"].forEach(type => ba.addEventListener(type, () => ba.classList.add("is-used"), { once: true }));
  ba.addEventListener("pointermove", e => { if (ba.hasPointerCapture(e.pointerId)) fromPointer(e); });
  ba.addEventListener("pointerup", fromPointer);

  /* FAQ */
  const faqs = $$('details[name="faq"]');
  faqs.forEach(item => item.addEventListener("toggle", () => {
    if (!item.open) return;
    faqs.forEach(other => { if (other !== item) other.open = false; });
    const answer = $("p", item);
    if (!calm && !CSS.supports("interpolate-size", "allow-keywords") && answer.animate) {
      answer.style.overflow = "hidden";
      answer.animate([{ height: 0, paddingBottom: 0 }, { height: answer.offsetHeight + "px" }], { duration: 250, easing: "ease" });
    }
  }));

  /* Modales Loi 09-08 et conditions, avec blocage du scroll */
  let lockedAt = 0;
  $$("[data-modal]").forEach(btn => btn.addEventListener("click", () => {
    lockedAt = scrollY;
    Object.assign(document.body.style, { position: "fixed", top: -lockedAt + "px", width: "100%" });
    document.getElementById(btn.dataset.modal).showModal();
  }));
  $$("dialog").forEach(dialog => {
    dialog.addEventListener("close", () => {
      Object.assign(document.body.style, { position: "", top: "", width: "" });
      root.style.scrollBehavior = "auto";
      scrollTo(0, lockedAt);
      root.style.scrollBehavior = "";
    });
    dialog.addEventListener("click", e => {
      const r = dialog.getBoundingClientRect();
      const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (e.target === dialog && outside) dialog.close();
    });
  });

  if (!("IntersectionObserver" in window)) return;

  /* Barre mobile : masquée quand le CTA du hero ou le formulaire est visible */
  const mbar = $(".mbar"), seen = new Set();
  const barObserver = new IntersectionObserver(entries => {
    entries.forEach(en => en.isIntersecting ? seen.add(en.target) : seen.delete(en.target));
    mbar.classList.toggle("is-hidden", seen.size > 0);
  });
  [$("#hero-cta"), $("#reserver")].forEach(el => barObserver.observe(el));

  /* Apparition douce des titres */
  if (!calm) {
    root.classList.add("js");
    const reveal = new IntersectionObserver((entries, obs) => entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add("is-in");
      obs.unobserve(en.target);
    }));
    $$(".stats li, .cases li, .road li").forEach((el, i) => {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 4) * 80 + "ms";
    });
    $$(".reveal").forEach(el => reveal.observe(el));

    /* Compteurs : la valeur finale reste dans le HTML, le décompte ne part jamais de zéro */
    const counters = new IntersectionObserver((entries, obs) => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, final = el.textContent, match = final.match(/\d+(,\d)?/);
      const target = parseFloat(match[0].replace(",", ".")), digits = match[1] ? 1 : 0;
      let start;
      const step = now => {
        start ??= now;
        const t = Math.min((now - start) / 900, 1);
        const value = target * (1 - 0.5 * Math.pow(1 - t, 3));
        el.textContent = t < 1 ? final.replace(match[0], value.toFixed(digits).replace(".", ",")) : final;
        if (t < 1) requestAnimationFrame(step);
      };
      obs.unobserve(el);
      requestAnimationFrame(step);
    }), { threshold: 1 });
    $$(".stats [data-count]").forEach(n => counters.observe(n));
  }
})();
