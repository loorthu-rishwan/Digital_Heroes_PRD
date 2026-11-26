import { NextRequest, NextResponse } from 'next/server';
import { getProductBySlug } from '@/lib/catalogue/products';
import { calculateProductPricing, validateConfiguration } from '@/lib/pricing/calculator';
import { SelectedConfiguration } from '@/types/products';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productSlug, config } = body as {
      productSlug: string;
      config: SelectedConfiguration;
    };

    if (!productSlug || !config) {
      return NextResponse.json(
        { error: 'Missing productSlug or config in request body.' },
        { status: 400 }
      );
    }

    const product = await getProductBySlug(productSlug);
    if (!product) {
      return NextResponse.json(
        { error: `Product with slug "${productSlug}" was not found or is inactive.` },
        { status: 404 }
      );
    }

    // Server-side validation
    const validation = validateConfiguration(product, config);
    if (!validation.valid) {
      return NextResponse.json(
        {
          error: 'Configuration failed validation constraints.',
          details: validation.errors,
        },
        { status: 422 }
      );
    }

    // Authoritative pricing calculation
    const pricing = calculateProductPricing(product, config);

    return NextResponse.json({
      success: true,
      product: {
        id: product.id,
        slug: product.slug,
        name: product.name,
      },
      pricing,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
