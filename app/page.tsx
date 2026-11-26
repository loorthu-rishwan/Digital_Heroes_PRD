import React from 'react';
import { Hero } from '@/components/home/Hero';
import { DivisionGrid } from '@/components/home/DivisionGrid';
import { HowItWorks } from '@/components/home/HowItWorks';
import { Capabilities } from '@/components/home/Capabilities';
import { WorkGallery } from '@/components/home/WorkGallery';
import { HomeCta } from '@/components/home/HomeCta';

export default function HomePage() {
  return (
    <div className="flex flex-col w-full">
      <Hero />
      <DivisionGrid />
      <HowItWorks />
      <Capabilities />
      <WorkGallery />
      <HomeCta />
    </div>
  );
}
