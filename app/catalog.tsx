"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { availableCollection, cyclicWindow, ringIndex } from "./collections";
import type { Category } from "./data";
import { Icon } from "./icons";
import { useInquiry } from "./inquiry";

const capacity = 4;
const regularDwell = 7_000;
const manualDwell = 14_000;
type Turn = { batch: number; from: number | null; direction: number; manual: boolean };
type Scene = { active: boolean; section: string; transition: string | null };

function Chevron() {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 12.5 10 7l5.5 5.5"/></svg>;
}

function CardParts({ group }: { group: Category }) {
  return <>
    <Icon name={group.icon} className="category__icon"/>
    <span className="category__text"><strong>{group.label}</strong><small>{group.detail}{group.status === "illustrative" ? " · Демо" : ""}</small></span>
    <Icon name="chevron" className="category__next"/>
  </>;
}

export function Catalog({ records, examples }: { records: readonly Category[]; examples: readonly Category[] }) {
  const all = availableCollection(records, examples, capacity);
  const batchCount = Math.ceil(all.length / capacity);
  const [turn, setTurn] = useState<Turn>({ batch: 0, from: null, direction: 1, manual: false });
  const { start, items } = cyclicWindow(all, ringIndex(turn.batch, batchCount) * capacity, capacity);
  const open = useInquiry(), choicesId = useId();
  const root = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const timerRef = useRef<{ manual: () => void } | null>(null);
  const canBrowse = batchCount > 1;
  const end = start + items.length;
  const range = end <= all.length ? `${start + 1}–${end}` : `${start + 1}–${all.length} и 1–${end - all.length}`;

  useEffect(() => {
    const catalog = root.current, region = choices.current;
    if (!canBrowse || !catalog || !region) return;
    const html = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const wrapper = catalog.closest("[data-raven-stage],[data-stage-active]");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inside = false;
    let hover = false;
    let afterManual = 0;
    let stage: Scene | undefined;
    const clear = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const stableServices = () => stage?.active && stage.section === "services" && stage.transition === null;
    const eligible = () => {
      const pinned = stage?.active || wrapper?.getAttribute("data-stage-active") === "true" ||
        Boolean(catalog.closest("[data-stage-active=true]"));
      return (pinned ? stableServices() : inside) && !document.hidden && !hover &&
        !catalog.contains(document.activeElement) && !reduced.matches &&
        html.dataset.ravenMotionPaused !== "true" && html.dataset.ravenDialog !== "true";
    };
    const update = () => {
      if (!eligible()) { clear(); return; }
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (!eligible()) return;
        setTurn(old => ({ batch: ringIndex(old.batch + 1, batchCount), from: old.batch, direction: 1, manual: false }));
        afterManual = Math.max(0, afterManual - 1);
        update();
      }, afterManual > 0 ? manualDwell : regularDwell);
    };
    timerRef.current = { manual: () => { afterManual = 2; clear(); update(); } };
    const observer = new IntersectionObserver(([entry]) => {
      inside = entry.isIntersecting && entry.intersectionRatio >= .62;
      update();
    }, { threshold: [0, .62], rootMargin: "-60px 0px 0px 0px" });
    observer.observe(region);
    const scene = (event: Event) => {
      stage = (event as CustomEvent<Scene>).detail;
      update();
    };
    const enter = (event: PointerEvent) => { if (event.pointerType === "mouse") { hover = true; update(); } };
    const leave = (event: PointerEvent) => { if (event.pointerType === "mouse") { hover = false; update(); } };
    const exit = (event: FocusEvent) => {
      if (!catalog.contains(event.relatedTarget as Node | null)) queueMicrotask(update);
    };
    window.addEventListener("raven:scene", scene);
    catalog.addEventListener("pointerenter", enter);
    catalog.addEventListener("pointerleave", leave);
    catalog.addEventListener("focusin", update);
    catalog.addEventListener("focusout", exit);
    document.addEventListener("visibilitychange", update);
    document.addEventListener("raven:motion-pause", update);
    document.addEventListener("raven:dialog", update);
    reduced.addEventListener("change", update);
    return () => {
      inside = false;
      stage = undefined;
      clear();
      timerRef.current = null;
      observer.disconnect();
      window.removeEventListener("raven:scene", scene);
      catalog.removeEventListener("pointerenter", enter);
      catalog.removeEventListener("pointerleave", leave);
      catalog.removeEventListener("focusin", update);
      catalog.removeEventListener("focusout", exit);
      document.removeEventListener("visibilitychange", update);
      document.removeEventListener("raven:motion-pause", update);
      document.removeEventListener("raven:dialog", update);
      reduced.removeEventListener("change", update);
    };
  }, [canBrowse, batchCount]);

  function move(direction: number) {
    timerRef.current?.manual();
    setTurn(old => ({ batch: ringIndex(old.batch + direction, batchCount), from: old.batch, direction, manual: true }));
  }

  useLayoutEffect(() => {
    const region = choices.current;
    const ghost = region?.querySelector<HTMLElement>(".catalog__ghost");
    if (!region || !ghost) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !region.animate) { ghost.style.visibility = "hidden"; return; }
    const distance = matchMedia("(pointer: coarse)").matches ? 12 : 23;
    const slide = (offset: number) => `translateY(${offset}px)`;
    const shift = distance * turn.direction;
    const spec = { duration: 230, easing: "cubic-bezier(.22,.61,.36,1)", fill: "none" } as const;
    const outgoing = ghost.animate([
      { transform: slide(0), opacity: .82 }, { transform: slide(-shift), opacity: 0 },
    ], spec);
    const live = [...region.querySelectorAll<HTMLElement>(":scope > button.category")];
    const animations = [outgoing, ...live.map(card => card.animate([
      { transform: slide(shift), clipPath: "inset(0 0 0 0 round 14px)", opacity: .64 },
      { transform: slide(0), opacity: 1 },
    ], spec))];
    outgoing.onfinish = () => { ghost.style.visibility = "hidden"; };
    const completeImmediately = () => {
      ghost.style.visibility = "hidden";
      animations.forEach(animation => animation.cancel());
    };
    const onPreference = () => { if (reduce.matches) completeImmediately(); };
    reduce.addEventListener("change", onPreference);
    return () => { reduce.removeEventListener("change", onPreference); completeImmediately(); };
  }, [turn]);

  const previous = turn.from === null ? [] : cyclicWindow(all, turn.from * capacity, capacity).items;
  return <div ref={root} className="catalog" data-collection="service-categories" data-count={all.length} data-start={start}>
    {canBrowse && <button type="button" className="catalog__step" data-direction="previous" aria-controls={choicesId} aria-label="Предыдущие направления" onClick={() => move(-1)}><Chevron/></button>}
    <div ref={choices} className="catalog__choices" id={choicesId}>
      <div className="catalog__measure" aria-hidden="true" inert>{all.map(group =>
        <div className="category" key={group.id}><CardParts group={group}/></div>)}</div>
      {items.map((group, i) => {
        const demo = group.status === "illustrative";
        return <button type="button" className="category" aria-haspopup="dialog" aria-controls="inquiry-drawer" key={group.id}
          style={{ gridRow: i + 1, gridColumn: 1 }} data-category={group.id} data-order={i % 2} data-leading={i === 0}
          onClick={event => open(event.currentTarget, demo ? { workTitle: group.label } : { categoryId: group.id })}>
          <CardParts group={group}/><span className="a11y">Выбрать услугу</span>
        </button>;
      })}
      {previous.length > 0 && <div key={`${turn.batch}-${turn.from}-${turn.direction}`} className="catalog__ghost" aria-hidden="true" inert>
        {previous.map((group, i) => <div className="category" data-order={i % 2} data-leading={i === 0} key={group.id}><CardParts group={group}/></div>)}
      </div>}
    </div>
    {canBrowse && <button type="button" className="catalog__step" data-direction="next" aria-controls={choicesId} aria-label="Следующие направления" onClick={() => move(1)}><Chevron/></button>}
    {canBrowse && <span className="a11y" role="status" aria-atomic="true">{turn.manual ? `Направления ${range} из ${all.length}` : ""}</span>}
  </div>;
}
