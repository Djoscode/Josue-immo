"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

type HomepageSlide = {
  id: string;
  image_url: string;
  alt_text: string;
};

const defaultSlide: HomepageSlide = {
  id: "default",
  image_url: "/images/menu/burgers/burger-monica.jpg",
  alt_text: "Burger Monica accompagné de frites",
};

export default function HomepageSlider() {
  const [slides, setSlides] = useState<HomepageSlide[]>([defaultSlide]);
  const [activeIndex, setActiveIndex] = useState(0);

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
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[activeIndex] ?? defaultSlide;

  return (
    <div className="hero-visual">
      <div className="hero-food-image">
        <Image
          key={activeSlide.id}
          src={activeSlide.image_url}
          alt={activeSlide.alt_text}
          fill
          priority={activeIndex === 0}
          unoptimized={activeSlide.image_url.startsWith("http")}
          sizes="(max-width: 720px) 85vw, 48vw"
        />
      </div>
      {slides.length > 1 && (
        <div className="homepage-slider-controls" aria-label="Photos à la une">
          <button type="button" aria-label="Photo précédente" onClick={() => setActiveIndex((index) => (index - 1 + slides.length) % slides.length)}>
            <ChevronLeft size={17} />
          </button>
          <div className="homepage-slider-dots">
            {slides.map((slide, index) => (
              <button
                type="button"
                key={slide.id}
                aria-label={`Afficher la photo ${index + 1}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
          <button type="button" aria-label="Photo suivante" onClick={() => setActiveIndex((index) => (index + 1) % slides.length)}>
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
