/**
 * Digital Heroes Design Document Storage & Persistence Client
 * Manages Supabase database record saving, preview image upload, and localStorage autosave fallback.
 */

import { DesignCanvasSnapshot, PrintBounds } from '@/types/designs';

export interface SaveDesignPayload {
  designId?: string;
  productId: string;
  productSlug: string;
  name: string;
  configuration: {
    widthMm: number;
    heightMm: number;
    quantity: number;
    selectedChoices: Record<string, string>;
    selectedAddOns: string[];
    subtotal?: number;
  };
  bounds: PrintBounds;
  canvasSnapshot: DesignCanvasSnapshot;
  previewDataUrl?: string;
}

export interface SaveDesignResult {
  success: boolean;
  designId?: string;
  previewUrl?: string | null;
  isGuest?: boolean;
  error?: string;
}

/**
 * Saves or updates a design via the server API with localStorage backup.
 */
export async function saveDesignToCloud(payload: SaveDesignPayload): Promise<SaveDesignResult> {
  // Always update local cache first for instant resilience
  const localKey = `dh_draft_${payload.productSlug}`;
  try {
    localStorage.setItem(
      localKey,
      JSON.stringify({
        ...payload,
        savedAt: new Date().toISOString(),
      })
    );
  } catch {
    // LocalStorage quota exceeded or disabled
  }

  try {
    const res = await fetch('/api/designs/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      // If unauthorized, return clean guest status
      if (res.status === 401) {
        return {
          success: true,
          isGuest: true,
          designId: payload.designId || `local-${Date.now()}`,
          error: 'Saved locally. Please sign in to save permanently to your Digital Heroes account.',
        };
      }
      return { success: false, error: data.error || 'Failed to save design.' };
    }

    return {
      success: true,
      designId: data.designId,
      previewUrl: data.previewUrl,
      isGuest: false,
    };
  } catch {
    return {
      success: true,
      isGuest: true,
      designId: payload.designId || `local-${Date.now()}`,
      error: 'Network offline. Design saved to browser storage.',
    };
  }
}

/**
 * Retrieves cached local draft for a product if one exists.
 */
export function getLocalDraft(productSlug: string): SaveDesignPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`dh_draft_${productSlug}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

/**
 * Clears cached local draft after an order or manual reset.
 */
export function clearLocalDraft(productSlug: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`dh_draft_${productSlug}`);
  } catch {
    // Ignore error
  }
}
