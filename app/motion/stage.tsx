"use client";

import { useEffect, useRef, type ReactNode } from "react";
import "./stage.css";

const sections = ["top", "services", "work"] as const;
type Section = typeof sections[number];
export type RavenScene = {
  active: boolean;
  progress: number;
  section: Section;
  transition: "hero-services" | "services-work" | null;
  transitionProgress: number;
};

const serviceArrival = 1.03;
const workDeparture = 1.65;
const workArrival = 2.23;
const travel = 2.94;
const stops: Record<Section, number> = { top: 0, services: 1.09, work: 2.36 };
const clamp = (n: number, max = 1) => Math.min(max, Math.max(0, n));
const between = (n: number, from: number, to: number) => clamp((n - from) / (to - from));
const isSection = (id: string): id is Section => sections.some((s) => s === id);
const focusable = 'button:not(:disabled), a[href], summary, input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';
const decodeHash = (hash: string) => {
  try { return decodeURIComponent(hash.slice(1)); } catch { return ""; }
};

/** One position -> one compositional state, regardless of direction or speed. */
function sceneAt(position: number, active: boolean): RavenScene {
  const hs = between(position, .38, serviceArrival);
  const sw = between(position, workDeparture, workArrival);
  const transition = hs > 0 && hs < 1 ? "hero-services" : sw > 0 && sw < 1 ? "services-work" : null;
  return {
    active, progress: clamp(position / travel),
    section: sw >= .5 ? "work" : hs >= .5 ? "services" : "top",
    transition, transitionProgress: transition === "hero-services" ? hs : transition === "services-work" ? sw : 0,
  };
}

export function MotionStage({ children, actor }: { children: ReactNode; actor?: ReactNode }) {
  const railRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current, sticky = stickyRef.current;
    if (!rail || !sticky) return;
    const panels = Array.from(sticky.querySelectorAll<HTMLElement>(":scope > .scene"));
    if (panels.length !== 3 || panels.some((el, i) => el.id !== sections[i])) return;
    const desktop = matchMedia("(min-width: 1000px) and (min-height: 700px) and (orientation: landscape)");
    const pointer = matchMedia("(hover: hover) and (pointer: fine)");
    const hybrid = matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const workMore = panels[2].querySelector<HTMLDetailsElement>(".work__below details");
    let mouseSeen = false;
    let enabled = false;
    let fitFailed = false;
    let frame = 0;
    let room = 0;
    let lastEvent = "";
    let shown: Section | undefined;
    let pendingFocus: HTMLElement | null = null;
    let settleTimer = 0;
    let origin = 0;

    const getHeader = () => document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
    const absolute = (el: HTMLElement) => window.scrollY + el.getBoundingClientRect().top;
    const normalTarget = (el: HTMLElement) => {
      const padding = parseFloat(getComputedStyle(root).scrollPaddingTop);
      return Math.max(0, absolute(el) - (Number.isFinite(padding) ? padding : getHeader()));
    };
    const emit = (detail: RavenScene) => {
      const signature = JSON.stringify(detail);
      if (signature !== lastEvent) {
        lastEvent = signature;
        dispatchEvent(new CustomEvent<RavenScene>("raven:scene", { detail }));
      }
    };
    const focus = (el: HTMLElement) => {
      if (!el.matches(focusable) && !el.hasAttribute("tabindex")) {
        el.tabIndex = -1;
        el.addEventListener("blur", () => el.removeAttribute("tabindex"), { once: true });
      }
      el.focus({ preventScroll: true });
    };
    const reveal = (state: RavenScene) => {
      if (state.section === shown) return;
      const old = panels.find((el) => el.id === shown);
      const next = panels[sections.indexOf(state.section)];
      const stranded = old?.contains(document.activeElement);
      shown = state.section;
      rail.dataset.stageSection = shown;
      next.inert = false;
      if (stranded && !document.querySelector("dialog[open]")) focus(next);
      for (const el of panels) el.inert = el !== next;
    };
    const paint = () => {
      frame = 0;
      if (!enabled) return;
      const pos = clamp((window.scrollY - origin) / room, travel);
      const detail = sceneAt(pos, rail.getBoundingClientRect().bottom > getHeader());
      reveal(detail);
      sticky.style.setProperty("--raven-hs", between(pos, .38, serviceArrival).toFixed(4));
      sticky.style.setProperty("--raven-sw", between(pos, workDeparture, workArrival).toFixed(4));
      sticky.style.setProperty("--raven-work-open", between(pos, 1.9, workArrival + .09).toFixed(4));
      sticky.toggleAttribute("data-work-unfolded", pos >= 2.28);
      emit(detail);
    };
    const requestPaint = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const disable = (preserve = true) => {
      if (!enabled) return;
      const oldSection = shown;
      const section = panels.find(el => el.id === oldSection);
      const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const below = rail.getBoundingClientRect().bottom <= getHeader();
      const oldBottom = absolute(rail) + rail.offsetHeight;
      const scroll = window.scrollY;
      enabled = false;
      shown = undefined;
      delete rail.dataset.stageActive;
      delete rail.dataset.stageSection;
      sticky.removeAttribute("data-work-unfolded");
      rail.style.removeProperty("--raven-travel");
      for (const p of ["--raven-hs", "--raven-sw", "--raven-work-open"]) sticky.style.removeProperty(p);
      for (const el of panels) el.inert = false;
      if (preserve) {
        const top = below ? scroll + absolute(rail) + rail.offsetHeight - oldBottom :
          section && focused && section.contains(focused) && focused !== section ? absolute(focused) - getHeader() - 20 :
          section ? normalTarget(section) : scroll;
        window.scrollTo({ top, behavior: "instant" });
      }
      emit(sceneAt(oldSection ? stops[oldSection] : 0, false));
    };
    const recalc = () => {
      room = sticky.clientHeight;
      origin = Math.max(0, absolute(rail) - getHeader());
      rail.style.setProperty("--raven-travel", (travel * room).toFixed(3) + "px");
    };
    const enoughRoom = () => {
      const top = sticky.getBoundingClientRect().top;
      return [".hero__copy", ".catalog", ".work__cards", ".work__below"].every(selector => {
        const box = rail.querySelector<HTMLElement>(selector);
        if (!box) return true;
        const rect = box.getBoundingClientRect();
        return rect.bottom <= top + room + 1 && rect.top >= top - 1;
      });
    };
    const targetFor = (el: HTMLElement) =>
      enabled && isSection(el.id) ? origin + stops[el.id] * room : normalTarget(el);
    const settle = (expire = false) => {
      const el = pendingFocus;
      if (!el) return;
      const arrived = Math.abs(window.scrollY - Math.min(targetFor(el), root.scrollHeight - innerHeight)) < 4;
      // A prior instant navigation can emit a stale scrollend during a new smooth navigation.
      if (!arrived && !expire) return;
      window.clearTimeout(settleTimer);
      settleTimer = 0;
      pendingFocus = null;
      if (arrived) {
        if (enabled) paint();
        focus(el);
      }
    };
    const onScrollEnd = () => settle();
    const go = (el: HTMLElement, smooth: boolean, moveFocus: boolean) => {
      pendingFocus = moveFocus ? el : null;
      window.clearTimeout(settleTimer);
      const target = targetFor(el);
      window.scrollTo({ top: target, behavior: smooth && !reduced.matches ? "smooth" : "instant" });
      if (smooth && !reduced.matches && Math.abs(window.scrollY - target) > 4) {
        settleTimer = window.setTimeout(() => settle(true), 1500);
      } else settle();
    };
    const check = () => {
      if (!desktop.matches || !(pointer.matches || (hybrid.matches && mouseSeen)) || reduced.matches ||
          root.dataset.ravenMediaReady !== "true" || root.dataset.ravenMotionPaused === "true" || workMore?.open) {
        disable();
        return;
      }
      if (enabled) {
        const position = (window.scrollY - origin) / room;
        recalc();
        if (!enoughRoom()) { fitFailed = true; disable(); }
        else {
          if (position > 0 && position <= travel) window.scrollTo({ top: origin + position * room, behavior: "instant" });
          requestPaint();
        }
        return;
      }
      if (fitFailed) return;
      const id = decodeHash(location.hash);
      const explicit = isSection(id) ? panels[sections.indexOf(id)] : null;
      // Never replace normal flow while someone is reading it below Hero.
      if (window.scrollY > 4 && (!explicit || Math.abs(window.scrollY - normalTarget(explicit)) > 4)) return;
      const focused = document.activeElement;
      const start = panels.find(panel => panel.contains(focused)) ?? explicit ?? panels[0];
      enabled = true;
      rail.dataset.stageActive = "true";
      recalc();
      if (!enoughRoom()) {
        fitFailed = true;
        disable(false);
        go(start, false, false);
        return;
      }
      if (!explicit && document.activeElement instanceof HTMLElement &&
          document.activeElement.closest("dialog[open]")) { disable(false); return; }
      go(start, false, false);
      paint();
    };
    const retry = () => { fitFailed = false; check(); };
    const onScroll = () => {
      if (enabled) requestPaint();
      else if (window.scrollY <= 4) check();
    };
    const onPointer = (ev: PointerEvent) => {
      if (ev.pointerType === "mouse" && !mouseSeen) { mouseSeen = true; check(); }
    };
    const hash = () => {
      if (!enabled) return;
      const id = decodeHash(location.hash);
      if (!id) { window.scrollTo({ top: origin, behavior: "instant" }); return; }
      const el = document.getElementById(id);
      if (el) go(el, false, false);
    };
    const click = (ev: MouseEvent) => {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey ||
          !(ev.target instanceof Element)) return;
      const link = ev.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || link.target || link.hasAttribute("download")) return;
      const id = decodeHash(link.hash);
      if (!enabled || !id || (!isSection(id) && !["reviews", "process", "estimate", "faq", "contact", "main"].includes(id))) return;
      const el = document.getElementById(id);
      if (!el) return;
      ev.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, "", link.hash);
      go(el, id !== "main", true);
    };
    const controls = (el: HTMLElement) =>
      Array.from(el.querySelectorAll<HTMLElement>(focusable)).filter(child => child.getClientRects().length);
    const keydown = (ev: KeyboardEvent) => {
      if (!enabled || ev.key !== "Tab" || ev.defaultPrevented || document.querySelector("dialog[open]")) return;
      const index = shown ? sections.indexOf(shown) : 0;
      const current = panels[index];
      const target = panels[index + (ev.shiftKey ? -1 : 1)];
      if (!target || !current.contains(document.activeElement)) return;
      const items = controls(current);
      const boundary = ev.shiftKey ? items[0] : items.at(-1);
      if ((boundary ?? current) !== document.activeElement && !(ev.shiftKey && current === document.activeElement)) return;
      ev.preventDefault();
      go(target, false, false);
      paint();
      const next = controls(target);
      focus((ev.shiftKey ? next.at(-1) : next[0]) ?? target);
    };

    const fitObserver = new ResizeObserver(() => {
      if (enabled && !enoughRoom()) { fitFailed = true; disable(); }
    });
    for (const el of rail.querySelectorAll(".catalog, .work__below, .hero__copy")) fitObserver.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("resize", retry);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("raven:media-ready", retry);
    window.addEventListener("raven:motion-pause", retry);
    window.addEventListener("hashchange", hash);
    window.addEventListener("popstate", hash);
    document.addEventListener("click", click);
    document.addEventListener("keydown", keydown);
    workMore?.addEventListener("toggle", retry);
    for (const mq of [desktop, pointer, hybrid, reduced]) mq.addEventListener("change", retry);
    if (root.dataset.ravenMediaReady === "true") check();
    else emit(sceneAt(0, false));
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      fitObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("resize", retry);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("raven:media-ready", retry);
      window.removeEventListener("raven:motion-pause", retry);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("popstate", hash);
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", keydown);
      workMore?.removeEventListener("toggle", retry);
      for (const mq of [desktop, pointer, hybrid, reduced]) mq.removeEventListener("change", retry);
      disable(false);
    };
  }, []);

  return <div className="raven-rail" ref={railRef}>
    <div className="raven-sticky" ref={stickyRef}>
      <div className="raven-stage-field" aria-hidden="true"/>
      {children}
      {actor && <div className="raven-stage-actor" aria-hidden="true">{actor}</div>}
    </div>
  </div>;
}
