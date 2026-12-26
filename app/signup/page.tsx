"use client";

import React from "react";
import Link from "next/link";
import { Building2, User, ArrowRight, CheckCircle2 } from "lucide-react";
import { GlassCard, GlassButton } from "@/components/ui/GlassCard";

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col">
      {/* Header */}
      <header className="glass-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-lg font-bold text-[#111318]">
            Shortlet Connect
          </Link>
          <Link
            href="/"
            className="text-sm text-stone-600 hover:text-[#111318] transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-6xl w-full space-y-8">
          {/* Page Title */}
          <div className="text-center space-y-3">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-[#111318]">
              Join Shortlet Connect
            </h1>
            <p className="text-stone-600 max-w-2xl mx-auto">
              Choose the account type that best describes you. You can always browse and book properties,
              or apply to list your own.
            </p>
          </div>

          {/* Two Options Grid */}
          <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {/* Customer Option */}
            <GlassCard variant="3d" className="p-8 space-y-6 glass-glow hover:scale-[1.02] transition-transform">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#9A6B32]/10 flex items-center justify-center">
                  <User className="w-6 h-6 text-[#9A6B32]" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#111318]">
                    I Want to Book
                  </h2>
                  <p className="text-sm text-stone-600">Customer Account</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-stone-700">
                  Browse and book verified apartments, cars, and boats across Nigeria.
                </p>

                <ul className="space-y-2">
                  {[
                    "Instant access - no approval needed",
                    "Save your favorite listings",
                    "Secure payment with escrow protection",
                    "Track all your bookings in one place",
                    "Leave reviews after your stay",
                  ].map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-stone-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link href="/api/auth/google/start?type=customer" className="block">
                <GlassButton className="w-full justify-center">
                  Sign Up as Customer
                  <ArrowRight className="w-4 h-4 ml-2" />
                </GlassButton>
              </Link>

              <p className="text-xs text-center text-stone-500">
                Already have an account?{" "}
                <Link href="/" className="text-[#9A6B32] hover:underline font-semibold">
                  Sign In
                </Link>
              </p>
            </GlassCard>

            {/* Partner Option */}
            <GlassCard variant="3d" className="p-8 space-y-6 glass-glow hover:scale-[1.02] transition-transform border-2 border-[#9A6B32]/30">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#9A6B32]/20 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-[#9A6B32]" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#111318]">
                    I Want to List Properties
                  </h2>
                  <p className="text-sm text-stone-600">Partner Account</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-stone-700">
                  List your apartments, cars, or boats and earn money from verified tenants.
                </p>

                <ul className="space-y-2">
                  {[
                    "Secure payments with Paystack",
                    "Escrow protection until check-in",
                    "Professional listing dashboard",
                    "ID & bank verification required",
                    "24-48 hour approval process",
                  ].map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-stone-700">
                      <CheckCircle2 className="w-4 h-4 text-[#9A6B32] mt-0.5 shrink-0" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link href="/signup/partner" className="block">
                <GlassButton variant="primary" className="w-full justify-center">
                  Apply as Partner
                  <ArrowRight className="w-4 h-4 ml-2" />
                </GlassButton>
              </Link>

              <p className="text-xs text-center text-stone-500">
                Already a partner?{" "}
                <Link href="/?view=partner" className="text-[#9A6B32] hover:underline font-semibold">
                  Sign In to Portal
                </Link>
              </p>
            </GlassCard>
          </div>

          {/* Trust Indicators */}
          <div className="text-center space-y-2 pt-6">
            <p className="text-xs text-stone-500">
              By signing up, you agree to our{" "}
              <Link href="/terms" className="text-[#9A6B32] hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-[#9A6B32] hover:underline">
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
