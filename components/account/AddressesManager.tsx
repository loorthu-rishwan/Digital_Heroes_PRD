'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Plus,
  Trash2,
  Edit2,
  Building,
  Phone,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  createAddressAction,
  updateAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  CustomerAddressInput,
} from '@/lib/addresses/actions';

interface AddressRecord {
  id: string;
  user_id: string;
  full_name: string;
  company: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string | null;
  postal_code: string;
  country: string;
  phone: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
  created_at: string;
}

interface AddressesManagerProps {
  initialAddresses: AddressRecord[];
}

export function AddressesManager({ initialAddresses }: AddressesManagerProps) {
  const router = useRouter();
  const addresses = initialAddresses;
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields State
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United Kingdom');
  const [phone, setPhone] = useState('');
  const [isDefaultShipping, setIsDefaultShipping] = useState(false);
  const [isDefaultBilling, setIsDefaultBilling] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateForm = () => {
    setEditingId(null);
    setFullName('');
    setCompany('');
    setAddressLine1('');
    setAddressLine2('');
    setCity('');
    setState('');
    setPostalCode('');
    setCountry('United Kingdom');
    setPhone('');
    setIsDefaultShipping(addresses.length === 0);
    setIsDefaultBilling(addresses.length === 0);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (addr: AddressRecord) => {
    setEditingId(addr.id);
    setFullName(addr.full_name);
    setCompany(addr.company || '');
    setAddressLine1(addr.address_line1);
    setAddressLine2(addr.address_line2 || '');
    setCity(addr.city);
    setState(addr.state || '');
    setPostalCode(addr.postal_code);
    setCountry(addr.country);
    setPhone(addr.phone);
    setIsDefaultShipping(addr.is_default_shipping);
    setIsDefaultBilling(addr.is_default_billing);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    const payload: CustomerAddressInput = {
      fullName,
      company,
      addressLine1,
      addressLine2,
      city,
      state,
      postalCode,
      country,
      phone,
      isDefaultShipping,
      isDefaultBilling,
    };

    try {
      if (editingId) {
        const res = await updateAddressAction(editingId, payload);
        if (!res.success) {
          setFormError(res.error || 'Failed to update address.');
          setIsSubmitting(false);
          return;
        }
      } else {
        const res = await createAddressAction(payload);
        if (!res.success) {
          setFormError(res.error || 'Failed to create address.');
          setIsSubmitting(false);
          return;
        }
      }

      setIsFormOpen(false);
      router.refresh();
    } catch {
      setFormError('Network error while saving address.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this saved delivery address?')) return;
    try {
      await deleteAddressAction(id);
      router.refresh();
    } catch {
      alert('Failed to delete address.');
    }
  };

  const handleSetDefault = async (id: string, type: 'shipping' | 'billing') => {
    try {
      await setDefaultAddressAction(id, type);
      router.refresh();
    } catch {
      alert('Failed to set default.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Add Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] text-studio-orange font-bold uppercase tracking-wider block mb-1">
            [ LOGISTICS // SAVED DESTINATIONS ]
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-studio-black">
            Saved Delivery Addresses
          </h1>
          <p className="font-mono text-xs text-stone-500 mt-1">
            Manage your default shipping destinations and billing entities for rapid checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="px-4 py-2 rounded bg-studio-orange text-white hover:bg-[#E04812] font-mono text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {/* Address Form Modal/Drawer */}
      {isFormOpen && (
        <div className="bg-white rounded-lg border border-studio-orange p-6 shadow-md animate-in fade-in space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-studio-border">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-studio-orange" />
              <h2 className="text-base font-bold text-studio-black">
                {editingId ? 'Edit Address' : 'Add New Delivery Address'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="p-1 rounded text-stone-400 hover:text-stone-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="p-3 rounded bg-rose-50 border border-rose-200 text-rose-800 font-mono text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Recipient Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Company / Studio (Optional)
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company Name"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Street Address *
              </label>
              <input
                type="text"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Address line 1"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Suite / Unit / Floor (Optional)
              </label>
              <input
                type="text"
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                placeholder="Address line 2"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Town / City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                County / Region
              </label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="County"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Postcode / Postal Code *
              </label>
              <input
                type="text"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="Postcode"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-stone-700 uppercase mb-1">
                Contact Phone *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+44 7123 456789"
                className="w-full px-3 py-2 rounded border border-studio-border bg-stone-50 text-xs font-mono focus:bg-white focus:outline-none focus:border-studio-orange"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2 text-xs font-mono cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isDefaultShipping}
                  onChange={(e) => setIsDefaultShipping(e.target.checked)}
                  className="w-4 h-4 text-studio-orange rounded border-stone-300 focus:ring-studio-orange"
                />
                <span>Set as default shipping destination</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-mono cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isDefaultBilling}
                  onChange={(e) => setIsDefaultBilling(e.target.checked)}
                  className="w-4 h-4 text-studio-orange rounded border-stone-300 focus:ring-studio-orange"
                />
                <span>Set as default billing entity</span>
              </label>
            </div>

            <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded border border-studio-border font-mono text-xs text-stone-600 hover:text-studio-black"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded bg-studio-black text-white hover:bg-stone-800 font-mono text-xs font-bold transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Address Cards Grid */}
      {initialAddresses.length === 0 ? (
        <div className="bg-white rounded-lg border border-studio-border p-12 text-center shadow-sm space-y-3">
          <MapPin className="w-10 h-10 text-stone-300 mx-auto" />
          <h3 className="text-base font-bold text-studio-black">No Saved Addresses</h3>
          <p className="text-stone-500 font-mono text-xs max-w-sm mx-auto">
            You don&apos;t have any saved delivery destinations. Add an address now to accelerate future checkout runs.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="px-4 py-2 rounded bg-studio-black text-white font-mono text-xs font-bold inline-flex items-center gap-1.5 hover:bg-stone-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Address</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {initialAddresses.map((addr) => (
            <div
              key={addr.id}
              className="bg-white rounded-lg border border-studio-border p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-stone-400 transition-all"
            >
              <div className="space-y-2">
                {/* Header & Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm text-studio-black">{addr.full_name}</div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    {addr.is_default_shipping && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold uppercase">
                        Default Shipping
                      </span>
                    )}
                    {addr.is_default_billing && (
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-bold uppercase">
                        Default Billing
                      </span>
                    )}
                  </div>
                </div>

                {addr.company && (
                  <div className="font-mono text-xs text-stone-600 flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>{addr.company}</span>
                  </div>
                )}

                <div className="font-mono text-xs text-stone-600 leading-relaxed pt-1">
                  <div>{addr.address_line1}</div>
                  {addr.address_line2 && <div>{addr.address_line2}</div>}
                  <div>
                    {addr.city}, {addr.state ? `${addr.state}, ` : ''}{addr.postal_code}
                  </div>
                  <div>{addr.country}</div>
                  <div className="text-stone-400 text-[11px] pt-1 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                    <span>{addr.phone}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(addr)}
                    className="p-1.5 rounded border border-studio-border hover:bg-stone-50 text-stone-700 hover:text-studio-black flex items-center gap-1"
                    title="Edit address"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    className="p-1.5 rounded border border-studio-border hover:bg-rose-50 text-stone-500 hover:text-rose-600"
                    title="Delete address"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-[11px]">
                  {!addr.is_default_shipping && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id, 'shipping')}
                      className="text-stone-500 hover:text-studio-orange underline"
                    >
                      Make Shipping Default
                    </button>
                  )}
                  {!addr.is_default_shipping && !addr.is_default_billing && <span>&bull;</span>}
                  {!addr.is_default_billing && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id, 'billing')}
                      className="text-stone-500 hover:text-studio-orange underline"
                    >
                      Make Billing Default
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
