import { Art, Ribbon, WirePane } from "./art";
import { Header, Wordmark } from "./header";
import { InquiryProvider, InquiryTrigger } from "./inquiry";
import { Icon } from "./icons";
import { MotionStage } from "./motion/stage";
import { WorldMotion } from "./motion/world";
import { RavenReadiness, RavenMotionPause } from "./motion/readiness";
import { Catalog } from "./catalog";
import { Reviews, WorkScene } from "./proof";
import { estimateFactors, faq, navigation, org, reviewFixtures, reviewRecords, serviceCategories, serviceFixtures, stages, workFixtures, workRecords } from "./data";

function Hero() {
  return <section id="top" className="scene hero" aria-labelledby="hero-title" data-scene="hero">
    <Ribbon scene="hero"/>
    <div className="hero__canvas">
      <Art name="type-digital" className="hero__digital" sizes="(max-width: 760px) 72vw, 66vw" eager/>
      <Art name="type-agency" className="hero__agency" sizes="(max-width: 760px) 68vw, 61vw" eager/>
      <div className="hero__mascot" data-object="hero-body">
        <div className="hero__assembly">
        <Art name="hero-shadow" className="pose-layer pose-shadow" sizes="(max-width: 760px) 74vw, 44vw" eager/>
        <Art name="hero-panda" className="pose-layer pose-subject" sizes="(max-width: 760px) 62vw, 55vw" priority/>
        <Art name="hero-contact" className="pose-layer pose-contact" sizes="(max-width: 760px) 56vw, 32vw" eager/>
        <Art name="hero-laptop" className="pose-layer pose-device" sizes="(max-width: 760px) 56vw, 32vw" eager/>
        <Art name="hero-grip" className="pose-layer pose-grip" sizes="(max-width: 760px) 50vw, 31vw" eager/>
        </div>
      </div>
      <div className="hero__copy">
        <h1 className="a11y" id="hero-title">{org.title}</h1>
        <Art name="type-h1" className="hero__h1" sizes="(max-width: 760px) 86vw, 45vw" eager/>
        <div className="hero__actions">
          <InquiryTrigger id="hero-action"/>
          <a className="button button--outline" href="#work">{org.examplesLabel}</a>
        </div>
        <ul className="hero__features" aria-label="Направления">
          <li><Icon name="bolt"/>Дизайн</li>
          <li><Icon name="code"/>Разработка</li>
          <li><Icon name="layers"/>Автоматизация</li>
        </ul>
      </div>
    </div>
  </section>;
}

function Services() {
  return <section id="services" className="scene scene-fit services" aria-labelledby="services-title" data-scene="services">
    <Ribbon scene="services"/>
    <div className="frame services__stage">
      <h2 id="services-title" className="a11y">Наши услуги</h2>
      <Art name="type-services" className="services__title" sizes="(max-width: 760px) 89vw, 66vw"/>
      <div className="services__art">
        <WirePane/>
        <div className="services__pose" data-object="service-panda">
          <Art name="service-shadow" className="pose-layer pose-shadow" sizes="(max-width: 760px) 55vw, 48vw"/>
          <Art name="service-panda" className="pose-layer pose-subject" sizes="(max-width: 760px) 54vw, 50vw"/>
        </div>
      </div>
      <Catalog records={serviceCategories} examples={serviceFixtures}/>
    </div>
  </section>;
}

function Process() {
  return <section id="process" className="scene process" aria-labelledby="process-title" data-scene="process">
    <div className="frame process__body">
      <h2 className="a11y" id="process-title">Как мы работаем</h2>
      <Art name="type-process" className="process__title" sizes="(max-width: 760px) 74vw, 36vw"/>
      <ol className="process__steps">
        {stages.map((s,i)=><li className="process-step" key={s.label}><div data-tone={i%2===0?"mint":"lime"} className="process-step__glyph"><Icon name={s.icon}/></div><strong>{s.label}</strong><span>{s.detail}</span></li>)}
      </ol>
    </div>
  </section>;
}

function Estimate() {
  return <section id="estimate" className="scene scene-fit estimate" aria-labelledby="estimate-title" data-scene="estimate">
    <div className="frame estimate__body">
      <div className="estimate__intro">
        <h2 className="quiet-title" id="estimate-title">Стоимость<br/>{" "}и сроки</h2>
        <p>Оценка зависит от того, что должно работать в первой версии и с чем её нужно связать.</p>
      </div>
      <ol className="estimate__factors">
        {estimateFactors.map(([title, detail], i)=><li key={title}><span className="factor-index" aria-hidden="true">{String(i+1).padStart(2,"0")}</span><div><h3>{title}</h3><p>{detail}</p></div></li>)}
      </ol>
      <div className="estimate__pose" data-object="thinking-panda">
        <Art name="thinking-shadow" className="pose-layer pose-shadow" sizes="(max-width: 760px) 45vw, 27vw"/>
        <Art name="thinking-panda" className="pose-layer pose-subject" sizes="(max-width: 760px) 45vw, 27vw"/>
      </div>
    </div>
  </section>;
}

function FAQ() {
  return <section id="faq" className="scene scene-fit faq" aria-labelledby="faq-title" data-scene="faq">
    <div className="frame faq__body">
      <h2 className="quiet-title" id="faq-title">Частые<br/>{" "}вопросы</h2>
      <div className="faq__items">
        {faq.map((f)=><details key={f.id} data-record={f.id}><summary>{f.question}<Icon name="chevron"/></summary><p>{f.answer}</p></details>)}
      </div>
    </div>
  </section>;
}

function Contact() {
  return <section id="contact" className="scene contact" aria-labelledby="contact-title" data-scene="contact">
    <div className="frame contact__body">
      <h2 className="a11y" id="contact-title">Расскажите о проекте</h2>
      <Art name="type-cta" className="contact__title" sizes="(max-width: 760px) 88vw, 61vw"/>
      <div className="contact__action">
        <p>Коротко опишите задачу. Если план уже есть, укажите, что важно согласовать первым.</p>
        <InquiryTrigger/>
        {org.publicContact && <a className="text-link" href={org.publicContact.href}>{org.publicContact.label}</a>}
      </div>
    </div>
    <Ribbon scene="cta"/>
  </section>;
}

function Footer() {
  return <footer className="footer" data-scene="footer">
    <div className="frame footer__inner">
      <div className="footer__identity"><Wordmark/><span>{org.type}</span><RavenMotionPause/></div>
      <nav aria-label="Разделы в подвале">{navigation.filter(([id])=>id==="services"||id==="work"||id==="contact").map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}</nav>
      <InquiryTrigger className="button button--outline footer__action">Связаться</InquiryTrigger>
    </div>
  </footer>;
}
export default function Home() {
  return <InquiryProvider>
    <RavenReadiness/>
    <WorldMotion/>
    <a className="skip" href="#main">К основному содержанию</a>
    <Header/>
    <main id="main" tabIndex={-1}>
      <MotionStage>
        <Hero/>
        <Services/>
        <WorkScene records={workRecords} examples={workFixtures}/>
      </MotionStage>
      <div className="scene scene-fit proof-screen" data-scene-group="reviews-process">
        <Reviews records={reviewRecords} examples={reviewFixtures}/>
        <Process/>
      </div>
      <Estimate/>
      <FAQ/>
      <Contact/>
    </main>
    <Footer/>
  </InquiryProvider>;
}
