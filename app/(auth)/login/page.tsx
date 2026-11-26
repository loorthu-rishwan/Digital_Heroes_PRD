'use client';

import React, { Suspense, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpRight, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { signInAction } from '@/lib/auth/actions';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') || '';
  const successParam = searchParams.get('success');
  const errorParam = searchParams.get('error');

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    errorParam === 'admin_access_required'
      ? 'Administrator privileges are required to access that console area.'
      : errorParam === 'auth_verification_failed'
      ? 'The authentication link was invalid or has expired. Please sign in again.'
      : null
  );
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const formData = new FormData(e.currentTarget);
    formData.set('redirectTo', redirectTo);

    startTransition(async () => {
      const result = await signInAction(formData);
      if (!result.success) {
        setErrorMessage(result.error || 'Failed to sign in. Please verify your credentials.');
      } else if (result.redirectTo) {
        router.push(result.redirectTo);
        router.refresh();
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
              [ AUTH // PORTAL LOGIN ]
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black mt-1">
              Welcome back.
            </h1>
            <p className="text-xs text-studio-gray font-mono mt-1">
              Access your customer portal or internal production dashboard
            </p>
          </div>

          {/* Success Message Banner */}
          {successParam === 'password_updated' && (
            <div className="mb-5 p-3 rounded bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Password updated successfully. Please sign in with your new credentials.</span>
            </div>
          )}

          {/* Error Message Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded bg-rose-50 border border-rose-200 text-xs font-mono text-rose-800 flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1.5"
              >
                Work Email Address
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

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="font-mono text-xs uppercase tracking-wider text-stone-700 font-semibold"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="font-mono text-[11px] text-studio-gray hover:text-studio-orange transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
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

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isPending}
              icon={<ArrowUpRight className="w-4 h-4" />}
            >
              Sign In
            </Button>
          </form>

          {/* Bottom Switch to Register */}
          <div className="mt-6 pt-5 border-t border-studio-border text-center font-mono text-xs text-stone-600">
            Don&apos;t have an account yet?{' '}
            <Link href="/register" className="font-bold text-studio-orange hover:underline">
              Register here
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 bg-[#F5F3ED] flex items-center justify-center min-h-[calc(100vh-160px)]">
          <div className="font-mono text-xs uppercase tracking-wider text-studio-gray animate-pulse">
            Loading authentication portal...
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
