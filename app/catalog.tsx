"use client";

import { useState } from "react";
import { availableCollection, pageWindow } from "./collections";
import { demoNote } from "./data";
import type { Category } from "./data";
import { Icon } from "./icons";
import { InquiryTrigger } from "./inquiry";

export function Catalog({ records, examples }: { records: readonly Category[]; examples: readonly Category[] }) {
  const all = availableCollection(records, examples, 4);
  const [page, setPage] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const { current, pages, items } = pageWindow(all, page, 4);
  const selected = items.find((item) => item.id === chosen) ?? items[0];
  const move = (offset: number) => {
    const next = Math.min(pages - 1, Math.max(current + offset, 0));
    if (next !== current) {setChosen(null);setPage(next);}
  };
  return <div className="catalog" data-collection="service-categories" data-count={all.length}>
    <div className="catalog__choices">
      {items.map((group) => <button
        type="button" className="category" aria-pressed={selected?.id === group.id} aria-controls="service-detail"
        key={group.id} data-category={group.id} onClick={() => setChosen(group.id)}>
        <Icon name={group.icon} className="category__icon"/>
        <span className="category__text"><strong>{group.label}</strong><small>{group.detail}{group.status==="illustrative" ? " · Демо" : ""}</small></span>
      </button>)}
    </div>
    {pages > 1 && <div className="catalog__nav" aria-label="Наборы направлений">
      <button type="button" className="icon-button back-arrow" aria-label="Предыдущие направления" onClick={() => move(-1)} disabled={current === 0}><Icon name="arrow"/></button>
      <span className="catalog__count" aria-live="polite">Набор {current + 1} из {pages}</span>
      <button type="button" className="icon-button" aria-label="Следующие направления" onClick={() => move(1)} disabled={current === pages-1}><Icon name="arrow"/></button>
    </div>}
    {selected && <div id="service-detail" className="service-detail">
      <h3>{selected.label}</h3>
      <ul className="service-items">
        {selected.items.map((service) => <li key={service.id}>
          <InquiryTrigger className="text-link service-link" intent={selected.status==="verified" ? {serviceId:service.id} : {workTitle:service.name}}>
            {service.name}
          </InquiryTrigger>
        </li>)}
      </ul>
      <p className="service-detail__help">Выбор услуги откроет обсуждение проекта.</p>
    </div>}
    {all.length > 0 && <details className="all-services">
      <summary>Все услуги <Icon name="chevron"/></summary>
      <div className="all-services__groups">{all.map((group) => <div key={group.id}>
        <h3>{group.label}{group.status==="illustrative" && <small> · Демо</small>}</h3>
        <ul className="service-items">
          {group.items.map((service) => <li key={service.id}><InquiryTrigger className="text-link service-link" intent={group.status==="verified" ? {serviceId:service.id} : {workTitle:service.name}}>{service.name}</InquiryTrigger></li>)}
        </ul>
      </div>)}</div>
    </details>}
    {all.some((g) => g.status === "illustrative") && <p className="disclosure">{demoNote.services}</p>}
  </div>;
}
