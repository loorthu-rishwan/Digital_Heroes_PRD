'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { signUpAction } from '@/lib/auth/actions';

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await signUpAction(formData);

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to create account. Please check your information.');
      } else {
        setSuccessMessage(
          result.message || 'Account created successfully! Redirecting to your dashboard...'
        );
        if (result.redirectTo) {
          setTimeout(() => {
            router.push(result.redirectTo!);
            router.refresh();
          }, 1500);
        }
      }
    });
  };

  return (
    <div className="py-16 sm:py-24 bg-[#F5F3ED] flex items-center justify-center min-h-[calc(100vh-160px)]">
      <Container size="narrow">
        <div className="bg-white rounded-md border border-studio-border shadow-lifted p-8 sm:p-10 max-w-md mx-auto">
          {/* Header */}
          <div className="mb-6">
            <span className="font-mono text-xs uppercase tracking-wider text-studio-orange font-bold">
              [ JOIN STUDIO // CUSTOMER REGISTRATION ]
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black mt-1">
              Create an account.
            </h1>
            <p className="text-xs text-studio-gray font-mono mt-1">
              Save custom print designs, track proofs & reorder in one click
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

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="fullName"
                className="block font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1.5"
              >
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                placeholder="Alex Morgan"
                className="w-full px-3.5 py-2.5 rounded bg-[#FAF8F5] border border-studio-border text-sm text-studio-black placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-studio-orange focus:bg-white font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1.5"
              >
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="alex@company.com"
                className="w-full px-3.5 py-2.5 rounded bg-[#FAF8F5] border border-studio-border text-sm text-studio-black placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-studio-orange focus:bg-white font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1.5"
              >
                Password (min 8 characters)
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded bg-[#FAF8F5] border border-studio-border text-sm text-studio-black placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-studio-orange focus:bg-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-studio-black focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded bg-[#FAF8F5] border border-studio-border text-sm text-studio-black placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-studio-orange focus:bg-white font-mono"
              />
            </div>

            {/* Terms Checkbox */}
            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  name="agreeTerms"
                  required
                  className="mt-1 h-4 w-4 rounded border-studio-border text-studio-orange focus:ring-studio-orange"
                />
                <span className="font-mono text-xs text-stone-600 leading-normal">
                  I agree to the Digital Heroes{' '}
                  <span className="text-studio-black underline font-semibold">Terms of Production</span>{' '}
                  and Privacy Policy.
                </span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isPending}
              icon={<ArrowUpRight className="w-4 h-4" />}
            >
              Create Customer Account
            </Button>
          </form>

          {/* Bottom Switch to Login */}
          <div className="mt-6 pt-5 border-t border-studio-border text-center font-mono text-xs text-stone-600">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-studio-orange hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
