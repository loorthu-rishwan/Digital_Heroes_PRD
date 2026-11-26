'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Eye,
  Save,
  Check,
  RotateCcw,
} from 'lucide-react';
import { ConfigurableProduct } from '@/types/products';

interface TopToolbarProps {
  product: ConfigurableProduct;
  designName: string;
  onDesignNameChange: (name: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToScreen: () => void;
  onResetCanvas: () => void;
  onOpenPreview: () => void;
  onSave: () => void;
  isSaving: boolean;
  saveStatus: 'saved' | 'saving' | 'unsaved' | 'error';
}

export function TopToolbar({
  product,
  designName,
  onDesignNameChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onResetCanvas,
  onOpenPreview,
  onSave,
  isSaving,
  saveStatus,
}: TopToolbarProps) {
  const [isEditingName, setIsEditingName] = useState(false);

  return (
    <header className="h-14 bg-white border-b border-studio-border px-4 flex items-center justify-between gap-3 shrink-0 shadow-sm z-30">
      {/* Left: Back & Document Title */}
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href={`/products/${product.slug}/configure`}
          className="p-1.5 rounded hover:bg-stone-100 text-stone-600 transition-colors"
          title="Back to Product Configurator"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="h-4 w-px bg-stone-200 hidden sm:block" />

        {/* Design Name Inline Editing */}
        <div className="flex items-center gap-2 min-w-0">
          {isEditingName ? (
            <input
              type="text"
              value={designName}
              onChange={(e) => onDesignNameChange(e.target.value)}
              onBlur={() => setIsEditingName(false)}
              onKeyDown={(e) => e.key === 'Enter' && setIsEditingName(false)}
              autoFocus
              className="px-2 py-0.5 text-xs font-mono font-bold bg-stone-50 border border-studio-orange rounded focus:outline-none text-studio-black"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingName(true)}
              className="text-xs font-mono font-bold text-studio-black hover:text-studio-orange transition-colors truncate max-w-[200px] sm:max-w-xs text-left"
              title="Click to rename design"
            >
              {designName || 'Untitled Artwork'}
            </button>
          )}

          {/* Autosave Status Pill */}
          <span className="hidden md:inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded">
            {saveStatus === 'saved' && (
              <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 flex items-center gap-1 px-1.5 py-0.2 rounded">
                <Check className="w-3 h-3" /> Saved
              </span>
            )}
            {saveStatus === 'saving' && (
              <span className="text-studio-orange bg-orange-50 border border-orange-200 animate-pulse px-1.5 py-0.2 rounded">
                Saving...
              </span>
            )}
            {saveStatus === 'unsaved' && (
              <span className="text-stone-500 bg-stone-100 px-1.5 py-0.2 rounded">
                • Unsaved
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.2 rounded">
                Save failed
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Center: History & Zoom Controls */}
      <div className="flex items-center gap-1 sm:gap-2">
        {/* Undo / Redo */}
        <div className="flex items-center bg-stone-100 p-0.5 rounded border border-stone-200">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className={`p-1.5 rounded transition-colors ${
              canUndo
                ? 'text-stone-700 hover:text-studio-black hover:bg-white'
                : 'text-stone-300 cursor-not-allowed'
            }`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            className={`p-1.5 rounded transition-colors ${
              canRedo
                ? 'text-stone-700 hover:text-studio-black hover:bg-white'
                : 'text-stone-300 cursor-not-allowed'
            }`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Zoom Group */}
        <div className="hidden sm:flex items-center bg-stone-100 p-0.5 rounded border border-stone-200 font-mono text-xs">
          <button
            type="button"
            onClick={onZoomOut}
            className="p-1.5 rounded text-stone-700 hover:bg-white"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-bold text-stone-700 text-[11px]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={onZoomIn}
            className="p-1.5 rounded text-stone-700 hover:bg-white"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitToScreen}
            className="p-1.5 rounded text-stone-700 hover:bg-white border-l border-stone-200"
            title="Fit Canvas to Viewport"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Reset Canvas */}
        <button
          type="button"
          onClick={onResetCanvas}
          className="p-1.5 rounded text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition-colors hidden lg:block"
          title="Reset Canvas Artwork"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: Preview & Save CTAs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenPreview}
          className="px-3 py-1.5 rounded text-xs font-mono font-medium border border-studio-border text-stone-700 hover:text-studio-black hover:border-stone-400 bg-white inline-flex items-center gap-1.5 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="px-3.5 py-1.5 rounded text-xs font-mono font-bold bg-studio-orange text-white hover:bg-[#E04812] inline-flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-70"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? 'Saving...' : 'Save Design'}</span>
        </button>
      </div>
    </header>
  );
}
