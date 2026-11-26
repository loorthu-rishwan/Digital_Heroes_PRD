'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';

export interface AdminActionResult {
  success: boolean;
  message: string;
  id?: string;
  error?: string;
}

/**
 * Creates or updates a product in the catalogue.
 * Validates unique slug, positive base price, and valid division.
 */
export async function saveProductAction(formData: FormData): Promise<AdminActionResult> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized. Admin credentials required.', error: 'unauthorized' };
    }

    const productId = formData.get('productId') as string | null;
    const name = (formData.get('name') as string || '').trim();
    const slug = (formData.get('slug') as string || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const divisionId = formData.get('divisionId') as string;
    const description = (formData.get('description') as string || '').trim();
    const shortDescription = (formData.get('shortDescription') as string || '').trim();
    const basePrice = parseFloat(formData.get('basePrice') as string || '0');
    const minQuantity = parseInt(formData.get('minQuantity') as string || '1', 10);
    const leadTimeDays = parseInt(formData.get('leadTimeDays') as string || '3', 10);
    const isActive = formData.get('isActive') === 'on' || formData.get('isActive') === 'true';
    const isFeatured = formData.get('isFeatured') === 'on' || formData.get('isFeatured') === 'true';
    const imageUrl = (formData.get('imageUrl') as string || '').trim() || null;

    if (!name) return { success: false, message: 'Product name is required.', error: 'missing_name' };
    if (!slug) return { success: false, message: 'Valid slug is required.', error: 'missing_slug' };
    if (!divisionId) return { success: false, message: 'Valid product division is required.', error: 'missing_division' };
    if (isNaN(basePrice) || basePrice < 0) {
      return { success: false, message: 'Base price must be a non-negative number.', error: 'invalid_price' };
    }

    const admin = createAdminClient();

    // Verify unique slug
    const { data: existingSlug } = await admin
      .from('products')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();

    if (existingSlug && existingSlug.id !== productId) {
      return {
        success: false,
        message: `A product with slug "${slug}" already exists in the catalogue. Slugs must be unique.`,
        error: 'duplicate_slug',
      };
    }

    const nowIso = new Date().toISOString();

    if (productId) {
      // Fetch current configuration_schema to merge extra attributes
      const { data: currentProduct } = await admin
        .from('products')
        .select('configuration_schema')
        .eq('id', productId)
        .single();

      const existingConfig = (currentProduct?.configuration_schema as Record<string, unknown>) || {};
      const updatedConfig = {
        ...existingConfig,
        shortDescription,
        minQuantity,
        leadTimeDays,
        isFeatured,
        imageUrl,
      };

      // Update
      const { error: updateError } = await admin
        .from('products')
        .update({
          name,
          slug,
          division_id: divisionId,
          description,
          base_price: basePrice,
          is_active: isActive,
          configuration_schema: updatedConfig,
          updated_at: nowIso,
        })
        .eq('id', productId);

      if (updateError) {
        return { success: false, message: `Database update failed: ${updateError.message}`, error: updateError.message };
      }
    } else {
      // Insert
      const { data: inserted, error: insertError } = await admin
        .from('products')
        .insert({
          name,
          slug,
          division_id: divisionId,
          description,
          base_price: basePrice,
          is_active: isActive,
          configuration_schema: {
            dimensions: { minWidth: 20, maxWidth: 600, minHeight: 20, maxHeight: 600 },
            materials: [],
            shortDescription,
            minQuantity,
            leadTimeDays,
            isFeatured,
            imageUrl,
          },
          pricing_rules: { baseRate: basePrice, areaRate: 0.001 },
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select('id')
        .single();

      if (insertError || !inserted) {
        return { success: false, message: `Database insert failed: ${insertError?.message}`, error: insertError?.message };
      }
    }

    revalidatePath('/admin');
    revalidatePath('/admin/products');
    revalidatePath('/products');
    revalidatePath(`/products/${slug}`);

    return {
      success: true,
      message: productId
        ? `Product "${name}" successfully updated.`
        : `Product "${name}" successfully added to catalogue.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: `System error: ${errorMsg}`, error: errorMsg };
  }
}

/**
 * Toggles product active state. Uses deactivation instead of hard-delete to safeguard historical orders.
 */
export async function toggleProductActiveAction(productId: string, isActive: boolean): Promise<AdminActionResult> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized.', error: 'unauthorized' };
    }

    const admin = createAdminClient();

    const { error } = await admin
      .from('products')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', productId);

    if (error) {
      return { success: false, message: error.message, error: error.message };
    }

    revalidatePath('/admin/products');
    revalidatePath('/products');

    return {
      success: true,
      message: isActive ? 'Product activated in customer catalogue.' : 'Product deactivated and archived.',
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: errorMsg, error: errorMsg };
  }
}

/**
 * Updates a product division.
 */
export async function updateDivisionAction(formData: FormData): Promise<AdminActionResult> {
  try {
    const session = await requireAdmin();
    if (!session || !session.isAdmin) {
      return { success: false, message: 'Unauthorized.', error: 'unauthorized' };
    }

    const divisionId = formData.get('divisionId') as string;
    const name = (formData.get('name') as string || '').trim();
    const description = (formData.get('description') as string || '').trim();
    const displayOrder = parseInt(formData.get('displayOrder') as string || '0', 10);
    const isActive = formData.get('isActive') === 'on' || formData.get('isActive') === 'true';

    if (!divisionId || !name) {
      return { success: false, message: 'Division ID and Name are required.', error: 'missing_fields' };
    }

    const admin = createAdminClient();

    const { error } = await admin
      .from('product_divisions')
      .update({
        name,
        description,
        display_order: displayOrder,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq('id', divisionId);

    if (error) {
      return { success: false, message: error.message, error: error.message };
    }

    revalidatePath('/admin/divisions');
    revalidatePath('/divisions');
    revalidatePath('/');

    return {
      success: true,
      message: `Division "${name}" updated successfully.`,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, message: errorMsg, error: errorMsg };
  }
}
