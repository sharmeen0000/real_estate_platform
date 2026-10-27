'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Loader2, Star, Trash2, Upload } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { AdminProperty, Lookups } from '@/lib/types';
import { Media } from '@/components/site/media';
import { inputClass } from '@/components/site/lead-forms';
import { PageHeader, Spinner, ErrorBox, StatusBadge, useFetch, btnPrimary, btnDark, btnGhost } from './ui';

type Form = {
  title: string; description: string; price: string; purpose: 'FOR_SALE' | 'FOR_RENT'; bedrooms: string; bathrooms: string;
  areaSize: string; areaUnit: string; address: string; locationId: string; categoryId: string; developmentId: string; isFeatured: boolean; amenityIds: string[];
};
const EMPTY: Form = { title: '', description: '', price: '', purpose: 'FOR_SALE', bedrooms: '', bathrooms: '', areaSize: '', areaUnit: 'MARLA', address: '', locationId: '', categoryId: '', developmentId: '', isFeatured: false, amenityIds: [] };

const fromProperty = (p: AdminProperty): Form => ({
  title: p.title, description: p.description, price: String(Number(p.price)), purpose: p.purpose, bedrooms: p.bedrooms?.toString() ?? '', bathrooms: p.bathrooms?.toString() ?? '',
  areaSize: String(Number(p.areaSize)), areaUnit: p.areaUnit, address: p.address, locationId: p.locationId, categoryId: p.categoryId, developmentId: p.developmentId ?? '', isFeatured: p.isFeatured, amenityIds: p.amenityIds,
});

export function PropertyForm({ propertyId }: { propertyId?: string }) {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(!propertyId);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const lookups = useFetch(() => api.get<Lookups>('/admin/lookups', undefined, true).then((r) => r.data), []);
  const property = useFetch(async () => {
    if (!propertyId) return null;
    const r = await api.get<AdminProperty>(`/admin/properties/${propertyId}`, undefined, true);
    setForm(fromProperty(r.data));
    setLoaded(true);
    return r.data;
  }, [propertyId]);

  if (lookups.loading || property.loading || !loaded) return <Spinner />;
  if (lookups.error || !lookups.data) return <ErrorBox message={lookups.error || 'Could not load form data'} onRetry={lookups.reload} />;
  if (property.error) return <ErrorBox message={property.error} onRetry={property.reload} />;
  const L = lookups.data;
  const current = property.data;
  const sortedImages = [...(current?.images ?? [])].sort((a, b) => a.displayOrder - b.displayOrder);
  // Swap display order with the neighbour (two small PATCH calls)
  const moveImage = (idx: number, dir: -1 | 1) => {
    const a = sortedImages[idx];
    const b = sortedImages[idx + dir];
    if (!a || !b) return;
    // identical order values (possible after deletions) would make a swap a no-op, so fall back to index-based values
    const [orderA, orderB] = a.displayOrder === b.displayOrder ? [idx + dir, idx] : [b.displayOrder, a.displayOrder];
    imageAction(() => Promise.all([
      api.patch(`/admin/properties/${propertyId}/images/${a.id}`, { displayOrder: orderA }),
      api.patch(`/admin/properties/${propertyId}/images/${b.id}`, { displayOrder: orderB }),
    ]), 'Image order updated');
  };

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const text = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value as never);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors({});
    const payload = {
      title: form.title, description: form.description, price: form.price, purpose: form.purpose,
      bedrooms: form.bedrooms === '' ? null : form.bedrooms, bathrooms: form.bathrooms === '' ? null : form.bathrooms,
      areaSize: form.areaSize, areaUnit: form.areaUnit, address: form.address, locationId: form.locationId, categoryId: form.categoryId,
      developmentId: form.developmentId || null, isFeatured: form.isFeatured, amenityIds: form.amenityIds,
    };
    try {
      if (propertyId) {
        await api.put(`/admin/properties/${propertyId}`, payload);
        toast.success('Property saved');
        property.reload();
      } else {
        const r = await api.post<AdminProperty>('/admin/properties', payload);
        toast.success('Draft created. Add images, then publish.');
        router.replace(`/admin/properties/${r.data.id}`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        const m: Record<string, string> = {};
        Object.entries(err.details).forEach(([k, v]) => (m[k] = v[0]));
        setErrors(m);
      }
      toast.error(err instanceof ApiError ? err.message : 'Could not save property');
    } finally {
      setSaving(false);
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length || !propertyId) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append('images', f));
    setUploading(true);
    try {
      await api.upload(`/admin/properties/${propertyId}/images`, fd);
      toast.success('Images uploaded');
      property.reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const imageAction = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.success(ok); property.reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Action failed'); }
  };

  const setStatus = async (body: Record<string, unknown>, ok: string) => {
    try { await api.patch(`/admin/properties/${propertyId}/status`, body); toast.success(ok); property.reload(); } catch (err) { toast.error(err instanceof ApiError ? err.message : 'Action failed'); }
  };

  const fieldErr = (k: string) => errors[k] && <p role="alert" className="mt-1 text-xs text-destructive">{errors[k]}</p>;
  const grouped = L.amenities.reduce<Record<string, typeof L.amenities>>((acc, a) => ((acc[a.category] ||= []).push(a), acc), {});

  return (
    <>
      <PageHeader
        title={propertyId ? 'Edit property' : 'New property'}
        action={current && (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={current.publicationStatus} />
            <label htmlFor="availability" className="sr-only">Availability</label>
            <select id="availability" className={`${inputClass} !w-auto`} value={current.availabilityStatus} onChange={(e) => setStatus({ availabilityStatus: e.target.value }, 'Availability updated')}>
              {['AVAILABLE', 'UNDER_OFFER', 'RESERVED', 'SOLD', 'RENTED'].map((s) => <option key={s} value={s}>{s.replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</option>)}
            </select>
            {isAdmin && current.publicationStatus !== 'PUBLISHED' && <button type="button" className={btnPrimary} onClick={() => setStatus({ publicationStatus: 'PUBLISHED' }, 'Property published')}>Publish</button>}
            {isAdmin && current.publicationStatus === 'PUBLISHED' && <button type="button" className={btnGhost} onClick={() => setStatus({ publicationStatus: 'DRAFT' }, 'Property unpublished')}>Unpublish</button>}
            {isAdmin && current.publicationStatus !== 'ARCHIVED' && <button type="button" className={btnGhost} onClick={() => confirm('Archive this property? It will be removed from the website.') && setStatus({ publicationStatus: 'ARCHIVED' }, 'Property archived')}>Archive</button>}
          </div>
        )}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <form onSubmit={save} noValidate className="space-y-5 rounded-xl border bg-card p-6" aria-label="Property details">
          <div><label htmlFor="title" className="mb-1.5 block text-sm font-medium">Title</label><input id="title" className={inputClass} value={form.title} onChange={text('title')} />{fieldErr('title')}</div>
          <div><label htmlFor="description" className="mb-1.5 block text-sm font-medium">Description</label><textarea id="description" rows={5} className={inputClass} value={form.description} onChange={text('description')} />{fieldErr('description')}</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="purpose" className="mb-1.5 block text-sm font-medium">Purpose</label><select id="purpose" className={inputClass} value={form.purpose} onChange={text('purpose')}><option value="FOR_SALE">For sale</option><option value="FOR_RENT">For rent</option></select></div>
            <div><label htmlFor="price" className="mb-1.5 block text-sm font-medium">Price (PKR)</label><input id="price" type="number" min={0} className={inputClass} value={form.price} onChange={text('price')} />{fieldErr('price')}</div>
            <div><label htmlFor="categoryId" className="mb-1.5 block text-sm font-medium">Category</label><select id="categoryId" className={inputClass} value={form.categoryId} onChange={text('categoryId')}><option value="">Select…</option>{L.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{fieldErr('categoryId')}</div>
            <div><label htmlFor="locationId" className="mb-1.5 block text-sm font-medium">Location</label><select id="locationId" className={inputClass} value={form.locationId} onChange={text('locationId')}><option value="">Select…</option>{L.locations.map((l) => <option key={l.id} value={l.id}>{l.society ? `${l.society}, ` : ''}{l.area}, {l.city}</option>)}</select>{fieldErr('locationId')}</div>
            <div><label htmlFor="bedrooms" className="mb-1.5 block text-sm font-medium">Bedrooms</label><input id="bedrooms" type="number" min={0} className={inputClass} value={form.bedrooms} onChange={text('bedrooms')} /></div>
            <div><label htmlFor="bathrooms" className="mb-1.5 block text-sm font-medium">Bathrooms</label><input id="bathrooms" type="number" min={0} className={inputClass} value={form.bathrooms} onChange={text('bathrooms')} /></div>
            <div><label htmlFor="areaSize" className="mb-1.5 block text-sm font-medium">Area size</label><input id="areaSize" type="number" min={0} className={inputClass} value={form.areaSize} onChange={text('areaSize')} />{fieldErr('areaSize')}</div>
            <div><label htmlFor="areaUnit" className="mb-1.5 block text-sm font-medium">Unit</label><select id="areaUnit" className={inputClass} value={form.areaUnit} onChange={text('areaUnit')}><option value="MARLA">Marla</option><option value="KANAL">Kanal</option><option value="SQFT">Sq Ft</option><option value="SQYD">Sq Yd</option></select></div>
          </div>
          <div><label htmlFor="address" className="mb-1.5 block text-sm font-medium">Street address</label><input id="address" className={inputClass} value={form.address} onChange={text('address')} />{fieldErr('address')}</div>
          <div><label htmlFor="developmentId" className="mb-1.5 block text-sm font-medium">Development (optional)</label><select id="developmentId" className={inputClass} value={form.developmentId} onChange={text('developmentId')}><option value="">None</option>{L.developments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
          <fieldset><legend className="mb-2 text-sm font-medium">Amenities</legend>
            {Object.entries(grouped).map(([cat, items]) => (
              <div key={cat} className="mb-3"><p className="mb-1 text-xs uppercase text-muted-foreground">{cat}</p><div className="flex flex-wrap gap-2">
                {items.map((a) => { const on = form.amenityIds.includes(a.id); return (
                  <label key={a.id} className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${on ? 'border-apex-gold bg-apex-gold/15' : 'hover:bg-accent'}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => set('amenityIds', on ? form.amenityIds.filter((x) => x !== a.id) : [...form.amenityIds, a.id])} />{a.name}
                  </label>); })}
              </div></div>
            ))}
          </fieldset>
          {isAdmin && propertyId && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />Featured on homepage</label>}
          <button type="submit" disabled={saving} className={btnDark}>{saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{propertyId ? 'Save changes' : 'Create draft'}</button>
        </form>

        <section className="h-fit rounded-xl border bg-card p-6" aria-labelledby="images-h">
          <h2 id="images-h" className="font-semibold">Images</h2>
          {!propertyId ? <p className="mt-3 text-sm text-muted-foreground">Save the draft first, then upload images.</p> : (
            <>
              <input ref={fileRef} id="image-upload" type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
              <label htmlFor="image-upload" className={`${btnGhost} mt-3 cursor-pointer`}>{uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}Upload images</label>
              <p className="mt-2 text-xs text-muted-foreground">JPEG, PNG or WebP, up to 8 MB each. Converted to WebP automatically.</p>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {sortedImages.map((img, idx) => (
                  <li key={img.id} className="overflow-hidden rounded-lg border">
                    <Media src={img.thumbnailUrl || img.originalUrl} alt={img.caption || 'Property image'} className="aspect-[4/3] w-full object-cover" />
                    <div className="flex items-center justify-between p-1.5">
                      <button type="button" aria-label={img.isPrimary ? 'Cover image' : 'Set as cover image'} aria-pressed={img.isPrimary} onClick={() => !img.isPrimary && imageAction(() => api.patch(`/admin/properties/${propertyId}/images/${img.id}`, { isPrimary: true }), 'Cover image updated')} className={`rounded p-1.5 ${img.isPrimary ? 'text-apex-gold' : 'text-muted-foreground hover:text-apex-gold'}`}><Star className={`h-4 w-4 ${img.isPrimary ? 'fill-current' : ''}`} /></button>
                      <span className="flex items-center">
                        <button type="button" aria-label="Move image earlier" disabled={idx === 0} onClick={() => moveImage(idx, -1)} className="rounded p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowLeft className="h-4 w-4" /></button>
                        <button type="button" aria-label="Move image later" disabled={idx === sortedImages.length - 1} onClick={() => moveImage(idx, 1)} className="rounded p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowRight className="h-4 w-4" /></button>
                        <button type="button" aria-label="Remove image" onClick={() => confirm('Remove this image?') && imageAction(() => api.del(`/admin/properties/${propertyId}/images/${img.id}`), 'Image removed')} className="rounded p-1.5 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                      </span>
                    </div>
                    <div className="border-t p-1.5">
                      <label htmlFor={`cap-${img.id}`} className="sr-only">Image description (alt text)</label>
                      <input id={`cap-${img.id}`} defaultValue={img.caption ?? ''} maxLength={200} placeholder="Describe this photo (alt text)" className="w-full rounded border bg-background px-2 py-1 text-xs" onBlur={(e) => { const v = e.target.value.trim(); if (v !== (img.caption ?? '')) imageAction(() => api.patch(`/admin/properties/${propertyId}/images/${img.id}`, { caption: v || null }), 'Description saved'); }} />
                    </div>
                  </li>
                ))}
              </ul>
              {current?.images.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No images yet. At least one is required to publish.</p>}
              {current?.publicationStatus === 'PUBLISHED' && <a className="mt-4 inline-block text-sm font-medium text-apex-gold-dark hover:underline" href={`/properties/${current.slug}`} target="_blank" rel="noreferrer">View on website ↗</a>}
            </>
          )}
        </section>
      </div>
    </>
  );
}
