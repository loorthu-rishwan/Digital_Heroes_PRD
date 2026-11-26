import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { validateUploadedFile, sanitizeSvgString } from '@/lib/editor/sanitize';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file was uploaded.' }, { status: 400 });
    }

    // Validate size and MIME
    const validation = validateUploadedFile(file);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 422 });
    }

    const fileBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(fileBuffer);

    // If SVG, perform sanitization
    let processedBuffer = buffer;
    if (validation.isSvg) {
      try {
        const rawSvg = buffer.toString('utf-8');
        const sanitizedSvg = sanitizeSvgString(rawSvg);
        processedBuffer = Buffer.from(sanitizedSvg, 'utf-8');
      } catch (err) {
        return NextResponse.json(
          { error: `SVG parsing error: ${err instanceof Error ? err.message : 'Invalid SVG'}` },
          { status: 422 }
        );
      }
    }

    // Check authentication
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Generate safe base64 Data URL for immediate in-browser canvas usage
    const mimeType = file.type || (validation.isSvg ? 'image/svg+xml' : 'image/png');
    const dataUrl = `data:${mimeType};base64,${processedBuffer.toString('base64')}`;

    let remoteStorageUrl: string | null = null;

    // If user is logged in, optionally persist file to customer-artwork bucket
    if (user?.id) {
      const ext = file.name.split('.').pop() || 'png';
      const storagePath = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('customer-artwork')
        .upload(storagePath, processedBuffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (!uploadError && uploadData) {
        // Create signed URL valid for 24 hours
        const { data: signedData } = await supabase.storage
          .from('customer-artwork')
          .createSignedUrl(storagePath, 86400);

        if (signedData?.signedUrl) {
          remoteStorageUrl = signedData.signedUrl;
        }
      }
    }

    return NextResponse.json({
      success: true,
      fileName: file.name,
      fileSize: file.size,
      mimeType,
      dataUrl,
      remoteUrl: remoteStorageUrl,
      isSvg: validation.isSvg,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
