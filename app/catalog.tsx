"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { availableCollection, pageWindow } from "./collections";
import type { Category } from "./data";
import { Icon } from "./icons";
import { useInquiry } from "./inquiry";

const capacity = 4;
function Chevron() {
  return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 12.5 10 7l5.5 5.5"/></svg>;
}
export function Catalog({ records, examples }: { records: readonly Category[]; examples: readonly Category[] }) {
  const all=availableCollection(records,examples,capacity);
  const [page,setPage]=useState(0);
  const { current,pages,items }=pageWindow(all,page,capacity);
  const open=useInquiry(), choicesId=useId(), first=useRef<HTMLButtonElement>(null), focusAfter=useRef(false);
  useLayoutEffect(()=>{if(focusAfter.current){focusAfter.current=false;first.current?.focus({preventScroll:true});}},[current]);
  function move(delta:number,keyboard:boolean){
    const next=Math.max(0,Math.min(pages-1,current+delta));
    if(next!==current){focusAfter.current=keyboard;setPage(next);}
  }
  return <div className="catalog" data-collection="service-categories" data-count={all.length} data-page={current+1}>
    {pages>1&&<button type="button" className="catalog__step" data-direction="previous" aria-controls={choicesId} aria-label="Предыдущие направления" disabled={current===0} onClick={(event)=>move(-1,event.detail===0)}><Chevron/></button>}
    <div className="catalog__choices" id={choicesId}>{items.map((group,i)=>{
      const demo=group.status==="illustrative";
      return <button type="button" className="category" aria-haspopup="dialog" aria-controls="inquiry-drawer" key={group.id} data-category={group.id} data-leading={i===0} ref={i===0?first:undefined}
        onClick={(event)=>open(event.currentTarget,demo?{workTitle:group.label}:{categoryId:group.id})}>
        <Icon name={group.icon} className="category__icon"/>
        <span className="category__text"><strong>{group.label}</strong><small>{group.detail}{demo?" · Демо":""}</small></span>
        <span className="a11y">Выбрать услугу</span>
        <Icon name="chevron" className="category__next"/>
      </button>;
    })}</div>
    {pages>1&&<button type="button" className="catalog__step" data-direction="next" aria-controls={choicesId} aria-label="Следующие направления" disabled={current===pages-1} onClick={(event)=>move(1,event.detail===0)}><Chevron/></button>}
    {pages>1&&<span className="a11y" role="status">Направления {current*capacity+1}–{Math.min((current+1)*capacity,all.length)} из {all.length}</span>}
  </div>;
}
