import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Home, Search } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-20 px-4 bg-studio-bg">
      <Container size="narrow">
        <div className="bg-white rounded-md border border-studio-border shadow-lifted p-8 sm:p-12 text-center max-w-lg mx-auto">
          <span className="font-mono text-xs uppercase tracking-widest text-studio-orange font-bold block mb-2">
            [ 404 — ERROR NOT FOUND ]
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-studio-black tracking-tight mb-3">
            Out of print.
          </h1>
          <p className="text-sm font-mono text-studio-gray mb-8 leading-relaxed">
            The page or artwork specification you requested could not be located in our production catalog or has been moved.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/" className="w-full sm:w-auto">
              <Button variant="primary" size="md" icon={<Home className="w-4 h-4" />} className="w-full sm:w-auto">
                Return Home
              </Button>
            </Link>
            <Link href="/products" className="w-full sm:w-auto">
              <Button variant="outline" size="md" icon={<Search className="w-4 h-4" />} className="w-full sm:w-auto">
                Browse Products
              </Button>
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
