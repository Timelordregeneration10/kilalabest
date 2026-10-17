"use client";

import { useEffect } from "react";
import styles from "./pw.module.css";

export default function PwInteractions() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>("main");
    const nav = document.querySelector<HTMLElement>("header[data-page-nav]");
    if (!page || !nav) return;

    page.classList.add(styles.motionReady);
    const revealSelectors = [
      styles.sectionTitle, styles.aboutCard, styles.techBadge, styles.remFeatureHead,
      styles.remQuote, styles.remAwaken, styles.sectionIntro, styles.projectGroup, styles.hobbyBlock,
    ].map((name) => `.${name}`);
    revealSelectors.push(`.${styles.remStage}>*`, `.${styles.footer}>*`);
    const reveals = Array.from(document.querySelectorAll<HTMLElement>(revealSelectors.join(",")));
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.visible = "true";
          revealObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -7% 0px" });
    reveals.forEach((element) => revealObserver.observe(element));

    const meteorField = document.querySelector<HTMLElement>("." + styles.portraitMeteorField);
    const wreathMeteors = Array.from(meteorField?.querySelectorAll<HTMLElement>("i") ?? []);
    const meteorTimers = new Set<number>();
    const meteorAnimations = new Set<Animation>();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scheduleWreathMeteor = (meteor: HTMLElement, delay: number) => {
      const timer = window.setTimeout(() => {
        meteorTimers.delete(timer);
        const startX = 10 + Math.random() * 68;
        const startY = 12 + Math.random() * 68;
        const deltaX = 12 + Math.random() * 25;
        const deltaY = (Math.random() - 0.5) * 28;
        const endX = Math.min(91, startX + deltaX);
        const endY = Math.max(7, Math.min(93, startY + deltaY));
        const angle = Math.atan2(deltaY * 1.42, deltaX) * 180 / Math.PI;
        const duration = 760 + Math.random() * 920;
        const animation = meteor.animate([
          { left: `${startX}%`, top: `${startY}%`, opacity: 0, transform: `rotate(${angle}deg) scaleX(.52)` },
          { left: `${startX + (endX - startX) * 0.2}%`, top: `${startY + (endY - startY) * 0.2}%`, opacity: 1, offset: 0.2, transform: `rotate(${angle}deg) scaleX(1)` },
          { left: `${endX}%`, top: `${endY}%`, opacity: 0, transform: `rotate(${angle}deg) scaleX(.76)` },
        ], { duration, easing: "ease-out", fill: "forwards" });
        meteorAnimations.add(animation);
        animation.onfinish = () => {
          meteorAnimations.delete(animation);
          scheduleWreathMeteor(meteor, 1300 + Math.random() * 5100);
        };
      }, delay);
      meteorTimers.add(timer);
    };
    if (!reducedMotion) wreathMeteors.forEach((meteor) => scheduleWreathMeteor(meteor, 500 + Math.random() * 2600));

    const navLinks = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']"));
    const sections = ["top", "about", "rem", "portfolio", "hobbies", "contact"]
      .map((id) => document.getElementById(id)).filter((element): element is HTMLElement => Boolean(element));
    const updateProgress = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      page.style.setProperty("--page-progress", `${progress * 100}%`);
      nav.dataset.scrolled = String(window.scrollY > 40);
      const current = [...sections].reverse().find((section) => section.getBoundingClientRect().top <= window.innerHeight * 0.4)?.id ?? "top";
      navLinks.forEach((link) => {
        if (link.getAttribute("href") === `#${current}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      const floral = document.querySelector<HTMLElement>("." + styles.portfolioFloral);
      if (floral) {
        const rect = floral.getBoundingClientRect();
        floral.style.setProperty("--floral-drift", `${Math.max(-28, Math.min(28, (window.innerHeight * 0.35 - rect.top) * -0.045))}px`);
      }
      const art = document.querySelector<HTMLElement>("." + styles.remFeaturePortrait);
      const artRect = art?.getBoundingClientRect();
      if (art && artRect) {
        const drift = Math.max(-12, Math.min(12, (window.innerHeight * 0.48 - artRect.top) * 0.025));
        art.style.setProperty("--scroll-drift", `${drift}px`);
      }
      const aboutFrame = document.querySelector<HTMLElement>("." + styles.portraitFrame);
      const aboutRect = aboutFrame?.getBoundingClientRect();
      if (aboutFrame && aboutRect) {
        const drift = Math.max(-16, Math.min(16, (window.innerHeight * 0.52 - aboutRect.top) * 0.018));
        aboutFrame.querySelector<HTMLElement>("." + styles.portraitScene)?.style.setProperty("--scene-scroll", `${drift}px`);
      }
      page.style.setProperty("--scroll-parallax", `${Math.max(-260, Math.min(260, window.scrollY * -0.075))}px`);
    };
    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => { updateProgress(); scrollFrame = 0; });
    };
    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    const onPointerMove = (event: PointerEvent) => {
      const frame = document.querySelector<HTMLElement>("." + styles.portraitFrame);
      const frameRect = frame?.querySelector<HTMLElement>("." + styles.portraitArt)?.getBoundingClientRect();
      if (frame && frameRect) {
        const inside = event.clientX >= frameRect.left && event.clientX <= frameRect.right && event.clientY >= frameRect.top && event.clientY <= frameRect.bottom;
        const x = inside ? (event.clientX - frameRect.left) / frameRect.width - 0.5 : 0;
        const y = inside ? (event.clientY - frameRect.top) / frameRect.height - 0.5 : 0;
        const scene = frame.querySelector<HTMLElement>("." + styles.portraitScene);
        scene?.style.setProperty("--scene-x", `${x * 5}%`);
        scene?.style.setProperty("--scene-y", `${y * 5}%`);
      }
      const rem = document.querySelector<HTMLElement>("." + styles.remArtwork);
      const rect = rem?.getBoundingClientRect();
      if (!rem || !rect) return;
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        rem.style.setProperty("--parallax-x", "0px");
        rem.style.setProperty("--parallax-y", "0px");
        return;
      }
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      rem.style.setProperty("--parallax-x", `${x * 12}px`);
      rem.style.setProperty("--parallax-y", `${y * 10}px`);
    };
    const onPointerLeave = () => {
      const rem = document.querySelector<HTMLElement>("." + styles.remArtwork);
      rem?.style.setProperty("--parallax-x", "0px");
      rem?.style.setProperty("--parallax-y", "0px");
      const scene = document.querySelector<HTMLElement>("." + styles.portraitScene);
      scene?.style.setProperty("--scene-x", "0px");
      scene?.style.setProperty("--scene-y", "0px");
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    const onPointerOut = (event: PointerEvent) => { if (!event.relatedTarget) onPointerLeave(); };
    window.addEventListener("pointerout", onPointerOut);

    const gameShelf = document.getElementById("pw-game-shelf");
    const gameButtons = Array.from(page.querySelectorAll<HTMLButtonElement>("[data-game-step]"));
    const updateShelfControls = () => {
      if (!gameShelf) return;
      gameButtons.forEach((button) => {
        button.disabled = Number(button.dataset.gameStep) < 0
          ? gameShelf.scrollLeft <= 1
          : gameShelf.scrollLeft >= gameShelf.scrollWidth - gameShelf.clientWidth - 1;
      });
    };
    const onGameStep = (event: Event) => {
      const direction = Number((event.currentTarget as HTMLButtonElement).dataset.gameStep);
      gameShelf?.scrollBy({ left: direction * gameShelf.clientWidth * 0.8, behavior: reducedMotion ? "auto" : "smooth" });
    };
    gameButtons.forEach((button) => button.addEventListener("click", onGameStep));
    gameShelf?.addEventListener("scroll", updateShelfControls, { passive: true });
    const shelfObserver = new ResizeObserver(updateShelfControls);
    if (gameShelf) shelfObserver.observe(gameShelf);
    updateShelfControls();

    const awakenButton = document.querySelector<HTMLButtonElement>("[data-cosmic-trigger]");
    const onAwaken = () => {
      const remSection = document.querySelector<HTMLElement>("#rem");
      if (!remSection || !awakenButton) return;
      const awake = remSection.dataset.awaken !== "true";
      remSection.dataset.awaken = String(awake);
      awakenButton.setAttribute("aria-pressed", String(awake));
      awakenButton.querySelector<HTMLElement>("[data-awaken-label]")!.textContent = awake ? "NEBULA AWAKENED" : "AWAKEN THE NEBULA";
      awakenButton.querySelector<HTMLElement>("[data-awaken-icon]")!.textContent = awake ? "✧" : "✦";
    };
    awakenButton?.addEventListener("click", onAwaken);

    return () => {
      page.classList.remove(styles.motionReady);
      revealObserver.disconnect();
      meteorTimers.forEach((timer) => window.clearTimeout(timer));
      meteorAnimations.forEach((animation) => animation.cancel());
      gameButtons.forEach((button) => button.removeEventListener("click", onGameStep));
      gameShelf?.removeEventListener("scroll", updateShelfControls);
      shelfObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerout", onPointerOut);
      awakenButton?.removeEventListener("click", onAwaken);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return null;
}
