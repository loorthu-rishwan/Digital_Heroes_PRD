import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';

export function HomeCta() {
  return (
    <section className="py-20 bg-studio-black text-white relative overflow-hidden">
      {/* Background Subtle Line Pattern */}
      <div className="absolute inset-0 dense-grid opacity-15 pointer-events-none" />

      <Container className="relative z-10">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm bg-stone-900 border border-stone-800 font-mono text-xs text-studio-orange uppercase tracking-wider mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-studio-orange" />
            <span>START YOUR PRODUCTION RUN</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            Ready to bring your print project to life?
          </h2>

          <p className="text-base sm:text-lg text-stone-300 max-w-2xl mb-10 leading-relaxed">
            Instant per-unit pricing, vector-constrained design editor, version-controlled proofs,
            and automated production files. Zero quote forms. Zero waiting.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mb-12">
            <Button
              href="/products"
              variant="primary"
              size="lg"
              icon={<ArrowUpRight className="w-5 h-5" />}
            >
              Configure & Price Products
            </Button>
            <Button
              href="/divisions"
              variant="outline"
              size="lg"
              className="bg-transparent text-white border-stone-700 hover:bg-stone-900"
            >
              Browse 6 Divisions
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-8 font-mono text-xs text-stone-400 border-t border-stone-800 pt-8 w-full">
            <span>• NO SUBSCRIPTION FEES</span>
            <span>• PER-ORDER INSTANT PRICING</span>
            <span>• DEDICATED PRE-PRESS SPECIALISTS</span>
          </div>
        </div>
      </Container>
    </section>
  );
}
