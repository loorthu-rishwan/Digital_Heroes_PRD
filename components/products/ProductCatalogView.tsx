'use client';

import React, { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, ArrowUpDown, X } from 'lucide-react';
import { ConfigurableProduct, ProductDivisionConfig } from '@/types/products';
import { ProductCard } from './ProductCard';

interface ProductCatalogViewProps {
  initialProducts: ConfigurableProduct[];
  divisions: ProductDivisionConfig[];
  defaultDivisionSlug?: string;
}

export function ProductCatalogView({
  initialProducts,
  divisions,
  defaultDivisionSlug,
}: ProductCatalogViewProps) {
  const [selectedDivision, setSelectedDivision] = useState<string>(defaultDivisionSlug || 'all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'name-asc'>('popular');

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = [...initialProducts];

    // Filter by division
    if (selectedDivision !== 'all') {
      result = result.filter((p) => p.divisionSlug === selectedDivision);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.options.some(
            (o) =>
              o.name.toLowerCase().includes(q) ||
              o.choices.some((c) => c.name.toLowerCase().includes(q))
          )
      );
    }

    // Sort
    if (sortBy === 'price-asc') {
      result.sort((a, b) => a.basePrice - b.basePrice);
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => b.basePrice - a.basePrice);
    } else if (sortBy === 'name-asc') {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      result.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }

    return result;
  }, [initialProducts, selectedDivision, searchQuery, sortBy]);

  // Product counts per division
  const counts = useMemo(() => {
    const map: Record<string, number> = { all: initialProducts.length };
    for (const p of initialProducts) {
      map[p.divisionSlug] = (map[p.divisionSlug] || 0) + 1;
    }
    return map;
  }, [initialProducts]);

  return (
    <div>
      {/* Controls Bar: Search & Sort */}
      <div className="bg-white rounded-md border border-studio-border p-4 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products by material, finish, or name..."
            className="w-full pl-9 pr-9 py-2 text-sm bg-stone-50 border border-stone-200 rounded focus:outline-none focus:border-studio-orange focus:bg-white text-stone-800 placeholder:text-stone-400 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2 shrink-0">
          <ArrowUpDown className="w-4 h-4 text-stone-400" />
          <label htmlFor="sort-by" className="text-xs font-mono text-stone-500 uppercase">
            SORT:
          </label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="text-xs font-mono font-medium py-2 px-3 bg-stone-50 border border-stone-200 rounded text-stone-800 focus:outline-none focus:border-studio-orange"
          >
            <option value="popular">Most Popular</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Product Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Division Filter Badges / Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-studio-border">
        <button
          onClick={() => setSelectedDivision('all')}
          className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
            selectedDivision === 'all'
              ? 'bg-studio-black text-white shadow-sm'
              : 'bg-white border border-studio-border text-stone-600 hover:border-studio-orange hover:text-studio-black'
          }`}
        >
          <span>All Divisions</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              selectedDivision === 'all' ? 'bg-stone-700 text-stone-200' : 'bg-stone-100 text-stone-500'
            }`}
          >
            {counts.all}
          </span>
        </button>

        {divisions.map((div) => {
          const isSelected = selectedDivision === div.slug;
          return (
            <button
              key={div.id}
              onClick={() => setSelectedDivision(div.slug)}
              className={`px-3 py-1.5 rounded text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-studio-orange text-white font-bold shadow-sm'
                  : 'bg-white border border-studio-border text-stone-600 hover:border-studio-orange hover:text-studio-black'
              }`}
            >
              <span>{div.name}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-orange-800 text-white' : 'bg-stone-100 text-stone-500'
                }`}
              >
                {counts[div.slug] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Results Meta */}
      <div className="flex items-center justify-between mb-6 text-xs font-mono text-stone-500">
        <div>
          SHOWING <span className="font-bold text-studio-black">{filteredProducts.length}</span> OF{' '}
          {initialProducts.length} SPECIFICATIONS
          {selectedDivision !== 'all' && (
            <span className="ml-2 text-studio-orange font-semibold">
              {" // "}{divisions.find((d) => d.slug === selectedDivision)?.name}
            </span>
          )}
        </div>
        {searchQuery && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedDivision('all');
            }}
            className="text-studio-orange hover:underline font-bold"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-md border border-dashed border-studio-border p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-studio-black mb-1">No matching products found</h3>
          <p className="text-sm text-stone-500 max-w-md mx-auto mb-6">
            We couldn&apos;t find any specifications matching &quot;{searchQuery}&quot;. Try adjusting your keywords or clearing the division filter.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedDivision('all');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-studio-black text-white text-xs font-mono font-bold hover:bg-stone-800 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
