'use server';

import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth/server';
import { revalidatePath } from 'next/cache';

export interface CustomerAddressInput {
  fullName: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country?: string;
  phone: string;
  isDefaultShipping?: boolean;
  isDefaultBilling?: boolean;
}

export interface AddressActionResult {
  success: boolean;
  error?: string;
  addressId?: string;
}

/**
 * Creates a new saved customer address with ownership isolation
 */
export async function createAddressAction(input: CustomerAddressInput): Promise<AddressActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'You must be signed in to add addresses.' };
    }

    if (!input.fullName?.trim() || !input.addressLine1?.trim() || !input.city?.trim() || !input.postalCode?.trim() || !input.phone?.trim()) {
      return { success: false, error: 'Please fill in all required address fields.' };
    }

    const supabase = await createClient();

    // If marked as default shipping, unset previous default
    if (input.isDefaultShipping) {
      await supabase
        .from('customer_addresses')
        .update({ is_default_shipping: false })
        .eq('user_id', user.id);
    }

    // If marked as default billing, unset previous default
    if (input.isDefaultBilling) {
      await supabase
        .from('customer_addresses')
        .update({ is_default_billing: false })
        .eq('user_id', user.id);
    }

    const { data: newAddress, error: insertError } = await supabase
      .from('customer_addresses')
      .insert({
        user_id: user.id,
        full_name: input.fullName.trim(),
        company: input.company?.trim() || null,
        address_line1: input.addressLine1.trim(),
        address_line2: input.addressLine2?.trim() || null,
        city: input.city.trim(),
        state: input.state?.trim() || null,
        postal_code: input.postalCode.trim(),
        country: input.country?.trim() || 'United Kingdom',
        phone: input.phone.trim(),
        is_default_shipping: Boolean(input.isDefaultShipping),
        is_default_billing: Boolean(input.isDefaultBilling),
      })
      .select('id')
      .single();

    if (insertError || !newAddress) {
      return { success: false, error: insertError?.message || 'Database error creating address.' };
    }

    revalidatePath('/account/addresses');
    return { success: true, addressId: newAddress.id };
  } catch (err: unknown) {
    console.error('createAddressAction error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'An unexpected error occurred while saving address.',
    };
  }
}

/**
 * Updates an existing customer address with ownership check
 */
export async function updateAddressAction(
  id: string,
  input: CustomerAddressInput
): Promise<AddressActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'You must be signed in to update addresses.' };
    }

    const supabase = await createClient();

    // Verify ownership
    const { data: existing } = await supabase
      .from('customer_addresses')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();

    if (!existing || existing.user_id !== user.id) {
      return { success: false, error: 'Address not found or unauthorized.' };
    }

    // If setting default shipping, unset previous defaults
    if (input.isDefaultShipping) {
      await supabase
        .from('customer_addresses')
        .update({ is_default_shipping: false })
        .eq('user_id', user.id)
        .neq('id', id);
    }

    // If setting default billing, unset previous defaults
    if (input.isDefaultBilling) {
      await supabase
        .from('customer_addresses')
        .update({ is_default_billing: false })
        .eq('user_id', user.id)
        .neq('id', id);
    }

    const { error: updateError } = await supabase
      .from('customer_addresses')
      .update({
        full_name: input.fullName.trim(),
        company: input.company?.trim() || null,
        address_line1: input.addressLine1.trim(),
        address_line2: input.addressLine2?.trim() || null,
        city: input.city.trim(),
        state: input.state?.trim() || null,
        postal_code: input.postalCode.trim(),
        country: input.country?.trim() || 'United Kingdom',
        phone: input.phone.trim(),
        is_default_shipping: Boolean(input.isDefaultShipping),
        is_default_billing: Boolean(input.isDefaultBilling),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      return { success: false, error: updateError.message || 'Database error updating address.' };
    }

    revalidatePath('/account/addresses');
    return { success: true };
  } catch (err: unknown) {
    console.error('updateAddressAction error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'An unexpected error occurred.',
    };
  }
}

/**
 * Deletes a customer address with ownership check
 */
export async function deleteAddressAction(id: string): Promise<AddressActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'You must be signed in to delete addresses.' };
    }

    const supabase = await createClient();

    const { error: deleteError } = await supabase
      .from('customer_addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (deleteError) {
      return { success: false, error: deleteError.message || 'Database error deleting address.' };
    }

    revalidatePath('/account/addresses');
    return { success: true };
  } catch (err: unknown) {
    console.error('deleteAddressAction error:', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'An unexpected error occurred.',
    };
  }
}

/**
 * Sets an address as default shipping or default billing
 */
export async function setDefaultAddressAction(
  id: string,
  type: 'shipping' | 'billing'
): Promise<AddressActionResult> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: 'You must be signed in.' };
    }

    const supabase = await createClient();

    if (type === 'shipping') {
      await supabase
        .from('customer_addresses')
        .update({ is_default_shipping: false })
        .eq('user_id', user.id);

      await supabase
        .from('customer_addresses')
        .update({ is_default_shipping: true })
        .eq('id', id)
        .eq('user_id', user.id);
    } else {
      await supabase
        .from('customer_addresses')
        .update({ is_default_billing: false })
        .eq('user_id', user.id);

      await supabase
        .from('customer_addresses')
        .update({ is_default_billing: true })
        .eq('id', id)
        .eq('user_id', user.id);
    }

    revalidatePath('/account/addresses');
    return { success: true };
  } catch (err: unknown) {
    console.error('setDefaultAddressAction error:', err);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}
