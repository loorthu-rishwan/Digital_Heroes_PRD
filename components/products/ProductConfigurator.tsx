'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  Clock,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  AlertCircle,
  ShoppingCart,
} from 'lucide-react';
import {
  ConfigurableProduct,
  SelectedConfiguration,
  CalculatedPricing,
} from '@/types/products';
import { calculateProductPricing, validateConfiguration } from '@/lib/pricing/calculator';
import { formatCurrency, formatDimension } from '@/lib/utils/format';
import { addItemToCart } from '@/lib/cart/storage';

interface ProductConfiguratorProps {
  product: ConfigurableProduct;
}

type UnitMode = 'mm' | 'cm' | 'inch';

export function ProductConfigurator({ product }: ProductConfiguratorProps) {
  const router = useRouter();

  // Unit conversion state
  const [unit, setUnit] = useState<UnitMode>('mm');

  // Initial defaults
  const defaultPreset = product.presetDimensions?.find((p) => p.isDefault) || product.presetDimensions?.[0];
  const initialWidth = defaultPreset?.widthMm ?? product.dimensions.defaultWidthMm;
  const initialHeight = defaultPreset?.heightMm ?? product.dimensions.defaultHeightMm;

  // Selected preset tracking ('custom' if manually changed)
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    defaultPreset ? defaultPreset.id : 'custom'
  );

  // Dimension states (always stored in mm internally)
  const [widthMm, setWidthMm] = useState<number>(initialWidth);
  const [heightMm, setHeightMm] = useState<number>(initialHeight);

  // Quantity state
  const [quantity, setQuantity] = useState<number>(100);

  // Selected Option Choices: Record<groupId, choiceId>
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const group of product.options) {
      const defaultChoice = group.choices.find((c) => c.isDefault) || group.choices[0];
      if (defaultChoice) {
        initial[group.id] = defaultChoice.id;
      }
    }
    return initial;
  });

  // Selected Add-ons: string[] (addon ids)
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>(() => {
    return (product.addOns || []).filter((a) => a.isDefault).map((a) => a.id);
  });

  // Server validation status
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isServerVerified, setIsServerVerified] = useState<boolean>(true);

  // Construct current configuration payload
  const currentConfig: SelectedConfiguration = useMemo(() => {
    return {
      widthMm,
      heightMm,
      quantity,
      selectedChoices,
      selectedAddOns,
    };
  }, [widthMm, heightMm, quantity, selectedChoices, selectedAddOns]);

  // Live client-side pricing
  const pricing: CalculatedPricing = useMemo(() => {
    return calculateProductPricing(product, currentConfig);
  }, [product, currentConfig]);

  // Client validation
  const validation = useMemo(() => {
    return validateConfiguration(product, currentConfig);
  }, [product, currentConfig]);

  // Debounced server-side price verification
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setIsVerifying(true);
        const res = await fetch('/api/pricing/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productSlug: product.slug,
            config: currentConfig,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.pricing) {
            setIsServerVerified(true);
          }
        } else {
          setIsServerVerified(false);
        }
      } catch {
        // Fall back to client pricing silently
      } finally {
        setIsVerifying(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [product.slug, currentConfig]);

  // Dimension helpers
  const handlePresetSelect = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (presetId === 'custom') return;

    const preset = product.presetDimensions?.find((p) => p.id === presetId);
    if (preset) {
      setWidthMm(preset.widthMm);
      setHeightMm(preset.heightMm);
    }
  };

  const handleCustomDimensionChange = (dimension: 'width' | 'height', rawValue: number) => {
    setSelectedPresetId('custom');
    let mmValue = rawValue;
    if (unit === 'cm') mmValue = Math.round(rawValue * 10);
    if (unit === 'inch') mmValue = Math.round(rawValue * 25.4);

    if (dimension === 'width') {
      setWidthMm(mmValue);
    } else {
      setHeightMm(mmValue);
    }
  };

  // Unit display values
  const displayWidth = useMemo(() => {
    if (unit === 'cm') return Number((widthMm / 10).toFixed(1));
    if (unit === 'inch') return Number((widthMm / 25.4).toFixed(2));
    return widthMm;
  }, [widthMm, unit]);

  const displayHeight = useMemo(() => {
    if (unit === 'cm') return Number((heightMm / 10).toFixed(1));
    if (unit === 'inch') return Number((heightMm / 25.4).toFixed(2));
    return heightMm;
  }, [heightMm, unit]);

  // Option selection handler
  const handleChoiceSelect = (groupId: string, choiceId: string) => {
    setSelectedChoices((prev) => ({
      ...prev,
      [groupId]: choiceId,
    }));
  };

  // Add-on toggle handler
  const handleAddOnToggle = (addonId: string) => {
    setSelectedAddOns((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  // Orientation badge
  const orientation = useMemo(() => {
    if (widthMm === heightMm) return 'Square';
    return widthMm > heightMm ? 'Landscape' : 'Portrait';
  }, [widthMm, heightMm]);

  // Common quantity presets
  const quantityPresets = [25, 50, 100, 250, 500, 1000];

  // Continue to designer handler
  const handleContinueToDesign = () => {
    if (!validation.valid) return;

    // Serialize configuration to URL params for Phase 5 Fabric.js visual designer
    const params = new URLSearchParams({
      width: widthMm.toString(),
      height: heightMm.toString(),
      qty: quantity.toString(),
      options: JSON.stringify(selectedChoices),
      addons: selectedAddOns.join(','),
      subtotal: pricing.subtotal.toString(),
    });

    router.push(`/products/${product.slug}/design?${params.toString()}`);
  };

  // Add configured specs directly to cart
  const handleAddToCart = () => {
    if (!validation.valid) return;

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
    });

    router.push('/cart');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* ==================================================================== */}
      {/* LEFT COLUMN: Dynamic Configuration Controls                         */}
      {/* ==================================================================== */}
      <div className="lg:col-span-8 space-y-8">
        {/* 1. Dimensions & Sizing */}
        <div className="bg-white rounded-md border border-studio-border p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-studio-border">
            <div>
              <span className="font-mono text-xs font-bold text-studio-orange uppercase">
                [ STEP 01 // SPECIFY GEOMETRY ]
              </span>
              <h2 className="text-xl font-bold text-studio-black">Dimensions & Format</h2>
            </div>

            {/* Unit Switcher */}
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded font-mono text-xs">
              <span className="text-stone-400 px-2">UNIT:</span>
              {(['mm', 'cm', 'inch'] as UnitMode[]).map((u) => (
                <button
                  key={u}
                  onClick={() => setUnit(u)}
                  className={`px-2.5 py-1 rounded transition-colors uppercase ${
                    unit === u
                      ? 'bg-studio-black text-white font-bold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Preset Buttons if Available */}
          {product.presetDimensions && product.presetDimensions.length > 0 && (
            <div className="mb-6">
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-2">
                Standard Formats:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {product.presetDimensions.map((preset) => {
                  const isSelected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => handlePresetSelect(preset.id)}
                      className={`p-3 rounded text-left border font-mono transition-all ${
                        isSelected
                          ? 'border-studio-orange bg-orange-50/50 text-studio-black shadow-sm ring-1 ring-studio-orange'
                          : 'border-studio-border bg-white text-stone-700 hover:border-stone-400'
                      }`}
                    >
                      <div className="text-xs font-bold">{preset.name}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5">
                        {formatDimension(preset.widthMm, preset.heightMm)}
                      </div>
                    </button>
                  );
                })}

                {product.allowCustomDimensions && (
                  <button
                    onClick={() => handlePresetSelect('custom')}
                    className={`p-3 rounded text-left border font-mono transition-all ${
                      selectedPresetId === 'custom'
                        ? 'border-studio-orange bg-orange-50/50 text-studio-black shadow-sm ring-1 ring-studio-orange'
                        : 'border-studio-border bg-white text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <div className="text-xs font-bold">Custom Dimensions</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">Define your exact size</div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Custom Dimension Inputs */}
          {(product.allowCustomDimensions || !product.presetDimensions || product.presetDimensions.length === 0) && (
            <div className="bg-[#FAF8F5] p-5 rounded border border-studio-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Width */}
                <div>
                  <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                    <label htmlFor="dim-width" className="font-bold text-stone-700">
                      WIDTH ({unit}):
                    </label>
                    <span className="text-stone-400 text-[11px]">
                      {product.dimensions.minWidthMm}–{product.dimensions.maxWidthMm} mm
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="dim-width"
                      type="number"
                      value={displayWidth}
                      onChange={(e) => handleCustomDimensionChange('width', parseFloat(e.target.value) || 0)}
                      step={unit === 'mm' ? product.dimensions.stepMm || 1 : 0.1}
                      min={unit === 'cm' ? product.dimensions.minWidthMm / 10 : product.dimensions.minWidthMm}
                      max={unit === 'cm' ? product.dimensions.maxWidthMm / 10 : product.dimensions.maxWidthMm}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-studio-border rounded focus:outline-none focus:border-studio-orange font-bold text-studio-black"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-stone-400">
                      {unit}
                    </span>
                  </div>
                </div>

                {/* Height */}
                <div>
                  <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                    <label htmlFor="dim-height" className="font-bold text-stone-700">
                      HEIGHT ({unit}):
                    </label>
                    <span className="text-stone-400 text-[11px]">
                      {product.dimensions.minHeightMm}–{product.dimensions.maxHeightMm} mm
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="dim-height"
                      type="number"
                      value={displayHeight}
                      onChange={(e) => handleCustomDimensionChange('height', parseFloat(e.target.value) || 0)}
                      step={unit === 'mm' ? product.dimensions.stepMm || 1 : 0.1}
                      min={unit === 'cm' ? product.dimensions.minHeightMm / 10 : product.dimensions.minHeightMm}
                      max={unit === 'cm' ? product.dimensions.maxHeightMm / 10 : product.dimensions.maxHeightMm}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-studio-border rounded focus:outline-none focus:border-studio-orange font-bold text-studio-black"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-stone-400">
                      {unit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Geometry Tag Bar */}
              <div className="mt-4 pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between text-xs font-mono text-stone-600 gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-stone-400">ORIENTATION:</span>
                  <span className="font-bold text-studio-black">{orientation}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-stone-400">TOTAL AREA:</span>
                  <span className="font-bold text-studio-black">
                    {(pricing.areaSqMm / 1000000).toFixed(4)} m² ({pricing.areaSqMm.toLocaleString()} mm²)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-stone-400">BLEED:</span>
                  <span className="font-bold text-studio-orange">+{product.bleedMm}mm margin</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. Dynamic Option Groups (Materials, Finishes, Adhesives, Mounting) */}
        {product.options.map((group, groupIdx) => (
          <div key={group.id} className="bg-white rounded-md border border-studio-border p-6 shadow-sm">
            <div className="pb-3 mb-5 border-b border-studio-border">
              <span className="font-mono text-xs font-bold text-studio-orange uppercase">
                {`[ STEP 0${groupIdx + 2} // ${group.type.toUpperCase()} ]`}
              </span>
              <h2 className="text-xl font-bold text-studio-black">{group.name}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {group.choices.map((choice) => {
                const isSelected = selectedChoices[group.id] === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleChoiceSelect(group.id, choice.id)}
                    className={`p-4 rounded text-left border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-studio-orange bg-orange-50/40 text-studio-black shadow-sm ring-1 ring-studio-orange'
                        : 'border-studio-border bg-white text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-sm text-studio-black">{choice.name}</span>
                        {isSelected && <Check className="w-4 h-4 text-studio-orange shrink-0" />}
                      </div>
                      {choice.description && (
                        <p className="text-xs text-stone-500 leading-snug mb-2">{choice.description}</p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-stone-100 font-mono text-[11px]">
                      {choice.priceMultiplier > 1 ? (
                        <span className="text-amber-700 font-bold">
                          +{Math.round((choice.priceMultiplier - 1) * 100)}% Rate
                        </span>
                      ) : choice.priceFlatAdder > 0 ? (
                        <span className="text-stone-700 font-bold">
                          +{formatCurrency(choice.priceFlatAdder)}
                        </span>
                      ) : (
                        <span className="text-stone-400">Included in Base</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* 3. Add-Ons & Value Added Services */}
        {product.addOns && product.addOns.length > 0 && (
          <div className="bg-white rounded-md border border-studio-border p-6 shadow-sm">
            <div className="pb-3 mb-5 border-b border-studio-border">
              <span className="font-mono text-xs font-bold text-studio-orange uppercase">
                [ OPTIONAL // FINISHING & VALUE-ADD ]
              </span>
              <h2 className="text-xl font-bold text-studio-black">Finishing & Expedited Services</h2>
            </div>

            <div className="space-y-3">
              {product.addOns.map((addon) => {
                const isChecked = selectedAddOns.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`p-4 rounded border flex items-start gap-3 cursor-pointer transition-all ${
                      isChecked
                        ? 'border-studio-orange bg-orange-50/30'
                        : 'border-studio-border bg-white hover:border-stone-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleAddOnToggle(addon.id)}
                      className="mt-1 w-4 h-4 rounded text-studio-orange focus:ring-studio-orange border-stone-300"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-studio-black">{addon.name}</span>
                        <span className="font-mono text-xs font-bold text-studio-orange">
                          +{formatCurrency(addon.priceFlatAdder)}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">{addon.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. Quantity Selection & Tier Highlights */}
        <div className="bg-white rounded-md border border-studio-border p-6 shadow-sm">
          <div className="pb-3 mb-5 border-b border-studio-border flex items-center justify-between">
            <div>
              <span className="font-mono text-xs font-bold text-studio-orange uppercase">
                [ QUANTITY // VOLUME BREAKS ]
              </span>
              <h2 className="text-xl font-bold text-studio-black">Order Quantity</h2>
            </div>
            {pricing.volumeDiscountPercentage > 0 && (
              <span className="bg-emerald-100 text-emerald-800 font-mono text-xs font-bold px-2.5 py-1 rounded">
                {pricing.volumeDiscountPercentage}% VOLUME DISCOUNT UNLOCKED
              </span>
            )}
          </div>

          {/* Preset Quantity Buttons */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
            {quantityPresets.map((qty) => {
              const isSelected = quantity === qty;
              return (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setQuantity(qty)}
                  className={`py-2.5 px-3 rounded font-mono text-xs font-bold transition-all border ${
                    isSelected
                      ? 'bg-studio-black text-white border-studio-black shadow-sm'
                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {qty.toLocaleString()}
                </button>
              );
            })}
          </div>

          {/* Custom Quantity Input */}
          <div className="bg-[#FAF8F5] p-4 rounded border border-studio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label htmlFor="custom-qty" className="font-mono text-xs font-bold text-stone-700 block mb-0.5">
                CUSTOM RUN QUANTITY:
              </label>
              <span className="text-[11px] text-stone-500 font-mono">
                Automatic volume discounts applied instantly
              </span>
            </div>
            <div className="w-full sm:w-44">
              <input
                id="custom-qty"
                type="number"
                min="1"
                max="500000"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm font-mono font-bold bg-white border border-studio-border rounded focus:outline-none focus:border-studio-orange text-studio-black text-right"
              />
            </div>
          </div>

          {/* Upsell Alert: Order X more to save Y% */}
          {pricing.nextTier && (
            <div className="mt-4 p-3 rounded bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs font-mono text-amber-900">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Order <strong>{pricing.nextTier.additionalUnitsNeeded}</strong> more units (total{' '}
                  {pricing.nextTier.minQuantity}) to increase your discount to{' '}
                  <strong>{pricing.nextTier.discountPercentage}% OFF</strong>!
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQuantity(pricing.nextTier!.minQuantity)}
                className="shrink-0 font-bold underline hover:text-amber-950"
              >
                Upgrade Run
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* RIGHT COLUMN: Live Instant Price Summary Panel (Sticky)              */}
      {/* ==================================================================== */}
      <div className="lg:col-span-4 sticky top-24 space-y-6">
        <div className="bg-white rounded-md border border-studio-border p-6 shadow-editorial">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-studio-border">
            <div>
              <span className="font-mono text-[10px] uppercase font-bold text-studio-orange block">
                [ INSTANT LIVE QUOTE ]
              </span>
              <h3 className="text-lg font-bold text-studio-black">Configuration Summary</h3>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-mono text-stone-400">
              {isVerifying ? (
                <span className="text-studio-orange animate-pulse">Syncing...</span>
              ) : isServerVerified ? (
                <span className="text-emerald-600 flex items-center gap-1 font-semibold">
                  <Check className="w-3.5 h-3.5" /> Verified
                </span>
              ) : (
                <span className="text-amber-600 flex items-center gap-1 font-semibold">
                  Local Estimate
                </span>
              )}
            </div>
          </div>

          {/* Product Identification */}
          <div className="mb-4">
            <div className="text-sm font-bold text-studio-black">{product.name}</div>
            <div className="text-xs font-mono text-stone-500">
              {formatDimension(widthMm, heightMm)} &bull; {quantity.toLocaleString()} units
            </div>
          </div>

          {/* Cost Line Items Breakdown */}
          <div className="space-y-2 py-3 border-y border-studio-border text-xs font-mono text-stone-700">
            <div className="flex justify-between">
              <span className="text-stone-500">Base Unit Setup:</span>
              <span>{formatCurrency(pricing.baseUnitRate)}</span>
            </div>

            {pricing.areaPrice > 0 && (
              <div className="flex justify-between">
                <span className="text-stone-500">Area Rate ({pricing.areaSqMm} mm²):</span>
                <span>+{formatCurrency(pricing.areaPrice)}</span>
              </div>
            )}

            {pricing.optionsMultiplier > 1 && (
              <div className="flex justify-between text-amber-700">
                <span>Material / Finish Multiplier:</span>
                <span>×{pricing.optionsMultiplier}</span>
              </div>
            )}

            {pricing.optionsFlatAdders > 0 && (
              <div className="flex justify-between">
                <span className="text-stone-500">Option Adders:</span>
                <span>+{formatCurrency(pricing.optionsFlatAdders)}</span>
              </div>
            )}

            <div className="flex justify-between font-semibold pt-1 border-t border-stone-100">
              <span className="text-stone-600">Raw Unit Price:</span>
              <span>{formatCurrency(pricing.rawUnitPrice)} / unit</span>
            </div>

            {pricing.volumeDiscountPercentage > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded">
                <span>Volume Discount ({pricing.volumeDiscountPercentage}% off):</span>
                <span>-{formatCurrency(pricing.savingsAmount)}</span>
              </div>
            )}

            <div className="flex justify-between font-bold text-studio-black">
              <span>Discounted Unit Price:</span>
              <span>{formatCurrency(pricing.discountedUnitPrice)} / unit</span>
            </div>

            {pricing.addOnsTotal > 0 && (
              <div className="flex justify-between pt-1 border-t border-stone-100 text-stone-800">
                <span>Finishing & Add-ons:</span>
                <span>+{formatCurrency(pricing.addOnsTotal)}</span>
              </div>
            )}
          </div>

          {/* Subtotal, VAT, Total */}
          <div className="py-4 space-y-2 font-mono text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal (Net):</span>
              <span className="font-bold text-studio-black">{formatCurrency(pricing.subtotal)}</span>
            </div>
            <div className="flex justify-between text-stone-500">
              <span>UK VAT (20%):</span>
              <span>{formatCurrency(pricing.vatAmount)}</span>
            </div>
            <div className="flex justify-between items-baseline pt-3 border-t border-studio-border">
              <div>
                <span className="text-sm font-extrabold text-studio-black block">Total Price:</span>
                <span className="text-[10px] text-stone-400">Includes 20% VAT</span>
              </div>
              <div className="text-right">
                <span className="text-2xl sm:text-3xl font-extrabold text-studio-orange">
                  {formatCurrency(pricing.totalWithVat)}
                </span>
                <div className="text-[11px] text-stone-500">
                  {formatCurrency(pricing.discountedUnitPrice)} per unit
                </div>
              </div>
            </div>
          </div>

          {/* Validation Warnings if Any */}
          {!validation.valid && (
            <div className="mb-4 p-3 rounded bg-rose-50 border border-rose-200 text-xs font-mono text-rose-800 space-y-1">
              <div className="font-bold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Please review specifications:
              </div>
              {validation.errors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}

          {/* Primary Action Buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleContinueToDesign}
              className={`w-full py-3.5 px-4 rounded font-mono text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
                validation.valid
                  ? 'bg-studio-orange text-white hover:bg-[#E04812] active:scale-[0.99]'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
              }`}
            >
              <span>Design Artwork (Visual Editor)</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleAddToCart}
              className={`w-full py-2.5 px-4 rounded font-mono text-xs font-bold border transition-all flex items-center justify-center gap-2 ${
                validation.valid
                  ? 'border-studio-black text-studio-black hover:bg-stone-100 bg-white'
                  : 'border-stone-200 text-stone-400 cursor-not-allowed'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Add to Cart (Provide Artwork Later)</span>
            </button>
          </div>

          {/* Dispatch Timing info */}
          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] font-mono text-stone-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-studio-orange" />
              Dispatch in {pricing.leadTimeDays} business days
            </span>
            <span className="text-emerald-700 font-bold">Free artwork check</span>
          </div>
        </div>

        {/* Manufacturing Guarantee Badge */}
        <div className="bg-[#FAF8F5] rounded border border-studio-border p-4 font-mono text-xs text-stone-600 space-y-2">
          <div className="font-bold text-studio-black uppercase text-[11px] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            100% Pre-Press Guarantee
          </div>
          <p className="text-[11px] leading-relaxed text-stone-500">
            Every file configured here passes through calibrated ICC color profile verification before hitting our production floor. No surprise setup fees.
          </p>
        </div>
      </div>
    </div>
  );
}
