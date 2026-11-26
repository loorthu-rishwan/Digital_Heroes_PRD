'use client';

import React, { useState } from 'react';
import { CreditCard, RefreshCw, AlertCircle } from 'lucide-react';
import { createStripeCheckoutSessionAction } from '@/lib/stripe/actions';

interface RetryPaymentButtonProps {
  orderId: string;
}

export function RetryPaymentButton({ orderId }: RetryPaymentButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRetry = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await createStripeCheckoutSessionAction(orderId);
      if (result.success && result.url) {
        window.location.href = result.url;
      } else {
        setError(result.error || 'Failed to start payment session. Please try again.');
        setIsLoading(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'A network error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-3 w-full">
      {error && (
        <div className="p-3 rounded bg-rose-50 border border-rose-200 text-rose-800 font-mono text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handleRetry}
        disabled={isLoading}
        className={`w-full py-3.5 px-6 rounded font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md ${
          isLoading
            ? 'bg-stone-300 text-stone-500 cursor-wait'
            : 'bg-studio-orange text-white hover:bg-[#E04812] active:scale-[0.99]'
        }`}
      >
        {isLoading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Connecting to Secure Checkout...</span>
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4" />
            <span>Complete Payment with Stripe</span>
          </>
        )}
      </button>
    </div>
  );
}
