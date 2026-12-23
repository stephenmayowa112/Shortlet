"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

export interface HeroSlide {
  id: string;
  src: string;
  alt: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "apartment",
    src: "/images/hero_slide_apartment.jpg",
    alt: "Ultra-luxury shortlet penthouse living room overlooking the coastal skyline at twilight",
  },
  {
    id: "villa",
    src: "/images/hero_slide_villa.jpg",
    alt: "Contemporary private luxury villa with glowing infinity pool at golden hour dusk",
  },
  {
    id: "chauffeur",
    src: "/images/hero_slide_chauffeur.jpg",
    alt: "Obsidian black luxury SUV with uniformed chauffeur beneath a stone porte-cochère",
  },
  {
    id: "yacht",
    src: "/images/hero_slide_yacht.jpg",
    alt: "Sleek white private motor yacht cruising calm golden-hour lagoon waters",
  },
  {
    id: "leisure",
    src: "/images/hero_slide_leisure.jpg",
    alt: "Luxury rooftop infinity lounge with linen cabanas and warm fire bowl at sunset",
  },
];

const SLIDE_DURATION_MS = 6500;
const FADE_DURATION_S = 2.4;

interface HeroSlideshowProps {
  children: React.ReactNode;
}

export function HeroSlideshow({ children }: HeroSlideshowProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        setPreviousIndex(prev);
        return (prev + 1) % HERO_SLIDES.length;
      });
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      aria-label="Featured luxury experiences"
      className="relative bg-[#111318] overflow-hidden"
    >
      <div className="relative w-full h-[calc(100svh-3.5rem)] min-h-[520px] md:h-[calc(100svh-4rem)] md:min-h-[600px] md:max-h-[820px] flex items-center justify-center">
        {/* Seamless crossfading background imagery with continuous slow zoom */}
        <div className="absolute inset-0 bg-[#111318]">
          {HERO_SLIDES.map((slide, index) => {
            const isActive = index === activeIndex;
            const isOutgoing = index === previousIndex;
            const layerZ = isActive ? 2 : isOutgoing ? 1 : 0;

            return (
              <motion.div
                key={slide.id}
                aria-hidden={!isActive}
                initial={false}
                animate={{ opacity: isActive || isOutgoing ? 1 : 0 }}
                transition={
                  isActive
                    ? {
                        duration: prefersReducedMotion ? 0.4 : FADE_DURATION_S,
                        ease: [0.4, 0, 0.2, 1],
                      }
                    : isOutgoing
                    ? { duration: 0.01 }
                    : { duration: 0.01 }
                }
                style={{ zIndex: layerZ }}
                className="absolute inset-0 pointer-events-none will-change-[opacity]"
              >
                <motion.div
                  initial={false}
                  animate={
                    prefersReducedMotion
                      ? { scale: 1 }
                      : { scale: isActive || isOutgoing ? 1.07 : 1 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : isActive
                      ? { duration: (SLIDE_DURATION_MS + FADE_DURATION_S * 1000) / 1000, ease: "linear" }
                      : isOutgoing
                      ? { duration: FADE_DURATION_S, ease: "linear" }
                      : { duration: 0.01 }
                  }
                  className="relative w-full h-full will-change-transform"
                >
                  <Image
                    src={slide.src}
                    alt={slide.alt}
                    fill
                    priority={index === 0}
                    loading="eager"
                    sizes="100vw"
                    className="object-cover object-center"
                  />
                </motion.div>
              </motion.div>
            );
          })}

          {/* Measured contrast scrim ensuring legible headline, subtext, and search bar */}
          <div className="absolute inset-0 z-[3] bg-gradient-to-t from-black/75 via-black/35 to-black/30 pointer-events-none" />
        </div>

        {/* Centered Hero Content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center pb-14 md:pb-0">
          {children}
        </div>
      </div>
    </section>
  );
}
