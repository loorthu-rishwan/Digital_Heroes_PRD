/**
 * Digital Heroes Catalogue Data Access Layer
 * Seamlessly interfaces with Supabase with automated fallback to the in-code product master.
 * Enables zero-downtime development, static rendering, and instant resilience.
 */

import { ALL_PRODUCTS, PRODUCT_DIVISIONS } from '@/config/products';
import { ConfigurableProduct, ProductDivisionConfig } from '@/types/products';
import { createClient } from '@/lib/supabase/server';

export interface ProductQueryFilters {
  divisionSlug?: string;
  search?: string;
  sortBy?: 'popular' | 'price-asc' | 'price-desc' | 'name-asc';
}

/**
 * Returns all 6 product divisions.
 */
export async function getDivisions(): Promise<ProductDivisionConfig[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('product_divisions')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (!error && data && data.length > 0) {
      // Merge with rich division config metadata
      return PRODUCT_DIVISIONS.map((localDiv) => {
        const remoteDiv = data.find((d: { slug: string }) => d.slug === localDiv.slug);
        if (remoteDiv) {
          return {
            ...localDiv,
            name: remoteDiv.name || localDiv.name,
            description: remoteDiv.description || localDiv.description,
          };
        }
        return localDiv;
      });
    }
  } catch {
    // Database fallback
  }

  return PRODUCT_DIVISIONS;
}

/**
 * Returns a single division by slug along with its products.
 */
export async function getDivisionBySlug(
  slug: string
): Promise<{ division: ProductDivisionConfig | null; products: ConfigurableProduct[] }> {
  const divisions = await getDivisions();
  const division = divisions.find((d) => d.slug === slug) || null;
  if (!division) {
    return { division: null, products: [] };
  }

  const products = await getProducts({ divisionSlug: slug });
  return { division, products };
}

/**
 * Returns all active products filtered and sorted.
 */
export async function getProducts(filters: ProductQueryFilters = {}): Promise<ConfigurableProduct[]> {
  const { divisionSlug, search, sortBy = 'popular' } = filters;
  let products = [...ALL_PRODUCTS];

  // Try fetching remote products if available
  try {
    const supabase = await createClient();
    let query = supabase.from('products').select('*, product_divisions(slug)').eq('is_active', true);
    if (divisionSlug) {
      const { data: divData } = await supabase.from('product_divisions').select('id').eq('slug', divisionSlug).single();
      if (divData?.id) {
        query = query.eq('division_id', divData.id);
      }
    }

    const { data: remoteProducts, error } = await query;
    if (!error && remoteProducts && remoteProducts.length > 0) {
      // Re-hydrate remote products or merge configuration_schema
      products = remoteProducts.map((rp: {
        id: string;
        slug: string;
        name: string;
        description: string | null;
        base_price: number;
        configuration_schema: Record<string, unknown>;
        pricing_rules: Record<string, unknown>;
        product_divisions?: { slug: string };
      }) => {
        const matchedLocal = ALL_PRODUCTS.find((p) => p.slug === rp.slug);
        if (matchedLocal) {
          return {
            ...matchedLocal,
            name: rp.name || matchedLocal.name,
            description: rp.description || matchedLocal.description,
            basePrice: Number(rp.base_price) || matchedLocal.basePrice,
          };
        }
        // Minimal fallback for newly created db products
        return {
          id: rp.id,
          divisionSlug: rp.product_divisions?.slug || divisionSlug || 'labels-stickers',
          slug: rp.slug,
          name: rp.name,
          subtitle: '',
          description: rp.description || '',
          dimensions: { minWidthMm: 25, maxWidthMm: 500, minHeightMm: 25, maxHeightMm: 500, defaultWidthMm: 75, defaultHeightMm: 75 },
          basePrice: Number(rp.base_price) || 10,
          pricePerSqMm: 0.0015,
          volumeDiscounts: [{ minQuantity: 50, discountPercentage: 10 }],
          options: [],
          allowVariableData: false,
          bleedMm: 2,
          safeZoneMm: 3,
        } as ConfigurableProduct;
      });
    }
  } catch {
    // Graceful fallback to ALL_PRODUCTS
  }

  // Filter by division
  if (divisionSlug) {
    products = products.filter((p) => p.divisionSlug === divisionSlug);
  }

  // Filter by search keyword
  if (search && search.trim() !== '') {
    const q = search.toLowerCase().trim();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.options.some((o) => o.name.toLowerCase().includes(q) || o.choices.some((c) => c.name.toLowerCase().includes(q)))
    );
  }

  // Sort
  if (sortBy === 'price-asc') {
    products.sort((a, b) => a.basePrice - b.basePrice);
  } else if (sortBy === 'price-desc') {
    products.sort((a, b) => b.basePrice - a.basePrice);
  } else if (sortBy === 'name-asc') {
    products.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    // 'popular' default: popular first, then name
    products.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
  }

  return products;
}

/**
 * Returns a single product by slug.
 */
export async function getProductBySlug(slug: string): Promise<ConfigurableProduct | null> {
  const localMatch = ALL_PRODUCTS.find((p) => p.slug === slug);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .select('*, product_divisions(slug)')
      .eq('slug', slug)
      .eq('is_active', true)
      .single();

    if (!error && data) {
      if (localMatch) {
        return {
          ...localMatch,
          name: data.name || localMatch.name,
          description: data.description || localMatch.description,
          basePrice: Number(data.base_price) || localMatch.basePrice,
        };
      }
    }
  } catch {
    // Database fallback
  }

  return localMatch || null;
}
