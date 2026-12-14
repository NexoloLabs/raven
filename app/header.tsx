"use client";

import { useEffect, useRef, useState } from "react";
import { navigation, org } from "./data";
import { Icon } from "./icons";
import { InquiryTrigger } from "./inquiry";

export function Wordmark({ onClick }: { onClick?: () => void }) {
  return <a className="wordmark" href="#top" aria-label={org.name + " — начало страницы"} onClick={onClick}>
    <span>{org.namePrimary}</span>{" "}<span>{org.nameAccent}</span>
  </a>;
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const setState = () => setScrolled((old) => old ? window.scrollY > 26 : window.scrollY > 42);
    setState();
    window.addEventListener("scroll", setState, {passive:true});
    const mq = window.matchMedia("(min-width: 761px)");
    const clearMobile = () => { if (mq.matches) setMenu(false); };
    mq.addEventListener("change", clearMobile);
    return () => { window.removeEventListener("scroll", setState); mq.removeEventListener("change", clearMobile); };
  },[]);
  useEffect(() => {
    if (!menu) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenu(false); trigger.current?.focus({preventScroll:true}); }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  },[menu]);
  return <header className="site-header" data-scrolled={scrolled} data-menu-open={menu}>
    <div className="site-header__inner">
      <Wordmark onClick={() => setMenu(false)} />
      <nav className="site-nav" aria-label="Основное меню">
        {navigation.map(([id,label]) => <a key={id} href={"#" + id}>{label}</a>)}
      </nav>
      <InquiryTrigger className="button button--lime header-action" />
      <button ref={trigger} type="button" aria-expanded={menu} aria-controls="mobile-menu" aria-label={menu ? "Закрыть меню" : "Открыть меню"} className="icon-button menu-button" onClick={() => setMenu(!menu)}>
        <Icon name={menu ? "close" : "menu"} />
      </button>
    </div>
    <nav id="mobile-menu" className="mobile-nav" aria-label="Мобильное меню" hidden={!menu}>
      {navigation.map(([id,label]) => <a key={id} href={"#" + id} onClick={() => setMenu(false)}>{label}<Icon name="arrow"/></a>)}
    </nav>
  </header>;
}
