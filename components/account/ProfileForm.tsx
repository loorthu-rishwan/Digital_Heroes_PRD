'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, CheckCircle2, AlertCircle, Shield, Building, Phone, Mail, User } from 'lucide-react';
import { updateProfileAction } from '@/lib/profile/actions';

interface ProfileFormProps {
  initialFullName: string;
  initialPhone: string;
  initialCompanyName: string;
  email: string;
  role: string;
}

export function ProfileForm({
  initialFullName,
  initialPhone,
  initialCompanyName,
  email,
  role,
}: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [companyName, setCompanyName] = useState(initialCompanyName);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const result = await updateProfileAction({
        fullName,
        phone,
        companyName,
      });

      if (result.success) {
        setSuccessMsg(result.message || 'Profile saved successfully.');
        router.refresh();
      } else {
        setErrorMsg(result.error || 'Failed to update profile.');
      }
    } catch {
      setErrorMsg('A network error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-studio-border p-6 sm:p-8 shadow-sm space-y-6">
      {successMsg && (
        <div className="p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-mono text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label className="block text-xs font-mono font-bold text-stone-700 uppercase">
            Full Name *
          </label>
          <div className="relative">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Alex Morgan"
              className="w-full pl-9 pr-3 py-2.5 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
            />
            <User className="w-4 h-4 text-stone-400 absolute left-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* Company Name */}
        <div className="space-y-1.5">
          <label className="block text-xs font-mono font-bold text-stone-700 uppercase">
            Company / Organization (Optional)
          </label>
          <div className="relative">
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Studio Graphics Ltd"
              className="w-full pl-9 pr-3 py-2.5 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
            />
            <Building className="w-4 h-4 text-stone-400 absolute left-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* Phone Number */}
        <div className="space-y-1.5">
          <label className="block text-xs font-mono font-bold text-stone-700 uppercase">
            Phone Number *
          </label>
          <div className="relative">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+44 7123 456789"
              className="w-full pl-9 pr-3 py-2.5 rounded border border-studio-border bg-stone-50 text-sm font-sans focus:bg-white focus:outline-none focus:border-studio-orange"
            />
            <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* Account Email (Immutable / Security Protected) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-mono font-bold text-stone-700 uppercase flex items-center justify-between">
            <span>Account Email</span>
            <span className="text-[10px] text-stone-400 lowercase font-normal">managed via auth</span>
          </label>
          <div className="relative">
            <input
              type="email"
              disabled
              value={email}
              className="w-full pl-9 pr-3 py-2.5 rounded border border-stone-200 bg-stone-100 text-stone-500 text-sm font-mono cursor-not-allowed select-none"
            />
            <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Account Permissions / Role Safeguard */}
      <div className="p-4 rounded-md bg-[#FAF8F5] border border-studio-border flex items-start gap-3 text-xs font-mono">
        <Shield className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-studio-black uppercase">
              SECURITY STATUS // ROLE ISOLATION
            </span>
            <span className="px-2 py-0.5 rounded bg-white border border-studio-border text-[10px] font-bold text-studio-black uppercase">
              Role: {role}
            </span>
          </div>
          <p className="text-stone-500 text-[11px] leading-relaxed">
            Role escalation is protected by PostgreSQL Row Level Security (RLS). Customer accounts are isolated to ensure private order history and secure design ownership.
          </p>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-end pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-3 rounded bg-studio-orange text-white hover:bg-[#E04812] font-mono text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-sm disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{isSubmitting ? 'Saving Changes...' : 'Save Profile Changes'}</span>
        </button>
      </div>
    </form>
  );
}
