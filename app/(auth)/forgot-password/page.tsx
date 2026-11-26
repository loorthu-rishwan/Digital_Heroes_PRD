'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { requestPasswordResetAction } from '@/lib/auth/actions';

export default function ForgotPasswordPage() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await requestPasswordResetAction(formData);

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to send reset email.');
      } else {
        setSuccessMessage(
          result.message ||
            'If an account exists for this email address, a password reset link has been dispatched.'
        );
      }
    });
  };

  return (
    <div className="py-16 sm:py-24 bg-[#F5F3ED] flex items-center justify-center min-h-[calc(100vh-160px)]">
      <Container size="narrow">
        <div className="bg-white rounded-md border border-studio-border shadow-lifted p-8 sm:p-10 max-w-md mx-auto">
          <div className="mb-6">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-studio-gray hover:text-studio-black uppercase tracking-wider mb-4 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>

            <span className="font-mono text-xs uppercase tracking-wider text-studio-orange font-bold block">
              [ ACCOUNT RECOVERY ]
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black mt-1">
              Reset password.
            </h1>
            <p className="text-xs text-studio-gray font-mono mt-1">
              Enter your registered work email to receive password recovery instructions
            </p>
          </div>

          {/* Success Message Banner */}
          {successMessage && (
            <div className="mb-5 p-3 rounded bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-800 flex items-start gap-2 animate-in fade-in duration-150">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Message Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded bg-rose-50 border border-rose-200 text-xs font-mono text-rose-800 flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1.5"
              >
                Registered Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 rounded bg-[#FAF8F5] border border-studio-border text-sm text-studio-black placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-studio-orange focus:bg-white font-mono"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isPending}
              icon={<ArrowUpRight className="w-4 h-4" />}
            >
              Send Recovery Email
            </Button>
          </form>
        </div>
      </Container>
    </div>
  );
}
