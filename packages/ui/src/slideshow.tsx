"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";

export type SlideshowSlide = { title: string; content: ReactNode };
export type SlideshowProps = { label: string; slides: SlideshowSlide[]; delay?: number };

export function slideProgressPercent(selectedIndex: number, slideCount: number) {
  if (slideCount <= 0) return 0;
  return Math.round(((Math.max(0, Math.min(selectedIndex, slideCount - 1)) + 1) / slideCount) * 100);
}

export function Slideshow({ label, slides, delay = 6000 }: SlideshowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [autoplayRunning, setAutoplayRunning] = useState(false);
  const id = useId();
  const autoplay = useMemo(() => Autoplay({
    delay,
    playOnInit: false,
    stopOnInteraction: false,
    stopOnMouseEnter: true,
    stopOnFocusIn: true,
    rootNode: (viewport) => rootRef.current ?? viewport
  }), [delay]);
  const [viewportRef, emblaApi] = useEmblaCarousel({
    loop: slides.length > 1,
    align: "start",
    duration: 25,
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } }
  }, [autoplay]);

  const syncSelected = useCallback(() => {
    if (emblaApi) setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    syncSelected();
    emblaApi.on("select", syncSelected);
    emblaApi.on("reInit", syncSelected);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const plugin = emblaApi.plugins().autoplay;
    const updateMotion = () => {
      if (media.matches || slides.length < 2) {
        plugin?.stop();
        setAutoplayRunning(false);
      } else {
        plugin?.play();
      }
    };
    const onPlay = () => setAutoplayRunning(true);
    const onStop = () => setAutoplayRunning(false);
    emblaApi.on("autoplay:play", onPlay);
    emblaApi.on("autoplay:stop", onStop);
    media.addEventListener("change", updateMotion);
    updateMotion();
    return () => {
      emblaApi.off("select", syncSelected);
      emblaApi.off("reInit", syncSelected);
      emblaApi.off("autoplay:play", onPlay);
      emblaApi.off("autoplay:stop", onStop);
      media.removeEventListener("change", updateMotion);
    };
  }, [emblaApi, slides.length, syncSelected]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !emblaApi) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      emblaApi.scrollPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      emblaApi.scrollNext();
    }
  };

  if (slides.length === 0) return null;
  const progress = slideProgressPercent(selectedIndex, slides.length);

  return (
    <section ref={rootRef} className="space-y-3" aria-label={label}>
      <div
        className="overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 focus-visible:outline-offset-4"
        ref={viewportRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div className="flex touch-pan-y">
          {slides.map((slide, index) => {
            const active = selectedIndex === index;
            return (
              <div
                className="min-w-0 flex-[0_0_100%]"
                key={`${id}-${index}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${slides.length}: ${slide.title}`}
                aria-hidden={!active}
                inert={!active}
              >
                {slide.content}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="sr-only" aria-live="polite" aria-atomic="true">{`${selectedIndex + 1} of ${slides.length}: ${slides[selectedIndex]?.title ?? "Slide"}`}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/80 text-lg text-white transition hover:border-cyan-400/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
            aria-label="Previous slide"
            onClick={() => emblaApi?.scrollPrev()}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/80 text-lg text-white transition hover:border-cyan-400/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
            aria-label="Next slide"
            onClick={() => emblaApi?.scrollNext()}
          >
            <span aria-hidden="true">›</span>
          </button>
          <span className="ml-1 font-mono text-xs text-slate-400" aria-hidden="true">{selectedIndex + 1} / {slides.length}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5" role="group" aria-label="Choose a slide">
            {slides.map((slide, index) => (
              <button
                key={`${id}-dot-${index}`}
                type="button"
                className={`h-2.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 focus-visible:outline-offset-2 ${selectedIndex === index ? "w-7 bg-cyan-300" : "w-2.5 bg-slate-600 hover:bg-slate-400"}`}
                aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                aria-pressed={selectedIndex === index}
                onClick={() => emblaApi?.scrollTo(index)}
              />
            ))}
          </div>
          <div className="h-1 w-20 overflow-hidden rounded-full bg-slate-800 sm:w-28" role="progressbar" aria-label="Slideshow progress" aria-valuemin={1} aria-valuemax={slides.length} aria-valuenow={selectedIndex + 1} aria-valuetext={`${progress}%`}>
            <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
      <p className="text-xs text-slate-500">{autoplayRunning ? "Auto-advances; pauses when you point to it or focus it." : "Swipe, use the arrow keys, or choose a slide."}</p>
    </section>
  );
}
