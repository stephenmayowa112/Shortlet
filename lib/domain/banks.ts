import type { PartnerBankDetails } from "@/lib/types";

export interface NigerianBankOption {
  name: string;
  code: string;
}

export const NIGERIAN_BANKS: NigerianBankOption[] = [
  { name: "Access Bank", code: "044" },
  { name: "Citibank Nigeria", code: "023" },
  { name: "Ecobank Nigeria", code: "050" },
  { name: "Fidelity Bank", code: "070" },
  { name: "First Bank of Nigeria", code: "011" },
  { name: "First City Monument Bank (FCMB)", code: "214" },
  { name: "Globus Bank", code: "00103" },
  { name: "Guaranty Trust Bank (GTBank)", code: "058" },
  { name: "Keystone Bank", code: "082" },
  { name: "Kuda Microfinance Bank", code: "50211" },
  { name: "Moniepoint MFB", code: "50515" },
  { name: "OPay Digital Services", code: "999992" },
  { name: "PalmPay", code: "999991" },
  { name: "Polaris Bank", code: "076" },
  { name: "Providus Bank", code: "101" },
  { name: "Stanbic IBTC Bank", code: "221" },
  { name: "Sterling Bank", code: "232" },
  { name: "Titan Trust Bank", code: "102" },
  { name: "Union Bank of Nigeria", code: "032" },
  { name: "United Bank for Africa (UBA)", code: "033" },
  { name: "Unity Bank", code: "215" },
  { name: "Wema Bank", code: "035" },
  { name: "Zenith Bank", code: "057" },
];

export function findNigerianBankByCode(code: string): NigerianBankOption | undefined {
  const normalized = code.trim();
  return NIGERIAN_BANKS.find((bank) => bank.code === normalized);
}

export function validatePartnerBankDetails(
  input: Partial<PartnerBankDetails> | undefined | null
): { ok: true; sanitized: PartnerBankDetails } | { ok: false; error: string } {
  if (!input) {
    return {
      ok: false,
      error: "Compulsory partner bank payout details are required during registration.",
    };
  }

  const bankCode = (input.bankCode ?? "").trim();
  const matchedBank = findNigerianBankByCode(bankCode);
  const bankName = (matchedBank?.name ?? input.bankName ?? "").trim();
  const accountNumber = (input.accountNumber ?? "").replace(/\s+/g, "").trim();
  const accountName = (input.accountName ?? "").trim();

  if (!bankCode || !bankName) {
    return { ok: false, error: "Select a valid Nigerian settlement bank." };
  }
  if (!/^\d{10}$/.test(accountNumber)) {
    return {
      ok: false,
      error: "Enter a valid 10-digit NUBAN bank account number.",
    };
  }
  if (accountName.length < 2) {
    return {
      ok: false,
      error: "Enter the full bank account holder name matching your payout account.",
    };
  }

  return {
    ok: true,
    sanitized: {
      bankName,
      bankCode,
      accountNumber,
      accountName,
      paystackRecipientCode: input.paystackRecipientCode?.trim() || undefined,
    },
  };
}
