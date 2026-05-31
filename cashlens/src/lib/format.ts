export function formatSGD(amount: number): string {
  return new Intl.NumberFormat("en-SG", {
    style: "currency",
    currency: "SGD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatSGDCompact(amount: number): string {
  if (amount >= 1_000_000) return `SGD ${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `SGD ${(amount / 1_000).toFixed(0)}k`;
  return formatSGD(amount);
}
