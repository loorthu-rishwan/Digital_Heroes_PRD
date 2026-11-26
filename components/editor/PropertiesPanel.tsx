'use client';

import React from 'react';
import * as fabric from 'fabric';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Trash2,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Layers,
  FlipHorizontal,
  FlipVertical,
} from 'lucide-react';
import {
  CustomFabricObject,
  duplicateActiveObject,
  deleteActiveObject,
  toggleObjectLock,
  alignObject,
} from '@/lib/editor/fabric-helpers';
import { COLOR_PRESETS, CURATED_FONTS, calculateEffectiveDpi, pixelsToMm } from '@/lib/editor/math';

interface PropertiesPanelProps {
  canvas: fabric.Canvas | null;
  activeObject: fabric.FabricObject | null;
  bleedOffsetPx: number;
  trimWidthPx: number;
  trimHeightPx: number;
  onModified: () => void;
}

export function PropertiesPanel({
  canvas,
  activeObject,
  bleedOffsetPx,
  trimWidthPx,
  trimHeightPx,
  onModified,
}: PropertiesPanelProps) {
  if (!activeObject || !canvas) {
    return (
      <div className="p-6 text-center text-stone-500 font-mono text-xs space-y-3">
        <div className="w-10 h-10 rounded-full bg-stone-100 border border-stone-200 text-stone-400 flex items-center justify-center mx-auto">
          <Layers className="w-5 h-5" />
        </div>
        <div className="font-bold text-stone-700">No Object Selected</div>
        <p className="text-[11px] text-stone-400 leading-relaxed">
          Click any text, image, or shape on the canvas to configure typography, colors, layers, and print alignments.
        </p>
      </div>
    );
  }

  const customObj = activeObject as CustomFabricObject;
  const isLocked = !!customObj.isLocked;
  const isTextbox = activeObject.type === 'textbox' || activeObject instanceof fabric.Textbox;
  const isImage = activeObject.type === 'image' || activeObject instanceof fabric.FabricImage;

  // Read current object values
  const currentFill = (activeObject.get('fill') as string) || '#171717';
  const currentOpacity = Math.round((activeObject.get('opacity') ?? 1) * 100);
  const currentFontFamily = (activeObject.get('fontFamily') as string) || 'Inter';
  const currentFontSize = (activeObject.get('fontSize') as number) || 24;
  const currentFontWeight = (activeObject.get('fontWeight') as string | number) || 'normal';
  const currentTextAlign = (activeObject.get('textAlign') as string) || 'left';

  // Effective DPI for image
  let imageDpiInfo: ReturnType<typeof calculateEffectiveDpi> | null = null;
  if (isImage) {
    const naturalW = (activeObject as fabric.FabricImage).getOriginalSize().width;
    const naturalH = (activeObject as fabric.FabricImage).getOriginalSize().height;
    const scaledW = activeObject.getScaledWidth();
    const scaledH = activeObject.getScaledHeight();
    imageDpiInfo = calculateEffectiveDpi(
      naturalW,
      naturalH,
      pixelsToMm(scaledW),
      pixelsToMm(scaledH)
    );
  }

  // Update object property helper
  const updateProp = (key: string, value: unknown) => {
    activeObject.set(key as keyof fabric.FabricObject, value);
    canvas.renderAll();
    onModified();
  };

  const trimBounds = {
    left: bleedOffsetPx,
    top: bleedOffsetPx,
    width: trimWidthPx,
    height: trimHeightPx,
  };

  return (
    <div className="p-5 space-y-6 overflow-y-auto">
      {/* Object Title & Lock Status */}
      <div className="flex items-center justify-between pb-3 border-b border-studio-border">
        <div>
          <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
            [ {activeObject.type?.toUpperCase()} PROPERTIES ]
          </span>
          <h3 className="text-sm font-bold text-studio-black truncate max-w-[170px]">
            {customObj.customName || activeObject.type}
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              toggleObjectLock(canvas, activeObject);
              onModified();
            }}
            className={`p-1.5 rounded text-xs border ${
              isLocked
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-white text-stone-600 hover:text-stone-900 border-stone-200'
            }`}
            title={isLocked ? 'Unlock Object' : 'Lock Object'}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => duplicateActiveObject(canvas)}
            className="p-1.5 rounded text-xs bg-white text-stone-600 hover:text-stone-900 border border-stone-200"
            title="Duplicate Object"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteActiveObject(canvas)}
            className="p-1.5 rounded text-xs bg-white text-rose-600 hover:text-rose-800 border border-stone-200"
            title="Delete Object"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ---------------- TEXT PROPERTIES ---------------- */}
      {isTextbox && (
        <div className="space-y-4">
          {/* Font Family */}
          <div>
            <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
              Typography Font:
            </label>
            <select
              value={currentFontFamily}
              onChange={(e) => updateProp('fontFamily', e.target.value)}
              className="w-full text-xs font-mono py-2 px-2.5 bg-stone-50 border border-stone-200 rounded focus:border-studio-orange focus:outline-none"
            >
              {CURATED_FONTS.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {/* Size & Weight & Style */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-mono font-bold text-stone-700 mb-1">
                SIZE (PT):
              </label>
              <input
                type="number"
                min="6"
                max="240"
                value={currentFontSize}
                onChange={(e) => updateProp('fontSize', parseInt(e.target.value) || 12)}
                className="w-full text-xs font-mono py-1.5 px-2 bg-stone-50 border border-stone-200 rounded font-bold text-stone-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono font-bold text-stone-700 mb-1">
                WEIGHT:
              </label>
              <select
                value={currentFontWeight.toString()}
                onChange={(e) => updateProp('fontWeight', e.target.value)}
                className="w-full text-xs font-mono py-1.5 px-2 bg-stone-50 border border-stone-200 rounded"
              >
                <option value="normal">Normal (400)</option>
                <option value="600">Medium (600)</option>
                <option value="bold">Bold (700)</option>
                <option value="900">Black (900)</option>
              </select>
            </div>
          </div>

          {/* Alignment */}
          <div>
            <label className="block text-[11px] font-mono font-bold text-stone-700 mb-1">
              ALIGNMENT:
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(['left', 'center', 'right'] as const).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => updateProp('textAlign', align)}
                  className={`py-1.5 rounded border text-xs flex items-center justify-center transition-colors ${
                    currentTextAlign === align
                      ? 'bg-studio-black text-white border-studio-black'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:text-stone-900'
                  }`}
                >
                  {align === 'left' && <AlignLeft className="w-3.5 h-3.5" />}
                  {align === 'center' && <AlignCenter className="w-3.5 h-3.5" />}
                  {align === 'right' && <AlignRight className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- IMAGE RESOLUTION CHECK ---------------- */}
      {isImage && imageDpiInfo && (
        <div className="bg-[#FAF8F5] p-3 rounded border border-studio-border font-mono text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-stone-500">PRINT RESOLUTION:</span>
            <span
              className={`font-bold ${
                imageDpiInfo.isCommercialPrintReady
                  ? 'text-emerald-700'
                  : imageDpiInfo.isAcceptable
                  ? 'text-amber-700'
                  : 'text-rose-600'
              }`}
            >
              {imageDpiInfo.averageDpi} DPI
            </span>
          </div>
          <div className="text-[11px] text-stone-500">
            {imageDpiInfo.isCommercialPrintReady
              ? 'Excellent commercial press resolution.'
              : imageDpiInfo.isAcceptable
              ? 'Acceptable quality. Minor grain may be visible upon close inspection.'
              : 'Low resolution! Artwork may look pixelated or blurry when printed.'}
          </div>
          {/* Flip Buttons */}
          <div className="pt-2 border-t border-stone-200 flex gap-2">
            <button
              type="button"
              onClick={() => {
                const img = activeObject as fabric.FabricImage;
                img.set('flipX', !img.flipX);
                canvas.renderAll();
                onModified();
              }}
              className="flex-1 py-1 px-2 rounded bg-white border border-stone-200 text-[11px] font-mono flex items-center justify-center gap-1"
            >
              <FlipHorizontal className="w-3 h-3" /> Flip Horizontal
            </button>
            <button
              type="button"
              onClick={() => {
                const img = activeObject as fabric.FabricImage;
                img.set('flipY', !img.flipY);
                canvas.renderAll();
                onModified();
              }}
              className="flex-1 py-1 px-2 rounded bg-white border border-stone-200 text-[11px] font-mono flex items-center justify-center gap-1"
            >
              <FlipVertical className="w-3 h-3" /> Flip Vertical
            </button>
          </div>
        </div>
      )}

      {/* ---------------- COLOR PALETTE ---------------- */}
      {!isImage && (
        <div>
          <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-2">
            Color Fill:
          </label>
          <div className="grid grid-cols-5 gap-1.5 mb-3">
            {COLOR_PRESETS.map((p) => (
              <button
                key={p.hex}
                type="button"
                onClick={() => updateProp('fill', p.hex)}
                className={`w-full h-7 rounded border shadow-sm transition-transform ${
                  currentFill.toLowerCase() === p.hex.toLowerCase()
                    ? 'ring-2 ring-studio-orange scale-105'
                    : 'border-stone-200 hover:scale-105'
                }`}
                style={{ backgroundColor: p.hex }}
                title={`${p.name} (${p.hex})`}
              />
            ))}
          </div>
          {/* Custom Hex Input */}
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={currentFill.startsWith('#') ? currentFill : '#171717'}
              onChange={(e) => updateProp('fill', e.target.value)}
              className="w-8 h-8 rounded border border-stone-200 cursor-pointer"
            />
            <input
              type="text"
              value={currentFill}
              onChange={(e) => updateProp('fill', e.target.value)}
              className="flex-1 text-xs font-mono py-1.5 px-2 bg-stone-50 border border-stone-200 rounded font-bold text-stone-800 uppercase"
              placeholder="#171717"
            />
          </div>
        </div>
      )}

      {/* ---------------- OPACITY SLIDER ---------------- */}
      <div>
        <div className="flex justify-between items-center text-xs font-mono mb-1">
          <span className="font-bold text-stone-700">OPACITY:</span>
          <span className="text-stone-500 font-bold">{currentOpacity}%</span>
        </div>
        <input
          type="range"
          min="5"
          max="100"
          value={currentOpacity}
          onChange={(e) => updateProp('opacity', parseInt(e.target.value) / 100)}
          className="w-full accent-studio-orange"
        />
      </div>

      {/* ---------------- ALIGN TO TRIM ---------------- */}
      <div>
        <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-2">
          Align To Trim Boundaries:
        </label>
        <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
          <button
            type="button"
            onClick={() => alignObject(canvas, activeObject, 'left', trimBounds)}
            className="p-1.5 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 text-center"
          >
            Left
          </button>
          <button
            type="button"
            onClick={() => alignObject(canvas, activeObject, 'center-h', trimBounds)}
            className="p-1.5 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 text-center font-bold"
          >
            Center H
          </button>
          <button
            type="button"
            onClick={() => alignObject(canvas, activeObject, 'right', trimBounds)}
            className="p-1.5 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 text-center"
          >
            Right
          </button>
          <button
            type="button"
            onClick={() => alignObject(canvas, activeObject, 'top', trimBounds)}
            className="p-1.5 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 text-center"
          >
            Top
          </button>
          <button
            type="button"
            onClick={() => alignObject(canvas, activeObject, 'center-v', trimBounds)}
            className="p-1.5 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 text-center font-bold"
          >
            Center V
          </button>
          <button
            type="button"
            onClick={() => alignObject(canvas, activeObject, 'bottom', trimBounds)}
            className="p-1.5 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 text-center"
          >
            Bottom
          </button>
        </div>
      </div>

      {/* ---------------- STACKING ORDER ---------------- */}
      <div>
        <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-2">
          Layer Stacking:
        </label>
        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              canvas.bringObjectForward(activeObject);
              canvas.renderAll();
              onModified();
            }}
            className="py-1.5 px-2 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 flex items-center justify-center gap-1"
          >
            <ArrowUp className="w-3.5 h-3.5" /> Forward
          </button>
          <button
            type="button"
            onClick={() => {
              canvas.sendObjectBackwards(activeObject);
              canvas.renderAll();
              onModified();
            }}
            className="py-1.5 px-2 rounded bg-stone-50 border border-stone-200 hover:border-stone-400 text-stone-700 flex items-center justify-center gap-1"
          >
            <ArrowDown className="w-3.5 h-3.5" /> Backward
          </button>
        </div>
      </div>
    </div>
  );
}
