import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { validateAndRecalculateCart } from '@/lib/cart/server-validation';
import { CartItem } from '@/types/orders';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const items = (body?.items || []) as CartItem[];

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const result = await validateAndRecalculateCart(items, user?.id);

    if (!result.valid) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      verifiedItems: result.verifiedItems,
      summary: result.summary,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Cart validation error';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
