import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { SaveDesignPayload } from '@/lib/editor/storage';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required to save designs permanently to your account.' },
        { status: 401 }
      );
    }

    const payload = (await request.json()) as SaveDesignPayload;

    if (!payload.productSlug || !payload.canvasSnapshot) {
      return NextResponse.json(
        { error: 'Missing required design parameters or canvas payload.' },
        { status: 400 }
      );
    }

    // Determine design ID
    const designId =
      payload.designId && !payload.designId.startsWith('local-')
        ? payload.designId
        : crypto.randomUUID();

    let previewStoragePath: string | null = null;
    let previewSignedUrl: string | null = null;

    // Handle preview image upload if provided as data URL
    if (payload.previewDataUrl && payload.previewDataUrl.startsWith('data:image')) {
      try {
        const matches = payload.previewDataUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const mime = matches[1];
          const base64Data = matches[2];
          const buffer = Buffer.from(base64Data, 'base64');

          previewStoragePath = `${user.id}/${designId}.png`;

          const { error: uploadError } = await supabase.storage
            .from('design-previews')
            .upload(previewStoragePath, buffer, {
              contentType: mime,
              upsert: true,
            });

          if (!uploadError) {
            // Generate signed URL valid for 30 days
            const { data: signedData } = await supabase.storage
              .from('design-previews')
              .createSignedUrl(previewStoragePath, 2592000);

            if (signedData?.signedUrl) {
              previewSignedUrl = signedData.signedUrl;
            }
          }
        }
      } catch {
        // Storage upload warning - continue design record save
      }
    }

    // Lookup product ID in Supabase if linked
    let dbProductId: string | null = null;
    const { data: productRow } = await supabase
      .from('products')
      .select('id')
      .eq('slug', payload.productSlug)
      .single();

    if (productRow?.id) {
      dbProductId = productRow.id;
    }

    // Structured JSON for canvas_data
    const canvasDataPayload = {
      version: '1.0',
      fabricJson: payload.canvasSnapshot.fabricJson,
      bounds: payload.bounds,
      configuration: payload.configuration,
      elementsCount: payload.canvasSnapshot.elementsCount,
      productSlug: payload.productSlug,
      savedAt: new Date().toISOString(),
    };

    // Upsert into public.designs table
    const { data: savedDesign, error: dbError } = await supabase
      .from('designs')
      .upsert({
        id: designId,
        user_id: user.id,
        product_id: dbProductId,
        name: payload.name || `${payload.productSlug} Design`,
        canvas_data: canvasDataPayload,
        preview_url: previewSignedUrl || previewStoragePath,
        status: 'saved',
        updated_at: new Date().toISOString(),
      })
      .select('id, name, status, preview_url, updated_at')
      .single();

    if (dbError) {
      return NextResponse.json(
        { error: `Database save failed: ${dbError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      designId: savedDesign.id,
      previewUrl: savedDesign.preview_url || previewSignedUrl,
      updatedAt: savedDesign.updated_at,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
