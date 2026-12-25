"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
import type { FAQ, FAQCategory } from "@/lib/types";

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetchFAQs();
  }, []);

  const fetchFAQs = async () => {
    try {
      const res = await fetch("/api/faqs");
      const data = await res.json();
      if (data.faqs) {
        setFaqs(data.faqs);
      }
    } catch (err) {
      console.error("Failed to fetch FAQs:", err);
    } finally {
      setLoading(false);
    }
  };

  const clientFAQs = faqs.filter((f) => f.category === "clients");
  const agentFAQs = faqs.filter((f) => f.category === "agents_hosts");
  const generalFAQs = faqs.filter((f) => f.category === "general");

  const toggleExpand = (faqId: string) => {
    setExpandedId(expandedId === faqId ? null : faqId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center">
        <p className="text-stone-600">Loading FAQs...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4]">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#111318] to-[#2A221B] text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/10 mb-4">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h1 className="font-display text-4xl font-bold mb-3">
            Frequently Asked Questions
          </h1>
          <p className="text-lg text-stone-300">
            Find answers to common questions about Shortlet Connect
          </p>
        </div>
      </div>

      {/* FAQ Sections */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {/* For Clients */}
        {clientFAQs.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-[#111318] mb-6">
              For Clients
            </h2>
            <div className="space-y-3">
              {clientFAQs.map((faq) => (
                <FAQItem
                  key={faq.faqId}
                  faq={faq}
                  expanded={expandedId === faq.faqId}
                  onToggle={() => toggleExpand(faq.faqId)}
                />
              ))}
            </div>
          </section>
        )}

        {/* For Agents / Hosts */}
        {agentFAQs.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-[#111318] mb-6">
              For Agents / Hosts
            </h2>
            <div className="space-y-3">
              {agentFAQs.map((faq) => (
                <FAQItem
                  key={faq.faqId}
                  faq={faq}
                  expanded={expandedId === faq.faqId}
                  onToggle={() => toggleExpand(faq.faqId)}
                />
              ))}
            </div>
          </section>
        )}

        {/* General */}
        {generalFAQs.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-[#111318] mb-6">
              General
            </h2>
            <div className="space-y-3">
              {generalFAQs.map((faq) => (
                <FAQItem
                  key={faq.faqId}
                  faq={faq}
                  expanded={expandedId === faq.faqId}
                  onToggle={() => toggleExpand(faq.faqId)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Empty State */}
        {faqs.length === 0 && (
          <div className="text-center py-12">
            <HelpCircle className="w-12 h-12 text-stone-400 mx-auto mb-4" />
            <p className="text-stone-600">No FAQs available at the moment.</p>
          </div>
        )}
      </div>

      {/* Contact Section */}
      <div className="bg-stone-100 border-t border-stone-200 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="font-display text-xl font-semibold text-[#111318] mb-3">
            Still have questions?
          </h3>
          <p className="text-stone-600 mb-6">
            Contact us and we'll get back to you as soon as possible
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-sm">
            <a
              href="mailto:connectshortlet@gmail.com"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#111318] text-white rounded-lg hover:bg-stone-800 transition-colors"
            >
              Email Us
            </a>
            <a
              href="https://wa.me/2347078514349"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white rounded-lg hover:bg-[#20BA5A] transition-colors"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FAQItemProps {
  faq: FAQ;
  expanded: boolean;
  onToggle: () => void;
}

function FAQItem({ faq, expanded, onToggle }: FAQItemProps) {
  return (
    <div className="bg-white rounded-lg border border-stone-200 overflow-hidden hover:border-stone-300 transition-colors">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-stone-50 transition-colors"
      >
        <span className="font-semibold text-[#111318]">{faq.question}</span>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-stone-400 shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-stone-400 shrink-0" />
        )}
      </button>
      {expanded && (
        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50">
          <p className="text-stone-700 leading-relaxed whitespace-pre-wrap">
            {faq.answer}
          </p>
        </div>
      )}
    </div>
  );
}
