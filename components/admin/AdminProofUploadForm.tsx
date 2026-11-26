'use client';

import React, { useState } from 'react';
import { Upload, FileCheck, AlertCircle, Loader2, Info, Lock } from 'lucide-react';
import { createProofVersionAction } from '@/lib/proofs/actions';
import { Button } from '@/components/ui/Button';

interface AdminProofUploadFormProps {
  orderId: string;
  orderItems: Array<{
    id: string;
    productName: string;
    latestVersion?: number;
    status?: string;
  }>;
}

export function AdminProofUploadForm({ orderId, orderItems }: AdminProofUploadFormProps) {
  const [selectedItemId, setSelectedItemId] = useState(orderItems[0]?.id || '');
  const [file, setFile] = useState<File | null>(null);
  const [adminInstructions, setAdminInstructions] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedItem = orderItems.find((item) => item.id === selectedItemId);
  const nextVersionNumber = (selectedItem?.latestVersion || 0) + 1;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, PNG, or JPEG file to upload.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError('Selected file exceeds the 20MB maximum size limit.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.set('orderId', orderId);
      formData.set('orderItemId', selectedItemId);
      formData.set('adminInstructions', adminInstructions);
      formData.set('internalNotes', internalNotes);
      formData.set('proofFile', file);

      const result = await createProofVersionAction(formData);

      if (result.success) {
        setSuccess(`Proof Version ${result.versionNumber} successfully generated and published.`);
        setFile(null);
        setAdminInstructions('');
        setInternalNotes('');
        // Reset file input element
        const fileInput = document.getElementById('proofFileInput') as HTMLInputElement | null;
        if (fileInput) fileInput.value = '';
      } else {
        setError(result.message || 'Failed to upload proof.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white rounded-lg border border-studio-border p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-studio-border mb-5">
        <div>
          <h2 className="text-base font-bold text-studio-black flex items-center gap-2">
            <Upload className="w-5 h-5 text-studio-orange" />
            <span>Upload Artwork Proof Version</span>
          </h2>
          <p className="font-mono text-xs text-stone-500 mt-0.5">
            Publishes a pre-press proof to the private storage bucket and notifies the customer for review.
          </p>
        </div>
        {selectedItem && (
          <span className="px-2.5 py-1 rounded bg-stone-100 border border-stone-200 font-mono text-xs font-bold text-studio-black">
            Targeting Version {nextVersionNumber}
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded font-mono text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-mono text-xs flex items-start gap-2">
          <FileCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
        {/* Line Item Selector */}
        {orderItems.length > 1 && (
          <div>
            <label className="block font-bold text-studio-black mb-1.5 uppercase">
              Target Print Job / Line Item
            </label>
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              disabled={loading}
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange"
            >
              {orderItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.productName} (Current: v{item.latestVersion || 0} - {item.status || 'No proof'})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* File Upload Input */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 uppercase">
            Proof Document File (PDF, PNG, JPEG &bull; Max 20MB)
          </label>
          <div className="border-2 border-dashed border-stone-300 rounded-lg p-5 bg-[#FAF8F5] text-center hover:bg-stone-50 transition-colors">
            <input
              id="proofFileInput"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const selected = e.target.files?.[0] || null;
                setFile(selected);
              }}
              disabled={loading}
              className="hidden"
            />
            <label htmlFor="proofFileInput" className="cursor-pointer block">
              <Upload className="w-8 h-8 text-stone-400 mx-auto mb-2" />
              {file ? (
                <div className="space-y-1">
                  <span className="font-bold text-studio-black block">{file.name}</span>
                  <span className="text-[11px] text-stone-500">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB &bull; Ready for upload
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="font-bold text-studio-orange hover:underline block">
                    Click to select artwork proof file
                  </span>
                  <span className="text-[11px] text-stone-400">
                    PDF, PNG or JPEG files accepted. Magic bytes validated on server.
                  </span>
                </div>
              )}
            </label>
          </div>
        </div>

        {/* Customer Instructions */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 flex items-center gap-1.5 uppercase">
            <Info className="w-3.5 h-3.5 text-sky-600" />
            <span>Customer Instructions (Visible to Customer)</span>
          </label>
          <textarea
            value={adminInstructions}
            onChange={(e) => setAdminInstructions(e.target.value)}
            disabled={loading}
            placeholder="e.g. Please verify copy text, barcode scan test, cut margin (2mm bleed), and foil stamp alignment."
            rows={2}
            className="w-full px-3 py-2 bg-[#FAF8F5] border border-studio-border rounded text-studio-black focus:outline-none focus:ring-1 focus:ring-studio-orange placeholder:text-stone-400"
          />
        </div>

        {/* Internal Studio Notes (Isolated) */}
        <div>
          <label className="block font-bold text-studio-black mb-1.5 flex items-center gap-1.5 uppercase text-stone-700">
            <Lock className="w-3.5 h-3.5 text-stone-500" />
            <span>Internal Studio Notes (Staff Only &bull; Never Exposed to Customer)</span>
          </label>
          <textarea
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            disabled={loading}
            placeholder="e.g. Converted Pantone 021C to CMYK, overprint black enabled on RIP, preflight separation checked."
            rows={2}
            className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded text-stone-700 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
          />
        </div>

        {/* Action Button */}
        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={loading || !file}
            icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          >
            {loading ? 'Uploading & Processing Proof...' : `Publish Proof Version ${nextVersionNumber}`}
          </Button>
        </div>
      </form>
    </div>
  );
}
