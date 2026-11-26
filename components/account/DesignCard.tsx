'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, Trash2, Printer } from 'lucide-react';
import { formatDate, formatDimension } from '@/lib/utils/format';
import { deleteDesignAction } from '@/lib/designs/actions';

interface DesignCardProps {
  design: {
    id: string;
    name: string;
    preview_url: string | null;
    status: string;
    updated_at: string;
    canvas_data: Record<string, unknown>;
  };
}

export function DesignCard({ design }: DesignCardProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const canvasData = (design.canvas_data || {}) as Record<string, unknown>;
  const productSlug = (canvasData.productSlug as string) || 'custom-die-cut-stickers';
  const bounds = (canvasData.bounds || {}) as Record<string, unknown>;
  const widthMm = Number(bounds.widthMm) || 0;
  const heightMm = Number(bounds.heightMm) || 0;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await deleteDesignAction(design.id);
      if (res.success) {
        if (res.isArchived) {
          alert(res.error);
        }
        router.refresh();
      } else {
        alert(res.error || 'Failed to delete design.');
      }
    } catch {
      alert('Network error while deleting design.');
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-studio-border p-4 shadow-sm flex flex-col justify-between hover:border-studio-orange transition-all group">
      <div className="space-y-3">
        {/* Preview Thumbnail */}
        <div className="w-full h-44 rounded-md bg-[#FAF8F5] border border-studio-border flex items-center justify-center overflow-hidden relative">
          {design.preview_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={design.preview_url}
              alt={design.name}
              className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="text-center p-4">
              <Printer className="w-10 h-10 text-stone-300 mx-auto mb-1" />
              <span className="font-mono text-[10px] text-stone-400">Artwork Preview</span>
            </div>
          )}

          {/* Status Badge */}
          <div className="absolute top-2 right-2">
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/90 border border-studio-border text-stone-700 font-bold uppercase shadow-sm">
              {design.status || 'Saved'}
            </span>
          </div>
        </div>

        {/* Design Info */}
        <div>
          <h3 className="font-bold text-sm text-studio-black truncate group-hover:text-studio-orange transition-colors">
            {design.name}
          </h3>
          <div className="font-mono text-xs text-stone-500 mt-0.5 space-y-0.5">
            {widthMm > 0 && heightMm > 0 && (
              <div>Format: {formatDimension(widthMm, heightMm)}</div>
            )}
            <div>Last modified: {formatDate(design.updated_at)}</div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 mt-4 border-t border-stone-100 flex items-center justify-between gap-2">
        <Link
          href={`/design/${productSlug}?designId=${design.id}`}
          className="flex-1 py-2 px-3 rounded bg-studio-black text-white hover:bg-stone-800 font-mono text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Open Editor</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        {showConfirm ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleDelete}
              className="px-2 py-1.5 rounded bg-rose-600 text-white font-mono text-[11px] font-bold hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {isDeleting ? '...' : 'Confirm'}
            </button>
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              className="px-2 py-1.5 rounded border border-studio-border text-stone-600 font-mono text-[11px] hover:bg-stone-100"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className="p-2 rounded border border-studio-border text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Delete this artwork"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
