"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Upload, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { GlassCard, GlassButton, GlassInput } from "@/components/ui/GlassCard";

const NIGERIAN_BANKS = [
  { code: "044", name: "Access Bank" },
  { code: "063", name: "Diamond Bank" },
  { code: "050", name: "Ecobank Nigeria" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "214", name: "First City Monument Bank" },
  { code: "058", name: "Guaranty Trust Bank" },
  { code: "030", name: "Heritage Bank" },
  { code: "301", name: "Jaiz Bank" },
  { code: "082", name: "Keystone Bank" },
  { code: "526", name: "Parallex Bank" },
  { code: "076", name: "Polaris Bank" },
  { code: "101", name: "Providus Bank" },
  { code: "221", name: "Stanbic IBTC Bank" },
  { code: "068", name: "Standard Chartered Bank" },
  { code: "232", name: "Sterling Bank" },
  { code: "100", name: "Suntrust Bank" },
  { code: "032", name: "Union Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa" },
  { code: "215", name: "Unity Bank" },
  { code: "035", name: "Wema Bank" },
  { code: "057", name: "Zenith Bank" },
];

export default function PartnerApplicationPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Form state
  const [legalName, setLegalName] = useState("");
  const [businessType, setBusinessType] = useState<"agent" | "owner" | "manager">("owner");
  const [phone, setPhone] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [idType, setIdType] = useState<"nin_slip" | "international_passport" | "drivers_licence" | "pvc">("nin_slip");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Check if user is authenticated
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (response.ok) {
          const data = await response.json();
          setAuthenticated(!!data.user);
        }
      } catch (err) {
        console.error("Auth check failed:", err);
      } finally {
        setAuthChecking(false);
      }
    };
    checkAuth();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!validTypes.includes(file.type)) {
      setError("Please upload a JPG, PNG, or PDF file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be less than 5MB");
      return;
    }

    setIdFile(file);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validation
      if (!legalName || !phone || !idFile || !bankCode || !accountNumber || !accountName) {
        throw new Error("Please fill in all required fields");
      }

      if (!termsAccepted) {
        throw new Error("Please accept the terms and conditions");
      }

      // Phone validation (Nigerian format)
      const phoneRegex = /^(\+?234|0)[0-9]{10}$/;
      if (!phoneRegex.test(phone.replace(/\s/g, ""))) {
        throw new Error("Please enter a valid Nigerian phone number");
      }

      // Account number validation
      if (!/^[0-9]{10}$/.test(accountNumber)) {
        throw new Error("Account number must be exactly 10 digits");
      }

      // Create FormData
      const formData = new FormData();
      formData.append("legalName", legalName.trim());
      formData.append("businessType", businessType);
      formData.append("phone", phone.trim());
      formData.append("agencyName", agencyName.trim());
      formData.append("idType", idType);
      formData.append("idDocument", idFile);
      formData.append("bankCode", bankCode);
      formData.append("bankName", NIGERIAN_BANKS.find(b => b.code === bankCode)?.name || "");
      formData.append("accountNumber", accountNumber);
      formData.append("accountName", accountName.trim());

      // Submit application
      const response = await fetch("/api/partner/apply", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to submit application");
      }

      // Success - redirect to pending page
      router.push("/signup/partner/pending");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit application");
    } finally {
      setLoading(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#9A6B32] animate-spin" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center px-4">
        <GlassCard variant="3d" className="max-w-md p-8 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-amber-600 mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#111318]">
            Sign In Required
          </h2>
          <p className="text-stone-700">
            Please sign in with Google before applying as a partner.
          </p>
          <Link href="/api/auth/google/start?type=partner">
            <GlassButton variant="primary" className="w-full justify-center">
              Sign In with Google
            </GlassButton>
          </Link>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col">
      {/* Header */}
      <header className="glass-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-lg font-bold text-[#111318]">
            Shortlet Connect
          </Link>
          <Link
            href="/signup"
            className="text-sm text-stone-600 hover:text-[#111318] transition-colors"
          >
            Back
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-12">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Page Title */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#9A6B32]/10">
              <Building2 className="w-4 h-4 text-[#9A6B32]" />
              <span className="text-sm font-semibold text-[#9A6B32]">Partner Application</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-[#111318]">
              Apply to List Properties
            </h1>
            <p className="text-stone-600">
              Fill in your details below. We'll review your application within 24-48 hours.
            </p>
          </div>

          {/* Application Form */}
          <GlassCard variant="3d" className="p-6 md:p-8 space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Legal Name */}
              <div className="space-y-2">
                <label htmlFor="legalName" className="block text-sm font-semibold text-[#111318]">
                  Legal Name <span className="text-red-600">*</span>
                </label>
                <GlassInput
                  id="legalName"
                  type="text"
                  required
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="Your full legal name"
                  className="w-full"
                />
                <p className="text-xs text-stone-500">As it appears on your government-issued ID</p>
              </div>

              {/* Business Type */}
              <div className="space-y-2">
                <label htmlFor="businessType" className="block text-sm font-semibold text-[#111318]">
                  Business Type <span className="text-red-600">*</span>
                </label>
                <select
                  id="businessType"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value as typeof businessType)}
                  className="w-full px-4 py-2.5 text-sm bg-white border-2 border-stone-300 rounded-lg focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none transition-colors text-[#111318]"
                >
                  <option value="owner">Property Owner</option>
                  <option value="agent">Real Estate Agent</option>
                  <option value="manager">Property Manager</option>
                </select>
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <label htmlFor="phone" className="block text-sm font-semibold text-[#111318]">
                  Phone Number <span className="text-red-600">*</span>
                </label>
                <GlassInput
                  id="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 801 234 5678"
                  className="w-full"
                />
                <p className="text-xs text-stone-500">We'll use this for booking notifications</p>
              </div>

              {/* Agency Name (Optional) */}
              <div className="space-y-2">
                <label htmlFor="agencyName" className="block text-sm font-semibold text-[#111318]">
                  Business/Agency Name (Optional)
                </label>
                <GlassInput
                  id="agencyName"
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Your company or agency name"
                  className="w-full"
                />
              </div>

              {/* ID Type & Upload */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="idType" className="block text-sm font-semibold text-[#111318]">
                    ID Document Type <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="idType"
                    value={idType}
                    onChange={(e) => setIdType(e.target.value as typeof idType)}
                    className="w-full px-4 py-2.5 text-sm bg-white border-2 border-stone-300 rounded-lg focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none transition-colors text-[#111318]"
                  >
                    <option value="nin_slip">NIN Slip</option>
                    <option value="international_passport">International Passport</option>
                    <option value="drivers_licence">Driver's Licence</option>
                    <option value="pvc">Voter's Card (PVC)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="idFile" className="block text-sm font-semibold text-[#111318]">
                    Upload ID Document <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="idFile"
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                    <label
                      htmlFor="idFile"
                      className="flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-stone-300 rounded-lg cursor-pointer hover:border-[#9A6B32] transition-colors bg-white"
                    >
                      <Upload className="w-5 h-5 text-stone-500" />
                      <span className="text-sm text-stone-700">
                        {idFile ? idFile.name : "Choose file (JPG, PNG, or PDF, max 5MB)"}
                      </span>
                    </label>
                  </div>
                  {idFile && (
                    <div className="flex items-center gap-2 text-sm text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>File selected: {idFile.name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bank Details */}
              <div className="space-y-4 pt-4 border-t border-stone-200">
                <h3 className="font-semibold text-[#111318]">Bank Account Details</h3>
                <p className="text-sm text-stone-600">Required for receiving payments</p>

                <div className="space-y-2">
                  <label htmlFor="bankCode" className="block text-sm font-semibold text-[#111318]">
                    Bank <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="bankCode"
                    value={bankCode}
                    onChange={(e) => setBankCode(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-sm bg-white border-2 border-stone-300 rounded-lg focus:border-[#9A6B32] focus:ring-2 focus:ring-[#9A6B32]/20 focus:outline-none transition-colors text-[#111318]"
                  >
                    <option value="">Select your bank</option>
                    {NIGERIAN_BANKS.map((bank) => (
                      <option key={bank.code} value={bank.code}>
                        {bank.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="accountNumber" className="block text-sm font-semibold text-[#111318]">
                    Account Number <span className="text-red-600">*</span>
                  </label>
                  <GlassInput
                    id="accountNumber"
                    type="text"
                    required
                    maxLength={10}
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                    placeholder="0123456789"
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="accountName" className="block text-sm font-semibold text-[#111318]">
                    Account Name <span className="text-red-600">*</span>
                  </label>
                  <GlassInput
                    id="accountName"
                    type="text"
                    required
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Account holder name"
                    className="w-full"
                  />
                </div>
              </div>

              {/* Terms & Conditions */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-stone-100 border border-stone-200">
                <input
                  id="terms"
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#9A6B32]"
                />
                <label htmlFor="terms" className="text-sm text-stone-700">
                  I agree to the{" "}
                  <Link href="/terms" className="text-[#9A6B32] hover:underline font-semibold">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-[#9A6B32] hover:underline font-semibold">
                    Privacy Policy
                  </Link>
                  , and confirm that all information provided is accurate.
                </label>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              {/* Submit Button */}
              <GlassButton
                type="submit"
                variant="primary"
                disabled={loading}
                className="w-full justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Application...
                  </>
                ) : (
                  "Submit Application"
                )}
              </GlassButton>
            </form>
          </GlassCard>

          {/* Info Box */}
          <div className="text-center text-sm text-stone-600 space-y-2">
            <p>
              🔒 Your information is encrypted and secure. We'll review your application within 24-48 hours.
            </p>
            <p>
              Questions? Contact us at{" "}
              <a href="mailto:support@shortlectconnect.ng" className="text-[#9A6B32] hover:underline">
                support@shortlectconnect.ng
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
