'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import * as fabric from 'fabric';
import { Layers, Sliders } from 'lucide-react';
import { ConfigurableProduct } from '@/types/products';
import { CanvasDisplaySettings, PrintBounds, PrintSafetyReport } from '@/types/designs';
import { FabricCanvas } from './FabricCanvas';
import { ToolsSidebar } from './ToolsSidebar';
import { PropertiesPanel } from './PropertiesPanel';
import { LayersPanel } from './LayersPanel';
import { TopToolbar } from './TopToolbar';
import { BottomBar } from './BottomBar';
import { PreviewModal } from './PreviewModal';
import { PrintSafetyPanel } from './PrintSafetyPanel';
import { CanvasHistoryManager } from '@/lib/editor/history';
import { addImageElement, addTextElement } from '@/lib/editor/fabric-helpers';
import { runPreflightAudit } from '@/lib/editor/safety';
import { saveDesignToCloud, getLocalDraft } from '@/lib/editor/storage';
import { addItemToCart } from '@/lib/cart/storage';
import {
  calculateCanvasPixelDimensions,
  calculateFitZoom,
} from '@/lib/editor/math';

interface EditorWorkspaceProps {
  product: ConfigurableProduct;
  widthMm: number;
  heightMm: number;
  quantity: number;
  selectedChoices: Record<string, string>;
  selectedAddOns: string[];
  initialDesignId?: string;
  initialDesignName?: string;
}

export function EditorWorkspace({
  product,
  widthMm,
  heightMm,
  quantity,
  selectedChoices,
  selectedAddOns,
  initialDesignId,
  initialDesignName,
}: EditorWorkspaceProps) {
  const router = useRouter();
  // Viewport container ref for fit-to-screen calculations
  const viewportRef = useRef<HTMLDivElement>(null);

  // Canvas state
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [activeObject, setActiveObject] = useState<fabric.FabricObject | null>(null);
  const [elementsCount, setElementsCount] = useState<number>(0);

  // Right sidebar tab ('properties' or 'layers')
  const [rightTab, setRightTab] = useState<'properties' | 'layers'>('properties');

  // Design metadata & saving status
  const [designId, setDesignId] = useState<string>(initialDesignId || '');
  const [designName, setDesignName] = useState<string>(
    initialDesignName || `${product.name} - ${widthMm}×${heightMm}mm`
  );
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved' | 'error'>('saved');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Modals state
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [isSafetyOpen, setIsSafetyOpen] = useState<boolean>(false);

  // Print bounds
  const bleedMm = product.bleedMm || 2.0;
  const safeZoneMm = product.safeZoneMm || 3.0;

  const bounds: PrintBounds = useMemo(() => ({
    widthMm,
    heightMm,
    bleedMm,
    safeZoneMm,
    targetDpi: 300,
  }), [widthMm, heightMm, bleedMm, safeZoneMm]);

  const dims = calculateCanvasPixelDimensions(widthMm, heightMm, bleedMm);

  // Display and viewport settings
  const [displaySettings, setDisplaySettings] = useState<CanvasDisplaySettings>({
    showBleed: true,
    showSafeZone: true,
    showDimensions: true,
    showGrid: false,
    snapToGrid: false,
    backgroundColor: '#FFFFFF',
    zoom: 1.0,
  });

  // History Manager
  const historyRef = useRef<CanvasHistoryManager | null>(null);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);

  if (!historyRef.current) {
    historyRef.current = new CanvasHistoryManager(30, (undoable, redoable) => {
      setCanUndo(undoable);
      setCanRedo(redoable);
    });
  }

  // Preflight Safety Audit Report
  const [safetyReport, setSafetyReport] = useState<PrintSafetyReport>({
    valid: true,
    score: 100,
    issues: [],
  });

  // Audit recalculation helper
  const updatePreflight = useCallback((activeCanvas: fabric.Canvas) => {
    const report = runPreflightAudit(activeCanvas, bounds);
    setSafetyReport(report);
    setElementsCount(activeCanvas.getObjects().length);
  }, [bounds]);

  // Handle Canvas Ready
  const handleCanvasReady = (initializedCanvas: fabric.Canvas) => {
    setCanvas(initializedCanvas);

    // Initial fit zoom calculation
    if (viewportRef.current) {
      const vWidth = viewportRef.current.clientWidth;
      const vHeight = viewportRef.current.clientHeight;
      const fitZoom = calculateFitZoom(dims.totalWidthPx, dims.totalHeightPx, vWidth, vHeight);
      setDisplaySettings((prev) => ({ ...prev, zoom: fitZoom }));
    }

    // Check for cached local draft
    const localDraft = getLocalDraft(product.slug);
    if (localDraft?.canvasSnapshot?.fabricJson) {
      try {
        historyRef.current?.setProcessing(true);
        initializedCanvas.loadFromJSON(localDraft.canvasSnapshot.fabricJson, () => {
          initializedCanvas.renderAll();
          historyRef.current?.setProcessing(false);
          historyRef.current?.pushState(JSON.stringify(initializedCanvas.toJSON()), true);
          updatePreflight(initializedCanvas);
        });
        return;
      } catch {
        // Fall back to clean default elements
      }
    }

    // Default starting starter elements if empty
    addTextElement(initializedCanvas, product.name, {
      fontSize: 22,
      fontWeight: 'bold',
    });

    // Record initial snapshot
    const initialJson = JSON.stringify(initializedCanvas.toJSON());
    historyRef.current?.pushState(initialJson, true);
    updatePreflight(initializedCanvas);
  };

  // Record history snapshot on canvas modification
  const handleCanvasModified = useCallback(() => {
    if (!canvas || !historyRef.current) return;
    const jsonString = JSON.stringify(canvas.toJSON());
    historyRef.current.pushState(jsonString);
    setSaveStatus('unsaved');
    updatePreflight(canvas);
  }, [canvas, updatePreflight]);

  // Undo / Redo
  const handleUndo = () => {
    if (!canvas || !historyRef.current || !canUndo) return;
    const prevState = historyRef.current.undo();
    if (prevState) {
      historyRef.current.setProcessing(true);
      canvas.loadFromJSON(prevState, () => {
        canvas.renderAll();
        historyRef.current?.setProcessing(false);
        setSaveStatus('unsaved');
        updatePreflight(canvas);
      });
    }
  };

  const handleRedo = () => {
    if (!canvas || !historyRef.current || !canRedo) return;
    const nextState = historyRef.current.redo();
    if (nextState) {
      historyRef.current.setProcessing(true);
      canvas.loadFromJSON(nextState, () => {
        canvas.renderAll();
        historyRef.current?.setProcessing(false);
        setSaveStatus('unsaved');
        updatePreflight(canvas);
      });
    }
  };

  // Zoom controls
  const handleZoomIn = () => {
    setDisplaySettings((prev) => ({
      ...prev,
      zoom: Math.min(2.5, Number((prev.zoom + 0.15).toFixed(2))),
    }));
  };

  const handleZoomOut = () => {
    setDisplaySettings((prev) => ({
      ...prev,
      zoom: Math.max(0.2, Number((prev.zoom - 0.15).toFixed(2))),
    }));
  };

  const handleFitToScreen = () => {
    if (!viewportRef.current) return;
    const fitZoom = calculateFitZoom(
      dims.totalWidthPx,
      dims.totalHeightPx,
      viewportRef.current.clientWidth,
      viewportRef.current.clientHeight
    );
    setDisplaySettings((prev) => ({ ...prev, zoom: fitZoom }));
  };

  // Reset Canvas
  const handleResetCanvas = () => {
    if (!canvas) return;
    if (window.confirm('Reset canvas? All uncommitted elements on this canvas will be cleared.')) {
      canvas.clear();
      canvas.backgroundColor = displaySettings.backgroundColor;
      canvas.renderAll();
      handleCanvasModified();
    }
  };

  // Artwork Upload Handler
  const handleUploadImage = async (file: File) => {
    if (!canvas) return;
    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/designs/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to import artwork file.');
        return;
      }

      if (data.dataUrl) {
        await addImageElement(canvas, data.dataUrl, file.name, {
          width: dims.trimWidthPx,
          height: dims.trimHeightPx,
        });
        handleCanvasModified();
      }
    } catch {
      alert('Network upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Open Preview Modal
  const handleOpenPreview = () => {
    if (!canvas) return;
    // Export high quality canvas render
    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: 2,
    });
    setPreviewDataUrl(dataUrl);
    setIsPreviewOpen(true);
  };

  // Save Design
  const handleSave = async (): Promise<boolean> => {
    if (!canvas) return false;

    try {
      setIsSaving(true);
      setSaveStatus('saving');

      const dataUrl = canvas.toDataURL({
        format: 'png',
        multiplier: 2,
      });

      const fabricJson = canvas.toJSON() as Record<string, unknown>;

      const result = await saveDesignToCloud({
        designId,
        productId: product.id,
        productSlug: product.slug,
        name: designName,
        configuration: {
          widthMm,
          heightMm,
          quantity,
          selectedChoices,
          selectedAddOns,
        },
        bounds,
        canvasSnapshot: {
          version: '1.0',
          bounds,
          backgroundColor: displaySettings.backgroundColor,
          fabricJson,
          elementsCount: canvas.getObjects().length,
          thumbnailDataUrl: dataUrl,
        },
        previewDataUrl: dataUrl,
      });

      if (result.success) {
        if (result.designId) setDesignId(result.designId);
        setSaveStatus('saved');
        return true;
      } else {
        setSaveStatus('error');
        alert(result.error || 'Could not save design.');
        return false;
      }
    } catch {
      setSaveStatus('error');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Proceed from preview modal to cart checkout
  const handleProceedAfterPreview = async () => {
    const saved = await handleSave();
    if (saved) {
      setIsPreviewOpen(false);
      addItemToCart({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        divisionSlug: product.divisionSlug,
        widthMm,
        heightMm,
        quantity,
        selectedChoices,
        selectedAddOns,
        designId: designId || undefined,
        designName: designName,
        designPreviewUrl: previewDataUrl || undefined,
      });
      router.push('/cart');
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (canvas && canvas.getActiveObject()) {
          // If not currently inline editing text
          const active = canvas.getActiveObject();
          if (active && !(active instanceof fabric.Textbox && (active as fabric.Textbox).isEditing)) {
            e.preventDefault();
            canvas.remove(active);
            canvas.discardActiveObject();
            canvas.renderAll();
            handleCanvasModified();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, canUndo, canRedo, designName, designId]);

  // Warn before leaving if unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'unsaved') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] w-full overflow-hidden bg-[#F5F3ED]">
      {/* 1. Top Control Bar */}
      <TopToolbar
        product={product}
        designName={designName}
        onDesignNameChange={setDesignName}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={displaySettings.zoom}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitToScreen={handleFitToScreen}
        onResetCanvas={handleResetCanvas}
        onOpenPreview={handleOpenPreview}
        onSave={handleSave}
        isSaving={isSaving}
        saveStatus={saveStatus}
      />

      {/* 2. Main Middle Workspace Area (Left Tools + Center Viewport + Right Properties) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Tools Sidebar */}
        <ToolsSidebar
          canvas={canvas}
          displaySettings={displaySettings}
          onUpdateDisplaySettings={(settings) =>
            setDisplaySettings((prev) => ({ ...prev, ...settings }))
          }
          onUploadImage={handleUploadImage}
          isUploading={isUploading}
        />

        {/* Center Viewport */}
        <main
          ref={viewportRef}
          className="flex-1 h-full overflow-auto bg-[#EFECE6] flex items-center justify-center relative"
          style={{
            backgroundImage:
              'radial-gradient(circle, #D8D4CC 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        >
          <FabricCanvas
            product={product}
            widthMm={widthMm}
            heightMm={heightMm}
            displaySettings={displaySettings}
            onCanvasReady={handleCanvasReady}
            onSelectionChange={(selected) => {
              setActiveObject(selected);
              if (selected) setRightTab('properties');
            }}
            onCanvasModified={handleCanvasModified}
          />
        </main>

        {/* Right Sidebar: Contextual Properties & Layers */}
        <aside className="w-full md:w-80 bg-white border-l border-studio-border flex flex-col h-full shrink-0 shadow-sm z-10">
          {/* Tab Switcher Header */}
          <div className="grid grid-cols-2 border-b border-studio-border bg-[#FAF8F5] text-xs font-mono font-bold">
            <button
              type="button"
              onClick={() => setRightTab('properties')}
              className={`py-3 flex items-center justify-center gap-1.5 transition-colors border-r border-studio-border ${
                rightTab === 'properties'
                  ? 'bg-white text-studio-orange border-b-2 border-b-studio-orange font-bold'
                  : 'text-stone-600 hover:text-studio-black'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>PROPERTIES</span>
            </button>

            <button
              type="button"
              onClick={() => setRightTab('layers')}
              className={`py-3 flex items-center justify-center gap-1.5 transition-colors ${
                rightTab === 'layers'
                  ? 'bg-white text-studio-orange border-b-2 border-b-studio-orange font-bold'
                  : 'text-stone-600 hover:text-studio-black'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>LAYERS ({elementsCount})</span>
            </button>
          </div>

          {/* Right Panel Content */}
          <div className="flex-1 overflow-y-auto">
            {rightTab === 'properties' ? (
              <PropertiesPanel
                canvas={canvas}
                activeObject={activeObject}
                bleedOffsetPx={dims.bleedOffsetPx}
                trimWidthPx={dims.trimWidthPx}
                trimHeightPx={dims.trimHeightPx}
                onModified={handleCanvasModified}
              />
            ) : (
              <LayersPanel
                canvas={canvas}
                activeObject={activeObject}
                onModified={handleCanvasModified}
              />
            )}
          </div>
        </aside>
      </div>

      {/* 3. Bottom Status Bar */}
      <BottomBar
        widthMm={widthMm}
        heightMm={heightMm}
        bleedMm={bleedMm}
        safeZoneMm={safeZoneMm}
        targetDpi={bounds.targetDpi}
        safetyReport={safetyReport}
        onOpenSafetyPanel={() => setIsSafetyOpen(true)}
        elementsCount={elementsCount}
      />

      {/* 4. Preview Modal */}
      <PreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        previewDataUrl={previewDataUrl}
        product={product}
        widthMm={widthMm}
        heightMm={heightMm}
        quantity={quantity}
        selectedChoices={selectedChoices}
        onProceed={handleProceedAfterPreview}
      />

      {/* 5. Print Safety Modal */}
      <PrintSafetyPanel
        isOpen={isSafetyOpen}
        onClose={() => setIsSafetyOpen(false)}
        report={safetyReport}
      />
    </div>
  );
}
