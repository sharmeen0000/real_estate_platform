'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';

type Fields = Record<string, string>;

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

export const inputClass = 'w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-apex-gold focus:ring-2 focus:ring-apex-gold/40 aria-[invalid=true]:border-destructive';

interface Props {
  propertyId?: string;
  propertyTitle?: string;
  mode: 'inquiry' | 'viewing' | 'callback';
}

/** Single form component powering inquiry, callback and viewing requests. */
export function LeadForm({ propertyId, propertyTitle, mode }: Props) {
  const [values, setValues] = useState<Fields>({ fullName: '', email: '', phone: '', message: '', scheduledDateTime: '', website: '' });
  const [errors, setErrors] = useState<Fields>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState<{ message: string; reference: string } | null>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const validate = (): Fields => {
    const e: Fields = {};
    if (values.fullName.trim().length < 2) e.fullName = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(values.email)) e.email = 'Enter a valid email address';
    if (values.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid phone number (at least 10 digits)';
    if (mode !== 'viewing' && values.message.trim().length < 5) e.message = 'Message must be at least 5 characters';
    if (mode === 'viewing') {
      if (!values.scheduledDateTime) e.scheduledDateTime = 'Choose a date and time';
      else if (new Date(values.scheduledDateTime).getTime() < Date.now() + 3600_000) e.scheduledDateTime = 'Choose a time at least one hour from now';
    }
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting) return; // duplicate-submission guard
    setFormError('');
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) return;
    setSubmitting(true);
    try {
      const base = { fullName: values.fullName, email: values.email, phone: values.phone, propertyId, website: values.website };
      if (mode === 'viewing') {
        const res = await api.post<{ appointmentReference: string }>('/public/appointments', {
          ...base,
          scheduledDateTime: new Date(values.scheduledDateTime).toISOString(),
          notes: values.message || undefined,
        });
        setDone({ message: res.message, reference: res.data.appointmentReference });
      } else {
        const res = await api.post<{ referenceCode: string }>('/public/leads', {
          ...base,
          message: values.message,
          source: mode === 'callback' ? 'CALLBACK_REQUEST' : propertyId ? 'PROPERTY_DETAIL_PAGE' : 'CONTACT_PAGE',
        });
        setDone({ message: res.message, reference: res.data.referenceCode });
      }
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        const mapped: Fields = {};
        Object.entries(err.details).forEach(([k, msgs]) => (mapped[k] = msgs[0]));
        setErrors(mapped);
      }
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" aria-hidden />
        <p className="mt-3 font-semibold text-foreground">{done.message}</p>
        <p className="mt-1 text-sm text-muted-foreground">Reference: <span className="font-mono">{done.reference}</span></p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label={mode === 'viewing' ? 'Schedule a viewing' : 'Send an inquiry'}>
      {propertyTitle && <p className="text-sm text-muted-foreground">Regarding: <span className="font-medium text-foreground">{propertyTitle}</span></p>}
      <Field id={`${mode}-name`} label="Full name" error={errors.fullName}>
        <input id={`${mode}-name`} className={inputClass} value={values.fullName} onChange={set('fullName')} autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? `${mode}-name-error` : undefined} />
      </Field>
      <Field id={`${mode}-email`} label="Email" error={errors.email}>
        <input id={`${mode}-email`} type="email" className={inputClass} value={values.email} onChange={set('email')} autoComplete="email" aria-invalid={!!errors.email} />
      </Field>
      <Field id={`${mode}-phone`} label="Phone / WhatsApp" error={errors.phone}>
        <input id={`${mode}-phone`} type="tel" className={inputClass} value={values.phone} onChange={set('phone')} autoComplete="tel" placeholder="+92 300 1234567" aria-invalid={!!errors.phone} />
      </Field>
      {mode === 'viewing' && (
        <Field id="viewing-when" label="Preferred date & time" error={errors.scheduledDateTime}>
          <input id="viewing-when" type="datetime-local" className={inputClass} value={values.scheduledDateTime} onChange={set('scheduledDateTime')} aria-invalid={!!errors.scheduledDateTime} />
        </Field>
      )}
      <Field id={`${mode}-message`} label={mode === 'viewing' ? 'Notes (optional)' : 'Message'} error={errors.message}>
        <textarea id={`${mode}-message`} rows={3} className={inputClass} value={values.message} onChange={set('message')} aria-invalid={!!errors.message} />
      </Field>
      {/* Honeypot field: hidden from people and assistive tech, bots fill it */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} /></label>
      </div>
      {formError && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
      <button type="submit" disabled={submitting} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-apex-gold font-semibold text-apex-obsidian transition hover:bg-apex-gold-light disabled:opacity-60">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {mode === 'viewing' ? 'Request viewing' : mode === 'callback' ? 'Request callback' : 'Send inquiry'}
      </button>
    </form>
  );
}
