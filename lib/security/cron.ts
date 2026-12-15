import crypto from "node:crypto";

/**
 * Verifies cron authentication via `X-Cron-Secret` or `Authorization: Bearer <secret>`
 * against `RECONCILIATION_CRON_SECRET` or Vercel's native `CRON_SECRET` using constant-time equality.
 */
export function verifyCronRequestSecret(headers: Headers): boolean {
  const candidates: string[] = [];
  const recon = process.env.RECONCILIATION_CRON_SECRET?.trim();
  const vercelCron = process.env.CRON_SECRET?.trim();

  if (recon && !recon.includes("replace_with")) {
    candidates.push(recon);
  }
  if (vercelCron && !vercelCron.includes("replace_with")) {
    candidates.push(vercelCron);
  }
  if (candidates.length === 0 && process.env.NODE_ENV !== "production") {
    candidates.push("dev_reconciliation_cron_secret_local");
  }
  if (candidates.length === 0) return false;

  const authHeader = headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const supplied = headers.get("x-cron-secret")?.trim() ?? bearer;
  if (!supplied) return false;

  const suppliedBuf = Buffer.from(supplied, "utf8");
  for (const expected of candidates) {
    const expectedBuf = Buffer.from(expected, "utf8");
    if (expectedBuf.length === suppliedBuf.length && crypto.timingSafeEqual(expectedBuf, suppliedBuf)) {
      return true;
    }
  }
  return false;
}
