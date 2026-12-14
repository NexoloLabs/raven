"use client";

import { useEffect } from "react";
import "./world.css";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const s = clamp(v); return s * s * (3 - 2 * s); };
type SceneEvent = { active?: boolean; section?: string; transition?: string; transitionProgress?: number };
type Wave = { box: HTMLElement; paths: { node: SVGPathElement; value: string }[]; stops: { node: SVGStopElement; value: string; base: number }[] };

export function WorldMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = matchMedia("(min-width: 1000px) and (min-height: 650px) and (hover: hover) and (pointer: fine)");
    const get = (name: string) => document.querySelector<HTMLElement>(name);
    const hero = get("#top"), mascot = get(".hero__mascot");
    const work = get("#work"), reviews = get("#reviews"), process = get("#process"), estimate = get("#estimate"), faq = get("#faq"), contact = get("#contact"), footer = get(".footer");
    const steps = Array.from(process?.querySelectorAll<HTMLElement>(".process-step") ?? []);
    const cards = Array.from(work?.querySelectorAll<HTMLElement>(".work__cards > .case-card") ?? []).slice(0, 3);
    const waves = ["hero", "services", "cta"].flatMap((id): Wave[] => {
      const box = get("#wave-" + id);
      if (!box) return [];
      return [{
        box,
        paths: Array.from(box.querySelectorAll<SVGPathElement>("svg > path")).map(node => ({ node, value: node.getAttribute("d") ?? "" })),
        stops: Array.from(box.querySelectorAll<SVGStopElement>("defs stop")).map(node => {
          const value = node.getAttribute("offset") ?? "0%";
          return { node, value, base: parseFloat(value) };
        }).filter(({ base }) => base > 7 && base < 94),
      }];
    });
    let scene: SceneEvent = {};
    let raf = 0, stamp = 0, elapsed = 0, float = 0, lastRibbon = -100, dirty = true;
    const touched = new Map<HTMLElement, Set<string>>();
    const prop = (el: HTMLElement | null, key: string, value: string | number) => {
      if (!el) return;
      let keys = touched.get(el);
      if (!keys) { keys = new Set(); touched.set(el, keys); }
      keys.add(key);
      const str = typeof value === "number" ? value.toFixed(4) : value;
      if (el.style.getPropertyValue(key) !== str) el.style.setProperty(key, str);
    };
    const clear = () => {
      for (const [el, keys] of touched) for (const key of keys) el.style.removeProperty(key);
      for (const wave of waves) {
        for (const { node, value } of wave.paths) node.setAttribute("d", value);
        for (const { node, value } of wave.stops) node.setAttribute("offset", value);
      }
      touched.clear();
      float = 0;
      lastRibbon = -100;
    };
    let shown: Wave[] = [], settle = 0, lean = 0, leanTarget = 0, heroVisible = false;
    let mouse: { x: number; y: number } | null = null;
    const writeLean = () => {
      prop(hero, "--raven-hero-lean", lean.toFixed(4) + "deg");
      prop(hero, "--raven-hero-lean-inverse", (-lean).toFixed(4) + "deg");
      prop(hero, "--raven-hero-ribbon-x", (lean * 7.4).toFixed(3) + "px");
      prop(hero, "--raven-hero-light-x", (32 + lean * .86).toFixed(3) + "%");
    };
    let local = new Map<HTMLElement, number>();
    const ask = (refresh = true) => { dirty ||= refresh; if (!raf) raf = requestAnimationFrame(run); };
    function run(now: number) {
      raf = 0;
      const dt = stamp ? Math.min(48, now - stamp) : 16;
      stamp = now;
      if (reduced.matches) { clear(); stamp = 0; return; }
      if (document.hidden || root.dataset.ravenMotionPaused === "true" || root.classList.contains("dialog-lock") || root.dataset.ravenDialog === "true" || document.querySelector("dialog[open]")) {
        stamp = 0;
        mouse = null;
        if (lean || leanTarget) { lean = leanTarget = 0; writeLean(); }
        return;
      }
      if (dirty) {
        dirty = false;
        const vh = window.innerHeight;
        const bounds = new Map<Element, DOMRect>();
        const rect = (el: HTMLElement) => {
          const r = bounds.get(el) ?? el.getBoundingClientRect();
          bounds.set(el, r);
          return r;
        };
        const visible = (el: HTMLElement) => { const r = rect(el); return r.bottom > 0 && r.top < vh; };
        // Section-window progress is absolute in the scroll direction; no queued reveals.
        local = new Map();
        for (const el of [reviews, process, estimate, faq, contact, footer]) if (el && visible(el)) {
          const entry = (vh * .94 - rect(el).top) / (vh * .52);
          local.set(el, clamp(entry));
        }
        shown = waves.filter(wave => visible(wave.box) && getComputedStyle(wave.box.closest("section") ?? wave.box).visibility !== "hidden");
        const section = scene.section?.toLowerCase() ?? "";
        const transition = scene.transition?.toLowerCase() ?? "";
        const t = clamp(scene.transitionProgress ?? 0);
        const workTransition = transition.includes("work") && t > .001 && t < .999;
        const heroServices = /hero|services/.test(transition) && !/work/.test(transition);
        heroVisible = !!hero && visible(hero) && (!scene.active || (section === "top" && !transition));
        leanTarget = 0;
        if (mouse && mascot && heroVisible && desktop.matches) {
          // Use the unmoved outer box: proximity won't feed back into its own geometry.
          const r = rect(mascot);
          const dx = (mouse.x - r.left - .46 * r.width) / Math.max(1, .68 * r.width);
          const dy = (mouse.y - r.top - .29 * r.height) / Math.max(1, .59 * r.height);
          const distance = Math.hypot(dx, dy);
          const repel = smooth((Math.abs(dx) - .07) / .35) * (1 - smooth((distance - .26) / .73));
          leanTarget = -Math.sign(dx) * repel * .83;
        }
        for (const wave of waves) {
          const id = wave.box.id;
          let gain = 1;
          if (scene.active && t > 0 && t < 1) {
            if (id === "wave-services" && workTransition) gain = 1 - smooth(t);
            else if (id === "wave-services" && heroServices) gain = smooth((t + .19) / .85);
            else if (id === "wave-hero" && heroServices) gain = 1 - smooth((t - .04) / .83);
          }
          if (id === "wave-cta" && footer && visible(footer)) gain = 1 - .88 * smooth((vh * .95 - rect(footer).top) / (vh * .34));
          prop(wave.box, "--raven-wave-gain", gain);
        }
        settle = 0;
        if (desktop.matches && work && visible(work) && !(workTransition && scene.active)) {
          const r = rect(work);
          settle = scene.active ? Number(section === "work") : smooth((vh * .83 - r.top) / (vh * .4)) * smooth((r.bottom - vh * .12) / (vh * .42));
        }
        prop(reviews, "--raven-review-progress", smooth(local.get(reviews!) ?? 0));
        const processProgress = local.get(process!) ?? 0;
        // 2×2 on touch/narrow: reconnect chronological states on the second row.
        const narrow = window.innerWidth <= 760;
        steps.forEach((el, i) => {
          const lane = narrow ? i * .21 : i * .22;
          prop(el, "--raven-step-ink", smooth((processProgress - lane) / .34));
          prop(el, "--raven-step-rule", smooth((processProgress - lane - .11) / .26));
        });
        const e = smooth(local.get(estimate!) ?? 0);
        prop(estimate, "--raven-estimate-light", Math.sin(e * Math.PI * .79));
        prop(estimate, "--raven-estimate-position", (76 - e * 36) + "%");
        prop(faq, "--raven-faq-rule", smooth(local.get(faq!) ?? 0));
        prop(footer, "--raven-footer-light", smooth(local.get(footer!) ?? 0));
      }
      if (desktop.matches && (lean || leanTarget)) {
        lean += (leanTarget - lean) * (1 - Math.exp(-dt / 124));
        if (Math.abs(leanTarget - lean) < .001) lean = leanTarget;
        writeLean();
      }
      const interactive = work?.querySelector(".case-card:hover,.case-card:focus-within") ?? null;
      const target = interactive ? 0 : settle;
      float += (target - float) * (1 - Math.exp(-dt / 185));
      if (Math.abs(target - float) < .001) float = target;
      if (desktop.matches && (float || cards.some(c => c.style.getPropertyValue("--raven-card-y") !== "0px"))) {
        cards.forEach((card, i) => {
          const phase = elapsed * (.55 + i * .105) + i * 1.93;
          const rise = Math.sin(phase) * [4.4, 6.4, 5.2][i] * float;
          const tilt = Math.cos(phase * .94) * [.37, .46, .34][i] * float;
          const depth = Math.sin(phase - .65) * [.0023, .0034, .0028][i] * float;
          prop(card, "--raven-card-y", float ? rise.toFixed(2) + "px" : "0px");
          prop(card, "--raven-card-r", float ? tilt.toFixed(3) + "deg" : "0deg");
          prop(card, "--raven-card-z", 1 + depth);
        });
      }
      if (desktop.matches && shown.length && now - lastRibbon > 31) {
        lastRibbon = now;
        for (const wave of shown) {
          // Same passing color phase and a soft lateral envelope; individual SVG depths
          // shear by a fraction of the contour, keeping both strokes tied to the halo.
          const phase = elapsed * .69;
          wave.paths.forEach(({ node, value }, i) => {
            let x = 0, n = 0;
            node.setAttribute("d", value.replace(/-?\d+(?:\.\d+)?/g, raw => {
              const a = Number(raw);
              if (n++ % 2 === 0) { x = a; return raw; }
              const u = clamp(x / 682);
              const bend = Math.sin(u * 5.7 - phase) * Math.sin(u * Math.PI) * [8.4, 7.8, 7.1, 7.8][i];
              return (a + bend).toFixed(2);
            }));
          });
          for (const { node, base } of wave.stops) {
            node.setAttribute("offset", (base + Math.sin(phase * .62 + base * .019) * 7.2).toFixed(2) + "%");
          }
        }
      }
      if ((desktop.matches && (shown.length || float || settle || Math.abs(lean - leanTarget) > .001)) || dirty) {
        elapsed += dt / 1000;
        ask(false);
      } else stamp = 0;
    }
    const refresh = () => ask();
    const mode = () => { mouse = null; lean = leanTarget = 0; clear(); ask(); };
    const leave = () => { if (mouse) { mouse = null; ask(); } };
    const pointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") { leave(); return; }
      if (!desktop.matches || reduced.matches || !heroVisible) return;
      mouse = { x: event.clientX, y: event.clientY };
      ask();
    };
    const state = (event: Event) => { scene = (event as CustomEvent<SceneEvent>).detail ?? {}; ask(); };
    const watcher = new MutationObserver(refresh);
    watcher.observe(root, { attributes: true, attributeFilter: ["class", "data-raven-motion-paused"] });
    const dialog = document.querySelector("dialog");
    if (dialog) watcher.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    const resize = new ResizeObserver(refresh);
    for (const el of [work, reviews, process, estimate, faq, contact, footer]) if (el) resize.observe(el);
    window.addEventListener("scroll", refresh, { passive: true });
    window.addEventListener("resize", refresh);
    window.addEventListener("pointermove", pointer, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    window.addEventListener("raven:scene", state);
    document.addEventListener("raven:scene", state);
    window.addEventListener("raven:motion-pause", refresh);
    document.addEventListener("raven:dialog", refresh);
    document.addEventListener("raven:motion-pause", refresh);
    document.addEventListener("visibilitychange", refresh);
    reduced.addEventListener("change", mode);
    desktop.addEventListener("change", mode);
    ask();
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", refresh);
      window.removeEventListener("resize", refresh);
      window.removeEventListener("pointermove", pointer);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      window.removeEventListener("raven:scene", state);
      document.removeEventListener("raven:scene", state);
      window.removeEventListener("raven:motion-pause", refresh);
      document.removeEventListener("raven:dialog", refresh);
      document.removeEventListener("raven:motion-pause", refresh);
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", mode);
      desktop.removeEventListener("change", mode);
      clear();
    };
  }, []);
  return null;
}
