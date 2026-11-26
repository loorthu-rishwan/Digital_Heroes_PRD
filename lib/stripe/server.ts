import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY && process.env.NODE_ENV === 'production') {
  console.warn('STRIPE_SECRET_KEY is not defined in environment variables.');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder_mock_key', {
  typescript: true,
});

/**
 * Formats a decimal currency amount (e.g. 19.99 GBP) to integer minor currency units (e.g. 1999 pence)
 */
export function formatAmountForStripe(amount: number, currency: string = 'gbp'): number {
  const numberFormat = new Intl.NumberFormat(['en-GB'], {
    style: 'currency',
    currency: currency.toUpperCase(),
    currencyDisplay: 'symbol',
  });
  const parts = numberFormat.formatToParts(amount);
  let hasDecimals = false;
  for (const part of parts) {
    if (part.type === 'decimal') {
      hasDecimals = true;
      break;
    }
  }
  return hasDecimals ? Math.round(amount * 100) : Math.round(amount);
}

/**
 * Formats integer minor currency units (e.g. 1999 pence) to decimal amount (e.g. 19.99 GBP)
 */
export function formatAmountFromStripe(amountInMinor: number, _currency: string = 'gbp'): number {
  return Number((amountInMinor / 100).toFixed(2));
}
