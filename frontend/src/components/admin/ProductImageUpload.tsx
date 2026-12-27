'use client';

import React, { useState } from 'react';
import { Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function ProductImageUpload({
  onUploaded,
}: {
  onUploaded: (publicUrl: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus({ ok: false, text: 'Please select a valid image file.' });
      return;
    }
    setUploading(true);
    setStatus(null);
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(filePath, file, { upsert: false, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
      onUploaded(data.publicUrl);
      setStatus({ ok: true, text: 'Uploaded to Supabase Storage.' });
    } catch (err) {
      setStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Upload failed — check admin permissions and storage bucket.',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-border bg-white px-4 py-2 text-xs font-medium text-brand-ink hover:border-brand-ink transition">
        <Upload className="h-3.5 w-3.5 stroke-[1.5]" />
        {uploading ? 'Uploading...' : 'Upload to Supabase Storage'}
        <input type="file" accept="image/*" onChange={handleFile} disabled={uploading} className="sr-only" />
      </label>
      {status && (
        <p className={`flex items-center gap-1.5 text-xs ${status.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
          {status.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
          {status.text}
        </p>
      )}
    </div>
  );
}
