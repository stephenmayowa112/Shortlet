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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        {trustSignals.map((signal, index) => {
          const Icon = signal.icon;
          return (
            <motion.div
              key={signal.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="text-center p-6 rounded-xl bg-white border border-stone-200"
            >
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F8F7F4] mb-4">
                <Icon className="w-7 h-7 text-[#9A6B32]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#111318] mb-2">
                {signal.title}
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                {signal.description}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
