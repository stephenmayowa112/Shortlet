"use client";

import React from "react";
import { ShieldCheck, Video, Calendar } from "lucide-react";
import { motion } from "motion/react";

const trustSignals = [
  {
    icon: ShieldCheck,
    title: "Verified Only",
    description: "Every listing manually approved by our team",
  },
  {
    icon: Video,
    title: "See Before You Pay",
    description: "Live video inspection guarantee before payment",
  },
  {
    icon: Calendar,
    title: "No Double Booking",
    description: "Real-time date locking prevents conflicting reservations",
  },
];

export function TrustSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-6 lg:gap-8">
        {trustSignals.map((signal, index) => {
          const Icon = signal.icon;
          return (
            <motion.div
              key={signal.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="text-center p-3 sm:p-6 rounded-xl bg-white border border-stone-200"
            >
              <div className="inline-flex items-center justify-center w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-[#F8F7F4] mb-2 sm:mb-4">
                <Icon className="w-5 h-5 sm:w-7 sm:h-7 text-[#9A6B32]" />
              </div>
              <h3 className="font-display text-xs sm:text-lg font-semibold text-[#111318] leading-snug sm:mb-2">
                {signal.title}
              </h3>
              <p className="hidden sm:block text-sm text-stone-600 leading-relaxed">
                {signal.description}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
