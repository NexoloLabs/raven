import { Art } from "./art";
import { availableCollection } from "./collections";
import { demoNote } from "./data";
import type { Review, Work } from "./data";
import { Icon } from "./icons";

function CaseCard({ record, position }: { record: Work; position?: number }) {
  return <article className={"case-card" + (position !== undefined ? " case-card--" + position : "")} data-record={record.id} data-status={record.status} aria-label={record.title}>
    <div className="case-card__chrome" aria-hidden="true"><i/><i/><i/></div>
    <div className="case-card__face">
      <Art name={record.art} className="case-card__art" sizes="(max-width: 760px) 64vw, 32vw"/>
      <div className="case-card__copy">
        <h3>{record.title}</h3>
        <p>{record.summary}</p>
        {record.status==="illustrative" && <span className="case-mark">Демо</span>}
      </div>
    </div>
  </article>;
}
export function WorkScene({ records, examples }: { records:readonly Work[];examples:readonly Work[] }) {
  const all=availableCollection(records,examples,3);
  return <section className="scene work" id="work" aria-labelledby="work-title" data-scene="work" data-collection="work" data-count={all.length}>
    <div className="frame work__stage">
      <h2 className="a11y" id="work-title">Примеры работ</h2>
      <Art name="type-work" className="work__title" sizes="(max-width: 760px) 80vw, 65vw"/>
      <div className="work__cards">
        {all.slice(0,3).map((record,index)=><CaseCard key={record.id} record={record} position={index}/>)}
      </div>
      <div className="work__panda" data-layer="open-paws-panda"><Art name="work-panda" className="work__panda-image" sizes="(max-width: 760px) 71vw, 49vw"/></div>
    </div>
    <div className="frame work__below">
      {all.length>3 && <details className="all-records"><summary>Все примеры<Icon name="chevron"/></summary>
        <div className="work__more">{all.slice(3).map((record)=><CaseCard key={record.id} record={record}/>)}</div>
      </details>}
      {all.some((r)=>r.status==="illustrative")&&<p className="disclosure">{demoNote.work}</p>}
    </div>
  </section>;
}
function ReviewCard({record}:{record:Review}) {
  return <figure className="review-card" data-record={record.id} data-status={record.status}>
    <Icon name="quote" className="review-card__quote"/>
    <blockquote>{record.quote}</blockquote>
    <figcaption>{record.status==="illustrative" ? "Вымышленный пример" : record.attribution}</figcaption>
  </figure>;
}
export function Reviews({ records, examples }: { records:readonly Review[];examples:readonly Review[] }) {
  const all=availableCollection(records,examples,3);
  return <section className="scene reviews" id="reviews" aria-labelledby="reviews-title" data-scene="reviews" data-collection="reviews" data-count={all.length}>
    <div className="frame">
      <div className="reviews__head">
        <h2 className="a11y" id="reviews-title">Отзывы</h2>
        <Art name="type-reviews" className="reviews__title" sizes="(max-width: 760px) 63vw, 39vw"/>
        <p>{all.some(r=>r.status==="illustrative") ? "Демонстрационные образцы отзывов." : "Отзывы о работе агентства."}</p>
      </div>
      <div className="reviews__grid">{all.slice(0,3).map((record)=><ReviewCard key={record.id} record={record}/>)}</div>
      {all.length>3 && <details className="all-records"><summary>Все отзывы<Icon name="chevron"/></summary>
        <div className="reviews__grid">{all.slice(3).map((record)=><ReviewCard key={record.id} record={record}/>)}</div>
      </details>}
      {all.some((r)=>r.status==="illustrative")&&<p className="disclosure">{demoNote.reviews}</p>}
    </div>
  </section>;
}
