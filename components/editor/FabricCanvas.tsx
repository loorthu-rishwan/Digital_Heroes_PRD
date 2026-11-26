'use client';

import React, { useEffect, useRef } from 'react';
import * as fabric from 'fabric';
import { ConfigurableProduct } from '@/types/products';
import { CanvasDisplaySettings } from '@/types/designs';
import {
  calculateCanvasPixelDimensions,
  mmToPixels,
} from '@/lib/editor/math';
import { setupCanvasControls } from '@/lib/editor/fabric-helpers';

interface FabricCanvasProps {
  product: ConfigurableProduct;
  widthMm: number;
  heightMm: number;
  displaySettings: CanvasDisplaySettings;
  onCanvasReady: (canvas: fabric.Canvas) => void;
  onSelectionChange: (selectedObject: fabric.FabricObject | null) => void;
  onCanvasModified: () => void;
}

export function FabricCanvas({
  product,
  widthMm,
  heightMm,
  displaySettings,
  onCanvasReady,
  onSelectionChange,
  onCanvasModified,
}: FabricCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);

  const bleedMm = product.bleedMm || 2.0;
  const safeZoneMm = product.safeZoneMm || 3.0;

  // Compute pixel dimensions
  const dims = calculateCanvasPixelDimensions(widthMm, heightMm, bleedMm);
  const safeZoneOffsetPx = mmToPixels(safeZoneMm);

  useEffect(() => {
    if (!canvasElRef.current) return;

    // 1. Initialize Fabric.js Canvas
    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: dims.totalWidthPx,
      height: dims.totalHeightPx,
      backgroundColor: displaySettings.backgroundColor || '#FFFFFF',
      preserveObjectStacking: true,
      stopContextMenu: true,
      fireRightClick: true,
    });

    setupCanvasControls(canvas);
    fabricRef.current = canvas;
    onCanvasReady(canvas);

    // 2. Attach Event Handlers
    const handleSelection = () => {
      const active = canvas.getActiveObject() || null;
      onSelectionChange(active);
    };

    const handleModified = () => {
      onCanvasModified();
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', () => onSelectionChange(null));
    canvas.on('object:modified', handleModified);
    canvas.on('object:added', handleModified);
    canvas.on('object:removed', handleModified);

    // Cleanup on unmount
    return () => {
      canvas.off('selection:created', handleSelection);
      canvas.off('selection:updated', handleSelection);
      canvas.off('selection:cleared');
      canvas.off('object:modified', handleModified);
      canvas.off('object:added', handleModified);
      canvas.off('object:removed', handleModified);
      canvas.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dims.totalWidthPx, dims.totalHeightPx]);

  // Keep background color synchronized
  useEffect(() => {
    if (fabricRef.current) {
      fabricRef.current.backgroundColor = displaySettings.backgroundColor;
      fabricRef.current.renderAll();
    }
  }, [displaySettings.backgroundColor]);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center p-8 select-none"
      style={{
        minWidth: `${dims.totalWidthPx * displaySettings.zoom + 80}px`,
        minHeight: `${dims.totalHeightPx * displaySettings.zoom + 80}px`,
      }}
    >
      {/* Zoomable Canvas Wrapper */}
      <div
        className="relative shadow-2xl transition-transform duration-75 origin-center"
        style={{
          width: `${dims.totalWidthPx}px`,
          height: `${dims.totalHeightPx}px`,
          transform: `scale(${displaySettings.zoom})`,
        }}
      >
        {/* Actual Fabric.js HTML5 Canvas Element */}
        <canvas ref={canvasElRef} />

        {/* ---------------------------------------------------------------- */}
        {/* OVERLAY PRINT GUIDES (Pointer-events none so they never capture) */}
        {/* ---------------------------------------------------------------- */}
        <div className="absolute inset-0 pointer-events-none z-20">
          {/* 1. Bleed Zone Outer Border */}
          {displaySettings.showBleed && (
            <div
              className="absolute inset-0 border border-dashed border-red-500/80"
              title="Bleed Boundary (Keep background graphics extending here)"
            >
              <span className="absolute top-1 left-1.5 font-mono text-[9px] uppercase font-bold text-red-600 bg-red-50/90 px-1 py-0.2 rounded border border-red-200">
                BLEED +{bleedMm}mm
              </span>
            </div>
          )}

          {/* 2. Trim / Cut Line (Exact finished product size) */}
          <div
            className="absolute border border-stone-800"
            style={{
              left: `${dims.bleedOffsetPx}px`,
              top: `${dims.bleedOffsetPx}px`,
              width: `${dims.trimWidthPx}px`,
              height: `${dims.trimHeightPx}px`,
            }}
            title="Trim Edge (Final cut line of product)"
          >
            {displaySettings.showDimensions && (
              <>
                {/* Width Label Top */}
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 font-mono text-[10px] font-bold text-stone-700 bg-white/95 px-1.5 py-0.5 rounded shadow-sm border border-stone-200 whitespace-nowrap">
                  {widthMm} mm
                </div>
                {/* Height Label Left */}
                <div className="absolute top-1/2 -left-8 -translate-y-1/2 -rotate-90 font-mono text-[10px] font-bold text-stone-700 bg-white/95 px-1.5 py-0.5 rounded shadow-sm border border-stone-200 whitespace-nowrap">
                  {heightMm} mm
                </div>
              </>
            )}
          </div>

          {/* 3. Safe Margin Zone (Text & essential logos must stay inside) */}
          {displaySettings.showSafeZone && (
            <div
              className="absolute border border-dashed border-emerald-500/90"
              style={{
                left: `${dims.bleedOffsetPx + safeZoneOffsetPx}px`,
                top: `${dims.bleedOffsetPx + safeZoneOffsetPx}px`,
                width: `${Math.max(10, dims.trimWidthPx - safeZoneOffsetPx * 2)}px`,
                height: `${Math.max(10, dims.trimHeightPx - safeZoneOffsetPx * 2)}px`,
              }}
              title="Safe Zone (Keep critical text & logos inside)"
            >
              <span className="absolute bottom-1 right-1.5 font-mono text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50/90 px-1 py-0.2 rounded border border-emerald-200">
                SAFE ZONE
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
