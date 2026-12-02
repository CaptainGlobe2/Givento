'use client';

import React, { useRef, useState } from 'react';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';

interface AssistantPhotoUploadProps {
  label: string;
  helperText?: string;
  urls: string[];
  maxFiles?: number;
  darkTheme?: boolean;
  onChange: (nextUrls: string[]) => void;
}

export default function AssistantPhotoUpload({
  label,
  helperText,
  urls,
  maxFiles = 5,
  darkTheme = false,
  onChange,
}: AssistantPhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    setUploading(true);
    try {
      const next = [...urls];
      for (const file of Array.from(files)) {
        if (next.length >= maxFiles) break;
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = (await res.json().catch(() => ({}))) as { success?: boolean; url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || 'Photo upload failed.');
        }
        next.push(data.url);
      }
      onChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className={`text-xs font-semibold ${darkTheme ? 'text-[#F7D983]' : 'text-[#1C1917]'}`}>
          {label}
        </label>
        <span className={`text-[11px] ${darkTheme ? 'text-[#A8A29E]' : 'text-[#78716C]'}`}>
          {urls.length}/{maxFiles} uploaded
        </span>
      </div>
      {helperText && (
        <p className={`text-[11px] ${darkTheme ? 'text-[#D6D3D1]' : 'text-[#78716C]'}`}>{helperText}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={maxFiles > 1}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading || urls.length >= maxFiles}
          onClick={() => inputRef.current?.click()}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
            darkTheme
              ? 'bg-[#1C1917] border-[#C5A059]/50 text-[#F7D983] hover:bg-[#292524]'
              : 'bg-white border-[#D5CCC3] text-[#1C1917] hover:border-[#7A1C3B]'
          }`}
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
        </button>

        {urls.map((url, idx) => (
          <div
            key={`${url}-${idx}`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border ${
              darkTheme
                ? 'bg-[#292524] border-[#C5A059]/30 text-[#FAF7F2]'
                : 'bg-[#FAF7F2] border-[#EFE8E1] text-[#1C1917]'
            }`}
          >
            <ImageIcon className="w-3 h-3 shrink-0 text-[#C5A059]" />
            <span className="max-w-[140px] truncate">Photo {idx + 1}</span>
            <button
              type="button"
              onClick={() => onChange(urls.filter((_, i) => i !== idx))}
              aria-label={`Remove photo ${idx + 1}`}
              className="text-rose-500 hover:text-rose-400 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {error && <p className="text-[11px] text-rose-500 font-medium">{error}</p>}
    </div>
  );
}
