/** Prisma Decimals reach the browser as strings ("5000.00"), and "5000.00".toLocaleString() does nothing. Always go through these. */
export const toNum = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const formatMoney = (v: unknown, symbol = "₦"): string =>
  `${symbol}${toNum(v).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
