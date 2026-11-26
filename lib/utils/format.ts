/**
 * Format utilities for currency, dimensions, dates, and order status labels
 */

export function formatCurrency(amount: number, currency: string = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatDimension(widthMm: number, heightMm: number): string {
  return `${Math.round(widthMm)} × ${Math.round(heightMm)} mm`;
}

export function formatDimensionInches(widthMm: number, heightMm: number): string {
  const wIn = (widthMm / 25.4).toFixed(1);
  const hIn = (heightMm / 25.4).toFixed(1);
  return `${wIn}" × ${hIn}"`;
}

export function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return dateString;
  }
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 KB";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
