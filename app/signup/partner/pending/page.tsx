"use client";

import React from "react";
import Link from "next/link";
import { Clock, CheckCircle2, Mail, ArrowRight } from "lucide-react";
import { GlassCard, GlassButton } from "@/components/ui/GlassCard";

export default function PartnerPendingPage() {
  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col">
      {/* Header */}
      <header className="glass-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-lg font-bold text-[#111318]">
            Shortlet Connect
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-2xl w-full space-y-6">
          {/* Success Icon */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 mb-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
          </div>

          {/* Main Card */}
          <GlassCard variant="3d" className="p-8 text-center space-y-6 glass-glow">
            <div className="space-y-3">
              <h1 className="font-display text-2xl md:text-3xl font-bold text-[#111318]">
                Application Submitted Successfully! 🎉
              </h1>
              <p className="text-stone-700">
                Thank you for applying to become a partner. Your application is now under review.
              </p>
            </div>

            {/* Timeline */}
            <div className="max-w-md mx-auto space-y-4 py-6">
              <div className="flex items-start gap-4 text-left">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#111318]">Application Received</h3>
                  <p className="text-sm text-stone-600">
                    We've received your application and all required documents.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 text-left">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-amber-600 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#111318]">Under Review</h3>
                  <p className="text-sm text-stone-600">
                    Our team is verifying your identity and bank details. This typically takes 24-48 hours.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 text-left">
                <div className="w-10 h-10 rounded-full bg-stone-200 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5 text-stone-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#111318]">Approval Notification</h3>
                  <p className="text-sm text-stone-600">
                    You'll receive an email once your application is approved. You can then access the Partner Portal.
                  </p>
                </div>
              </div>
            </div>

            {/* What Happens Next */}
            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 text-left space-y-2">
              <h3 className="font-semibold text-[#111318]">What Happens Next?</h3>
              <ul className="space-y-2 text-sm text-stone-700">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>We'll verify your ID document and bank account details</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>You'll receive an email notification (check spam folder)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>Once approved, sign in to access your Partner Portal</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>Start listing your properties and earning money!</span>
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Link href="/" className="flex-1">
                <GlassButton className="w-full justify-center">
                  Browse Listings
                  <ArrowRight className="w-4 h-4 ml-2" />
                </GlassButton>
              </Link>
              <Link href="mailto:support@shortlectconnect.ng" className="flex-1">
                <GlassButton variant="primary" className="w-full justify-center">
                  <Mail className="w-4 h-4 mr-2" />
                  Contact Support
                </GlassButton>
              </Link>
            </div>
          </GlassCard>

          {/* Additional Info */}
          <div className="text-center space-y-2">
            <p className="text-sm text-stone-600">
              <strong>Application Reference:</strong> Check your email for your application reference number
            </p>
            <p className="text-xs text-stone-500">
              Need help? Email us at{" "}
              <a href="mailto:support@shortlectconnect.ng" className="text-[#9A6B32] hover:underline">
                support@shortlectconnect.ng
              </a>{" "}
              or WhatsApp{" "}
              <a href={`https://wa.me/2348090001234`} className="text-[#9A6B32] hover:underline">
                +234 809 000 1234
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
