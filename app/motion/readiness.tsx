"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const critical = ["type-digital", "type-agency", "hero-shadow", "hero-panda", "hero-contact", "hero-laptop", "hero-grip", "type-h1"] as const;
type Status = "pending" | "ready" | "failed";
type State = "ready" | "fallback" | "skipped";
const failOpenAfter = 3_200;

function waitForImage(img: HTMLImageElement, signal: AbortSignal): Promise<void> {
  const loaded = () => img.naturalWidth > 0;
  if (typeof img.decode === "function") return img.decode().then(() => {
    if (!loaded()) throw new Error("Image not decoded");
  });
  return new Promise((resolve, reject) => {
    const verify = () => loaded() ? resolve() : reject(new Error("Image not loaded"));
    if (img.complete) { verify(); return; }
    img.addEventListener("load", verify, { once: true, signal });
    img.addEventListener("error", () => reject(new Error("Image error")), { once: true, signal });
  });
}

export function RavenReadiness() {
  const status = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    const live = status.current;
    const assets: Record<string, Status> = Object.fromEntries([...critical, "mark"].map(key => [key, "pending"]));
    let font: Status = "pending";
    let hydrated = true;
    let done = false;
    let threshold = 0;
    let firstPaint = 0;
    const abort = new AbortController();
    const hero = document.getElementById("top");
    const pictures = new Map<string, HTMLImageElement>();
    const hide = () => {
      delete root.dataset.ravenStartup;
      if (live) live.textContent = "";
    };
    const away = () => (location.hash !== "" && location.hash !== "#top") || window.scrollY > 12;
    const finish = (state: State, reason: "initial-assets" | "asset-failure" | "deadline" | "navigation") => {
      if (done || !hydrated) return;
      done = true;
      cancelAnimationFrame(firstPaint);
      clearTimeout(threshold);
      hide();
      abort.abort();
      if (state === "fallback") {
        // Only remove layers known unusable; timed-out decorative layers can
        // still paint later. The offer's real text replaces unavailable art.
        for (const [key, image] of pictures) {
          if (assets[key] === "failed") image.dataset.ravenMissing = "true";
        }
        if (assets["type-h1"] !== "ready") {
          pictures.get("type-h1")?.setAttribute("data-raven-missing", "true");
          root.dataset.ravenCopyFallback = "true";
        }
      }
      root.dataset.ravenHeroReady = state;
      document.dispatchEvent(new CustomEvent("raven:hero-ready", {
        bubbles: true,
        detail: { state, reason, assets: { ...assets }, font, scope: "initial-static-hero" },
      }));
    };
    if (away() || !hero) {
      finish("skipped", "navigation");
      return;
    }
    const check = () => {
      if (done || !hydrated || font === "pending" || Object.values(assets).some(value => value === "pending")) return;
      const allReady = font === "ready" && Object.values(assets).every(value => value === "ready");
      finish(allReady ? "ready" : "fallback", allReady ? "initial-assets" : "asset-failure");
    };
    for (const key of [...critical, "mark"]) {
      const image = key === "mark" ? document.querySelector<HTMLImageElement>(".site-header img.wordmark__mark") :
        hero.querySelector<HTMLImageElement>(`img[data-art="${key}"]`);
      if (!image) { assets[key] = "failed"; continue; }
      pictures.set(key, image);
      waitForImage(image, abort.signal).then(
        () => { if (!done) assets[key] = "ready"; check(); },
        () => { if (!done) assets[key] = "failed"; check(); },
      );
    }
    const glyphs = hero.querySelector("h1")?.textContent || "Обсудить проект";
    const fontOwner = hero.querySelector("h1") ?? hero;
    const family = getComputedStyle(fontOwner).fontFamily.split(",")[0]?.trim();
    const descriptor = family ? `720 16px ${family}` : "";
    if (document.fonts && descriptor) {
      document.fonts.load(descriptor, glyphs).then(
        faces => {
          if (!done) font = faces.some(face => face.status === "loaded") && document.fonts.check(descriptor, glyphs) ? "ready" : "failed";
          check();
        }, () => { if (!done) font = "failed"; check(); },
      );
    } else font = "failed";
    check();

    // Let any already-decoded warm assets settle before painting status once.
    // No animation duration, branding hold or fabricated progress gates this.
    if (!done) {
      firstPaint = requestAnimationFrame(() => {
        if (done || away()) return;
        const waitingForFetch = [...pictures.values()].some(image => !image.complete);
        const waitingForFont = font === "pending" && descriptor && !document.fonts.check(descriptor, glyphs);
        // Fully fetched cached art can draw without one artificial loader frame
        // while the browser resolves the explicit decode promises.
        if (!waitingForFetch && !waitingForFont) return;
        root.dataset.ravenStartup = "pending";
        if (live) live.textContent = "Готовится первый экран";
      });
      threshold = window.setTimeout(() => finish("fallback", "deadline"), failOpenAfter);
      const leave = () => { if (away()) hide(); };
      window.addEventListener("hashchange", leave, { signal: abort.signal });
      window.addEventListener("scroll", leave, { passive: true, signal: abort.signal });
    }
    return () => {
      hydrated = false;
      cancelAnimationFrame(firstPaint);
      clearTimeout(threshold);
      abort.abort();
      hide();
      if (done) delete root.dataset.ravenHeroReady;
    };
  }, []);

  return <>
    <span className="a11y" role="status" aria-atomic="true" ref={status}/>
    <span className="raven-readiness" aria-hidden="true">
      <Image src="/art/raven-mark.webp" alt="" width={176} height={176} loading="eager" unoptimized/>
      <i/>
    </span>
  </>;
}

export function RavenMotionPause() {
  const button = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (button.current) button.current.hidden = false;
    return () => { delete document.documentElement.dataset.ravenMotionPaused; };
  }, []);
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.ravenMotionPaused !== "true";
    root.dataset.ravenMotionPaused = String(next);
    setPaused(next);
    document.dispatchEvent(new CustomEvent("raven:motion-pause", { bubbles: true, detail: { paused: next } }));
  }
  return <button type="button" ref={button} hidden className="raven-motion-pause text-link" aria-pressed={paused} onClick={toggle}>Пауза анимации</button>;
}
