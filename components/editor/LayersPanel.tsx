'use client';

import React from 'react';
import * as fabric from 'fabric';
import {
  Type,
  Image as ImageIcon,
  Square,
  Circle,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  ChevronUp,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { CustomFabricObject, toggleObjectLock } from '@/lib/editor/fabric-helpers';

interface LayersPanelProps {
  canvas: fabric.Canvas | null;
  activeObject: fabric.FabricObject | null;
  onModified: () => void;
}

export function LayersPanel({ canvas, activeObject, onModified }: LayersPanelProps) {
  if (!canvas) {
    return <div className="p-4 text-xs font-mono text-stone-400">Initializing layers...</div>;
  }

  // Get objects in reverse order (top of visual stack first)
  const objects = [...canvas.getObjects()].reverse();

  if (objects.length === 0) {
    return (
      <div className="p-6 text-center font-mono text-xs text-stone-400 space-y-2">
        <Layers className="w-6 h-6 mx-auto text-stone-300" />
        <div>Canvas is Empty</div>
        <p className="text-[11px] text-stone-400">Add text, shapes, or artwork to create layers.</p>
      </div>
    );
  }

  const handleSelect = (obj: fabric.FabricObject) => {
    canvas.setActiveObject(obj);
    canvas.renderAll();
  };

  const handleToggleVisibility = (e: React.MouseEvent, obj: fabric.FabricObject) => {
    e.stopPropagation();
    obj.set('visible', !obj.visible);
    if (!obj.visible && canvas.getActiveObject() === obj) {
      canvas.discardActiveObject();
    }
    canvas.renderAll();
    onModified();
  };

  const handleToggleLock = (e: React.MouseEvent, obj: fabric.FabricObject) => {
    e.stopPropagation();
    toggleObjectLock(canvas, obj);
    onModified();
  };

  const handleDelete = (e: React.MouseEvent, obj: fabric.FabricObject) => {
    e.stopPropagation();
    if (canvas.getActiveObject() === obj) {
      canvas.discardActiveObject();
    }
    canvas.remove(obj);
    canvas.renderAll();
    onModified();
  };

  const handleMoveUp = (e: React.MouseEvent, obj: fabric.FabricObject) => {
    e.stopPropagation();
    canvas.bringObjectForward(obj);
    canvas.renderAll();
    onModified();
  };

  const handleMoveDown = (e: React.MouseEvent, obj: fabric.FabricObject) => {
    e.stopPropagation();
    canvas.sendObjectBackwards(obj);
    canvas.renderAll();
    onModified();
  };

  const getObjectIcon = (obj: fabric.FabricObject) => {
    if (obj.type === 'textbox' || obj instanceof fabric.Textbox) {
      return <Type className="w-3.5 h-3.5 text-studio-orange" />;
    }
    if (obj.type === 'image' || obj instanceof fabric.FabricImage) {
      return <ImageIcon className="w-3.5 h-3.5 text-blue-600" />;
    }
    if (obj.type === 'circle' || obj instanceof fabric.Circle) {
      return <Circle className="w-3.5 h-3.5 text-emerald-600" />;
    }
    return <Square className="w-3.5 h-3.5 text-stone-600" />;
  };

  return (
    <div className="space-y-1 p-2 max-h-64 overflow-y-auto font-mono text-xs">
      {objects.map((obj, idx) => {
        const customObj = obj as CustomFabricObject;
        const isSelected = activeObject === obj;
        const isVisible = obj.visible !== false;
        const isLocked = !!customObj.isLocked;
        const displayName =
          customObj.customName ||
          (obj.type === 'textbox'
            ? `Text: ${(obj as fabric.Textbox).text?.substring(0, 14)}`
            : obj.type);

        return (
          <div
            key={customObj.customId || idx}
            onClick={() => handleSelect(obj)}
            className={`group p-2 rounded flex items-center justify-between gap-2 cursor-pointer transition-colors border ${
              isSelected
                ? 'bg-orange-50/60 border-studio-orange text-studio-black font-bold ring-1 ring-studio-orange'
                : 'bg-white border-stone-100 hover:border-stone-300 text-stone-700'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="shrink-0">{getObjectIcon(obj)}</span>
              <span className="truncate text-[11px]">{displayName}</span>
            </div>

            <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 shrink-0">
              {/* Stacking Buttons */}
              <button
                type="button"
                onClick={(e) => handleMoveUp(e, obj)}
                className="p-1 text-stone-400 hover:text-stone-800"
                title="Move Layer Up"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={(e) => handleMoveDown(e, obj)}
                className="p-1 text-stone-400 hover:text-stone-800"
                title="Move Layer Down"
              >
                <ChevronDown className="w-3 h-3" />
              </button>

              {/* Visibility */}
              <button
                type="button"
                onClick={(e) => handleToggleVisibility(e, obj)}
                className={`p-1 ${isVisible ? 'text-stone-500 hover:text-stone-900' : 'text-stone-300'}`}
                title={isVisible ? 'Hide Layer' : 'Show Layer'}
              >
                {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              </button>

              {/* Lock */}
              <button
                type="button"
                onClick={(e) => handleToggleLock(e, obj)}
                className={`p-1 ${isLocked ? 'text-amber-600' : 'text-stone-400 hover:text-stone-900'}`}
                title={isLocked ? 'Unlock Layer' : 'Lock Layer'}
              >
                {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              </button>

              {/* Delete */}
              <button
                type="button"
                onClick={(e) => handleDelete(e, obj)}
                className="p-1 text-stone-400 hover:text-rose-600"
                title="Delete Layer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
