"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";

const testimonials = [
  {
    id: 1,
    quote: "The live video inspection gave me complete confidence before booking. No surprises on arrival!",
    name: "Adaeze Okafor",
    location: "Lekki resident",
  },
  {
    id: 2,
    quote: "No double booking guarantee is a game changer. I've had terrible experiences elsewhere, but Shortlet Connect is different.",
    name: "Chinedu Mbah",
    location: "Event organizer, VI",
  },
  {
    id: 3,
    quote: "Upfront Naira pricing and secure escrow payment made everything so smooth. Highly recommended!",
    name: "Funmilayo Adeyemi",
    location: "Business traveler",
  },
  {
    id: 4,
    quote: "The apartment was exactly as shown in the video tour. Professional service from start to finish.",
    name: "Oluwaseun Taiwo",
    location: "Ikoyi",
  },
];

export function TestimonialsSection() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const goToNext = () => {
    setIsAutoPlaying(false);
    setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  };

  const goToPrevious = () => {
    setIsAutoPlaying(false);
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-8">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111318] mb-3">
          What Our Guests Say
        </h2>
        <p className="text-sm sm:text-base text-stone-600">
          Real experiences from verified bookings
        </p>
      </div>

      <div className="relative max-w-3xl mx-auto">
        {/* Testimonial Card */}
        <div className="relative min-h-[280px] sm:min-h-[240px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-2xl p-8 sm:p-10 shadow-lg border border-stone-200"
            >
              <div className="flex items-start gap-3 mb-5">
                <Quote className="w-8 h-8 text-[#D4A259] shrink-0" />
              </div>
              <blockquote className="text-base sm:text-lg text-[#111318] leading-relaxed mb-6 font-medium">
                &ldquo;{testimonials[currentIndex].quote}&rdquo;
              </blockquote>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display font-semibold text-[#111318]">
                    {testimonials[currentIndex].name}
                  </div>
                  <div className="text-sm text-stone-600">
                    {testimonials[currentIndex].location}
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-center gap-4 mt-6">
          <button
            type="button"
            onClick={goToPrevious}
            aria-label="Previous testimonial"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-stone-200 text-[#111318] hover:bg-stone-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B32]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Dots indicator */}
          <div className="flex items-center gap-2">
            {testimonials.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  setIsAutoPlaying(false);
                  setCurrentIndex(index);
                }}
                aria-label={`Go to testimonial ${index + 1}`}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentIndex
                    ? "bg-[#9A6B32] w-6"
                    : "bg-stone-300 hover:bg-stone-400"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goToNext}
            aria-label="Next testimonial"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-stone-200 text-[#111318] hover:bg-stone-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A6B32]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
