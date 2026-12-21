import { useEffect } from "react";

/**
 * Site-wide lighting effects:
 * - marks the page as scrolled so the logo bar turns solid and stays with you
 * - a soft blue light that follows the pointer, like a flashlight in the dark
 * - section titles "switch on" with a flicker the first time they scroll into view
 */
export function Effects() {
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => root.classList.toggle("is-scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        root.style.setProperty("--mx", `${e.clientX}px`);
        root.style.setProperty("--my", `${e.clientY}px`);
      });
    };
    if (fine && !reduce) window.addEventListener("pointermove", onMove, { passive: true });

    const targets = document.querySelectorAll(".ml section h2, .ml .prod-card, .ml .comm-teaser figure, .ml .mosaic figure");
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add("lit"); io.unobserve(en.target); }
    }, { threshold: 0.35 });
    targets.forEach((t) => (reduce ? t.classList.add("lit") : io.observe(t)));

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      io.disconnect();
    };
  }, []);
  return <div className="cursor-light" aria-hidden="true" />;
}
