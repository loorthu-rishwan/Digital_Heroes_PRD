'use client';

import React, { useState } from 'react';
import {
  Type,
  Upload,
  Square,
  Circle,
  Sliders,
} from 'lucide-react';
import * as fabric from 'fabric';
import { addTextElement, addShapeElement } from '@/lib/editor/fabric-helpers';
import { CanvasDisplaySettings } from '@/types/designs';

interface ToolsSidebarProps {
  canvas: fabric.Canvas | null;
  displaySettings: CanvasDisplaySettings;
  onUpdateDisplaySettings: (settings: Partial<CanvasDisplaySettings>) => void;
  onUploadImage: (file: File) => void;
  isUploading: boolean;
}

type TabType = 'text' | 'upload' | 'shapes' | 'canvas';

export function ToolsSidebar({
  canvas,
  displaySettings,
  onUpdateDisplaySettings,
  onUploadImage,
  isUploading,
}: ToolsSidebarProps) {
  const [activeTab, setActiveTab] = useState<TabType>('text');
  const [dragOver, setDragOver] = useState<boolean>(false);

  // File input ref
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadImage(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onUploadImage(e.dataTransfer.files[0]);
    }
  };

  return (
    <aside className="w-full md:w-80 bg-white border-r border-studio-border flex flex-col h-full shrink-0 shadow-sm">
      {/* Primary Tool Icons Strip */}
      <div className="grid grid-cols-4 border-b border-studio-border bg-[#FAF8F5] text-xs font-mono font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('text')}
          className={`py-3 flex flex-col items-center gap-1 transition-colors border-r border-studio-border ${
            activeTab === 'text'
              ? 'bg-white text-studio-orange border-b-2 border-b-studio-orange font-bold'
              : 'text-stone-600 hover:text-studio-black'
          }`}
        >
          <Type className="w-4 h-4" />
          <span>TEXT</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`py-3 flex flex-col items-center gap-1 transition-colors border-r border-studio-border ${
            activeTab === 'upload'
              ? 'bg-white text-studio-orange border-b-2 border-b-studio-orange font-bold'
              : 'text-stone-600 hover:text-studio-black'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>UPLOAD</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('shapes')}
          className={`py-3 flex flex-col items-center gap-1 transition-colors border-r border-studio-border ${
            activeTab === 'shapes'
              ? 'bg-white text-studio-orange border-b-2 border-b-studio-orange font-bold'
              : 'text-stone-600 hover:text-studio-black'
          }`}
        >
          <Square className="w-4 h-4" />
          <span>SHAPES</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('canvas')}
          className={`py-3 flex flex-col items-center gap-1 transition-colors ${
            activeTab === 'canvas'
              ? 'bg-white text-studio-orange border-b-2 border-b-studio-orange font-bold'
              : 'text-stone-600 hover:text-studio-black'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>GUIDES</span>
        </button>
      </div>

      {/* Tab Content Panel */}
      <div className="p-5 flex-1 overflow-y-auto space-y-6">
        {/* ----------------- TAB: TEXT ----------------- */}
        {activeTab === 'text' && (
          <div className="space-y-4">
            <div>
              <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
                [ ADD TYPOGRAPHY ]
              </span>
              <h3 className="text-base font-bold text-studio-black">Text Elements</h3>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  canvas &&
                  addTextElement(canvas, 'MAIN HEADLINE', {
                    fontSize: 36,
                    fontWeight: 'bold',
                    fontFamily: 'Inter',
                  })
                }
                className="w-full p-3 rounded bg-stone-50 border border-stone-200 hover:border-studio-orange hover:bg-orange-50/20 text-left transition-all"
              >
                <div className="text-lg font-extrabold text-studio-black">Headline Text</div>
                <div className="font-mono text-[11px] text-stone-500">Bold 36pt Display</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  canvas &&
                  addTextElement(canvas, 'Sub-Heading Title', {
                    fontSize: 22,
                    fontWeight: 600,
                    fontFamily: 'Inter',
                  })
                }
                className="w-full p-3 rounded bg-stone-50 border border-stone-200 hover:border-studio-orange hover:bg-orange-50/20 text-left transition-all"
              >
                <div className="text-sm font-bold text-studio-black">Sub-Heading Title</div>
                <div className="font-mono text-[11px] text-stone-500">Medium 22pt Header</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  canvas &&
                  addTextElement(canvas, 'Body paragraph specification text.', {
                    fontSize: 14,
                    fontWeight: 400,
                    fontFamily: 'Inter',
                  })
                }
                className="w-full p-3 rounded bg-stone-50 border border-stone-200 hover:border-studio-orange hover:bg-orange-50/20 text-left transition-all"
              >
                <div className="text-xs text-stone-800">Body paragraph description text.</div>
                <div className="font-mono text-[11px] text-stone-500">Regular 14pt Body</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  canvas &&
                  addTextElement(canvas, '#42', {
                    fontSize: 54,
                    fontWeight: 900,
                    fontFamily: 'Bebas Neue',
                  })
                }
                className="w-full p-3 rounded bg-stone-50 border border-stone-200 hover:border-studio-orange hover:bg-orange-50/20 text-left transition-all"
              >
                <div className="text-2xl font-black text-studio-orange font-mono">#42 RACE NUMBER</div>
                <div className="font-mono text-[11px] text-stone-500">Ultra-Bold Racing Display</div>
              </button>
            </div>

            <div className="bg-[#FAF8F5] p-3 rounded border border-studio-border text-xs font-mono text-stone-600">
              <span className="font-bold text-studio-black block mb-1">PRO TIP:</span>
              Double-click any text on the canvas to edit directly. Adjust fonts and colors in the right panel.
            </div>
          </div>
        )}

        {/* ----------------- TAB: UPLOAD ----------------- */}
        {activeTab === 'upload' && (
          <div className="space-y-4">
            <div>
              <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
                [ ARTWORK IMPORT ]
              </span>
              <h3 className="text-base font-bold text-studio-black">Upload Images & Logos</h3>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.svg"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 border-2 border-dashed rounded-md text-center cursor-pointer transition-all ${
                dragOver
                  ? 'border-studio-orange bg-orange-50/50'
                  : 'border-studio-border hover:border-stone-400 bg-stone-50'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-white border border-stone-200 text-studio-orange flex items-center justify-center mx-auto mb-3 shadow-sm">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-xs font-bold text-studio-black mb-1">
                {isUploading ? 'Importing Artwork...' : 'Click to Upload or Drag & Drop'}
              </div>
              <div className="font-mono text-[11px] text-stone-500">
                PNG, JPEG, WebP, or vector SVG
              </div>
              <div className="font-mono text-[10px] text-stone-400 mt-2">
                Up to 15MB • 300 DPI recommended
              </div>
            </div>

            <div className="bg-[#FAF8F5] p-3.5 rounded border border-studio-border text-xs font-mono text-stone-600 space-y-2">
              <div className="font-bold text-studio-black uppercase text-[11px]">
                Pre-Press Quality Guidelines
              </div>
              <p className="text-[11px] leading-relaxed text-stone-500">
                • <strong>Transparent PNG / SVG</strong> recommended for logos and die-cuts.<br />
                • Resolution will be checked automatically against your physical product dimensions.<br />
                • PDF & AI files can be converted to SVG or submitted to our studio during offline proofing.
              </p>
            </div>
          </div>
        )}

        {/* ----------------- TAB: SHAPES ----------------- */}
        {activeTab === 'shapes' && (
          <div className="space-y-4">
            <div>
              <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
                [ GEOMETRIC ASSETS ]
              </span>
              <h3 className="text-base font-bold text-studio-black">Shapes & Badges</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => canvas && addShapeElement(canvas, 'rect')}
                className="p-4 rounded border border-studio-border bg-stone-50 hover:border-studio-orange hover:bg-white flex flex-col items-center gap-2 transition-all"
              >
                <div className="w-10 h-10 rounded bg-studio-orange/20 border border-studio-orange flex items-center justify-center">
                  <Square className="w-5 h-5 text-studio-orange" />
                </div>
                <span className="font-mono text-xs font-bold text-studio-black">Rectangle</span>
              </button>

              <button
                type="button"
                onClick={() => canvas && addShapeElement(canvas, 'circle')}
                className="p-4 rounded border border-studio-border bg-stone-50 hover:border-studio-orange hover:bg-white flex flex-col items-center gap-2 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-studio-orange/20 border border-studio-orange flex items-center justify-center">
                  <Circle className="w-5 h-5 text-studio-orange" />
                </div>
                <span className="font-mono text-xs font-bold text-studio-black">Circle</span>
              </button>

              <button
                type="button"
                onClick={() => canvas && addShapeElement(canvas, 'pill')}
                className="col-span-2 p-3.5 rounded border border-studio-border bg-stone-50 hover:border-studio-orange hover:bg-white flex items-center justify-center gap-2.5 transition-all"
              >
                <div className="w-16 h-7 rounded-full bg-studio-orange/20 border border-studio-orange" />
                <span className="font-mono text-xs font-bold text-studio-black">
                  Badge Pill / Banner
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ----------------- TAB: CANVAS / GUIDES ----------------- */}
        {activeTab === 'canvas' && (
          <div className="space-y-5">
            <div>
              <span className="font-mono text-[10px] text-studio-orange font-bold uppercase">
                [ PRE-PRESS VIEWPORT ]
              </span>
              <h3 className="text-base font-bold text-studio-black">Guides & Substrate</h3>
            </div>

            {/* Toggle Guides */}
            <div className="space-y-2.5 font-mono text-xs">
              <label className="flex items-center justify-between p-3 rounded bg-stone-50 border border-stone-200 cursor-pointer">
                <span className="text-stone-800">Show Bleed Boundary (+2mm):</span>
                <input
                  type="checkbox"
                  checked={displaySettings.showBleed}
                  onChange={(e) => onUpdateDisplaySettings({ showBleed: e.target.checked })}
                  className="rounded text-studio-orange focus:ring-studio-orange"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded bg-stone-50 border border-stone-200 cursor-pointer">
                <span className="text-stone-800">Show Safe Area Margin:</span>
                <input
                  type="checkbox"
                  checked={displaySettings.showSafeZone}
                  onChange={(e) => onUpdateDisplaySettings({ showSafeZone: e.target.checked })}
                  className="rounded text-studio-orange focus:ring-studio-orange"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded bg-stone-50 border border-stone-200 cursor-pointer">
                <span className="text-stone-800">Show Dimension Labels:</span>
                <input
                  type="checkbox"
                  checked={displaySettings.showDimensions}
                  onChange={(e) => onUpdateDisplaySettings({ showDimensions: e.target.checked })}
                  className="rounded text-studio-orange focus:ring-studio-orange"
                />
              </label>
            </div>

            {/* Substrate Background Color */}
            <div>
              <label className="block font-mono text-xs font-bold text-stone-700 uppercase mb-2">
                Substrate Base Color:
              </label>
              <div className="flex flex-wrap gap-2">
                {['#FFFFFF', '#171717', '#F5F3ED', '#FAF8F5', '#E5E2DB'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdateDisplaySettings({ backgroundColor: c })}
                    className={`w-7 h-7 rounded border shadow-sm transition-transform ${
                      displaySettings.backgroundColor === c
                        ? 'ring-2 ring-studio-orange scale-110'
                        : 'border-stone-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
