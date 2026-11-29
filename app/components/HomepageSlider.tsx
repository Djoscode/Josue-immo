"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

type HomepageSlide = {
  id: string;
  image_url: string;
  alt_text: string;
};

const defaultSlides: HomepageSlide[] = [
  { id: "default-chicken", image_url: "/images/menu/grillades/poulet-braise.jpg", alt_text: "Poulet braisé servi avec du riz et des herbes fraîches" },
  { id: "default-tilapia", image_url: "/images/menu/poissons/tilapia-braise.jpg", alt_text: "Tilapia braisé présenté avec ses accompagnements" },
  { id: "default-brochettes", image_url: "/images/menu/grillades/brochettes-mixtes.jpg", alt_text: "Brochettes mixtes grillées, servies avec du riz" },
  { id: "default-burger", image_url: "/images/menu/burgers/burger-monica.jpg", alt_text: "Burger Monica accompagné de frites" },
  { id: "default-pizza", image_url: "/images/menu/pizzas/pizza-gourmande.jpg", alt_text: "Pizza gourmande garnie de viande, légumes et fromage" },
  { id: "default-bissap", image_url: "/images/menu/boissons/jus-bissap.jpg", alt_text: "Jus frais de bissap servi bien frais" },
];

export default function HomepageSlider() {
  const [slides, setSlides] = useState<HomepageSlide[]>(defaultSlides);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const pointerStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase
      .from("homepage_slides")
      .select("id,image_url,alt_text")
      .eq("is_active", true)
      .order("sort_order")
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Impossible de charger le diaporama d’accueil:", error.message);
          return;
        }
        if (data?.length) {
          setSlides(data);
          setActiveIndex(0);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (slides.length < 2 || isPaused || isManuallyPaused || prefersReducedMotion) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isManuallyPaused, isPaused, prefersReducedMotion, slides.length]);

  const activeSlide = slides[activeIndex] ?? defaultSlides[0];

  return (
    <div
      className="hero-visual"
      role="region"
      aria-roledescription="carrousel"
      aria-label="Photos à la une de MONICA RESTO"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={(event) => {
        if (!event.currentTarget.matches(":focus-within")) setIsPaused(false);
      }}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setIsPaused(false);
      }}
    >
      <div
        className="hero-food-image"
        onPointerDown={(event) => {
          if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
          pointerStartX.current = event.clientX;
        }}
        onPointerUp={(event) => {
          const startX = pointerStartX.current;
          pointerStartX.current = null;
          if (startX === null || Math.abs(event.clientX - startX) < 45) return;
          const direction = event.clientX < startX ? 1 : -1;
          setActiveIndex((index) => (index + direction + slides.length) % slides.length);
        }}
        onPointerCancel={() => {
          pointerStartX.current = null;
        }}
      >
        <Image
          key={activeSlide.id}
          src={activeSlide.image_url}
          alt={activeSlide.alt_text}
          fill
          loading="eager"
          unoptimized={activeSlide.image_url.startsWith("http")}
          draggable={false}
          sizes="(max-width: 720px) 85vw, 48vw"
        />
      </div>
      {slides.length > 1 && (
        <div className="homepage-slider-controls" role="group" aria-label="Commandes du diaporama">
          <button
            type="button"
            aria-label="Photo précédente"
            onClick={() => setActiveIndex((index) => (index - 1 + slides.length) % slides.length)}
          >
            <ChevronLeft size={17} />
          </button>
          <div className="homepage-slider-dots">
            {slides.map((slide, index) => (
              <button
                type="button"
                key={slide.id}
                aria-label={`Afficher la photo ${index + 1} sur ${slides.length}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
          <span className="homepage-slide-counter" aria-hidden="true">
            {String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
          {!prefersReducedMotion && (
            <button
              type="button"
              aria-label={isManuallyPaused ? "Reprendre le diaporama" : "Mettre le diaporama en pause"}
              aria-pressed={isManuallyPaused}
              onClick={() => setIsManuallyPaused((paused) => !paused)}
            >
              {isManuallyPaused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          )}
          <button
            type="button"
            aria-label="Photo suivante"
            onClick={() => setActiveIndex((index) => (index + 1) % slides.length)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
