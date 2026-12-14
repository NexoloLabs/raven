"use client";

import { useId, useState } from "react";
import { availableCollection, cyclicWindow, ringIndex } from "./collections";
import type { Category } from "./data";
import { Icon } from "./icons";
import { useInquiry } from "./inquiry";

const capacity = 4;
function Chevron() {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 12.5 10 7l5.5 5.5"/></svg>;
}
export function Catalog({ records, examples }: { records: readonly Category[]; examples: readonly Category[] }) {
  const all=availableCollection(records,examples,capacity);
  const [index, setIndex] = useState(0);
  const { start, items } = cyclicWindow(all, index, capacity);
  const open = useInquiry(), choicesId = useId();
  const canBrowse = all.length > capacity;
  const end = start + items.length;
  const range = end <= all.length ? `${start + 1}–${end}` : `${start + 1}–${all.length} и 1–${end - all.length}`;
  function move(delta: number) {
    setIndex(previous => ringIndex(previous + delta, all.length));
  }
  return <div className="catalog" data-collection="service-categories" data-count={all.length} data-start={start}>
    {canBrowse && <button type="button" className="catalog__step" data-direction="previous" aria-controls={choicesId} aria-label="Предыдущие направления" onClick={() => move(-1)}><Chevron/></button>}
    <div className="catalog__choices" id={choicesId}>{items.map((group,i)=>{
      const demo=group.status==="illustrative";
      return <button type="button" className="category" aria-haspopup="dialog" aria-controls="inquiry-drawer" key={group.id} data-category={group.id} data-leading={i===0}
        onClick={(event)=>open(event.currentTarget,demo?{workTitle:group.label}:{categoryId:group.id})}>
        <Icon name={group.icon} className="category__icon"/>
        <span className="category__text"><strong>{group.label}</strong><small>{group.detail}{demo?" · Демо":""}</small></span>
        <span className="a11y">Выбрать услугу</span>
        <Icon name="chevron" className="category__next"/>
      </button>;
    })}</div>
    {canBrowse && <button type="button" className="catalog__step" data-direction="next" aria-controls={choicesId} aria-label="Следующие направления" onClick={() => move(1)}><Chevron/></button>}
    {canBrowse && <span className="a11y" role="status" aria-atomic="true">Направления {range} из {all.length}</span>}
  </div>;
}
