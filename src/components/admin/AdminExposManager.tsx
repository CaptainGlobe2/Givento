'use client';

import React, { useState } from 'react';
import { Calendar, Edit3, MapPin, Plus, Store, Trash2 } from 'lucide-react';
import { ExpoItem, ExpoStatus, resolveStoreExpos } from '../../lib/storeTypes';

interface AdminExposManagerProps {
  expos?: ExpoItem[];
  onSaveExpos: (nextExpos: ExpoItem[]) => Promise<void>;
}

const EMPTY_FORM: Omit<ExpoItem, 'id'> = {
  status: 'upcoming',
  title: '',
  presentedBy: '',
  date: '',
  location: '',
  stallNumber: '',
  description: '',
  studioFeedback: '',
};

/**
 * Simple Admin manager to add, edit, or delete Upcoming and Attended Expos.
 */
export default function AdminExposManager({ expos, onSaveExpos }: AdminExposManagerProps) {
  const list = resolveStoreExpos(expos);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<ExpoItem, 'id'>>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const startNew = (status: ExpoStatus = 'upcoming') => {
    setEditingId('new');
    setForm({ ...EMPTY_FORM, status });
  };

  const startEdit = (item: ExpoItem) => {
    setEditingId(item.id);
    setForm({
      status: item.status,
      title: item.title,
      presentedBy: item.presentedBy,
      date: item.date,
      location: item.location,
      stallNumber: item.stallNumber || '',
      description: item.description,
      studioFeedback: item.studioFeedback || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const cleaned: ExpoItem = {
        id: editingId && editingId !== 'new' ? editingId : `expo-${Date.now()}`,
        status: form.status,
        title: form.title.trim(),
        presentedBy: form.presentedBy.trim(),
        date: form.date.trim(),
        location: form.location.trim(),
        stallNumber: form.stallNumber?.trim() || '',
        description: form.description.trim(),
        studioFeedback: form.studioFeedback?.trim() || '',
      };
      const nextList =
        editingId && editingId !== 'new'
          ? list.map((item) => (item.id === editingId ? cleaned : item))
          : [cleaned, ...list];
      await onSaveExpos(nextList);
      cancelEdit();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await onSaveExpos(list.filter((item) => item.id !== id));
      if (editingId === id) cancelEdit();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#EFE8E1] rounded-xl p-5 shadow-xs space-y-4 max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg text-[#1c1917]">Expo Manager</h3>
          <p className="text-xs text-[#78716c]">
            Add and customize Upcoming and Attended Expos shown on the /expos page.
          </p>
        </div>
        {!editingId && (
          <button
            type="button"
            onClick={() => startNew('upcoming')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7A1C3B] hover:bg-[#5E132C] text-white text-xs font-semibold cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Expo</span>
          </button>
        )}
      </div>

      {editingId && (
        <form
          onSubmit={handleSave}
          className="rounded-xl bg-[#FAF7F2] border border-[#EFE8E1] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#7A1C3B]">
              {editingId === 'new' ? 'Add New Expo' : 'Edit Expo'}
            </span>
            <div className="flex gap-1.5">
              {(['upcoming', 'attended'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, status }))}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition ${
                    form.status === status
                      ? 'bg-[#7A1C3B] text-white border-[#7A1C3B]'
                      : 'bg-white text-[#1c1917] border-[#EFE8E1]'
                  }`}
                >
                  {status === 'upcoming' ? 'Upcoming Expo' : 'Attended Expo'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1c1917] mb-1">
                Heading / Venue Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Saramandapam, Adirampattinam"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1c1917] mb-1">
                Presented By
              </label>
              <input
                type="text"
                placeholder="Organizer name"
                value={form.presentedBy}
                onChange={(e) => setForm((prev) => ({ ...prev, presentedBy: e.target.value }))}
                className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1c1917] mb-1">
                Date
              </label>
              <input
                type="text"
                placeholder="e.g. Nov 5, 2026"
                value={form.date}
                onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1c1917] mb-1">
                Location
              </label>
              <input
                type="text"
                placeholder="e.g. Adirampattinam, Tamil Nadu"
                value={form.location}
                onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1c1917] mb-1">
                Stall Number
              </label>
              <input
                type="text"
                placeholder="e.g. Stall No. 4"
                value={form.stallNumber || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, stallNumber: e.target.value }))}
                className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1c1917] mb-1">
              About This Expo
            </label>
            <textarea
              rows={2}
              placeholder="Short description about your stall and collections"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1c1917] mb-1">
              My Experience &amp; Feedback
            </label>
            <textarea
              rows={2}
              placeholder="Share your studio feedback and experience from this expo"
              value={form.studioFeedback || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, studioFeedback: e.target.value }))}
              className="w-full px-3 py-1.5 border border-[#EFE8E1] rounded-lg text-sm bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3.5 py-1.5 rounded-lg border border-[#EFE8E1] bg-white text-xs font-semibold text-[#57534E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-lg bg-[#7A1C3B] hover:bg-[#5E132C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Expo'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {list.length === 0 ? (
          <p className="text-xs text-[#78716c]">No expos added yet.</p>
        ) : (
          list.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#EFE8E1] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      item.status === 'upcoming'
                        ? 'bg-[#F6E9EE] text-[#7A1C3B]'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {item.status === 'upcoming' ? 'Upcoming' : 'Attended'}
                  </span>
                  <span className="font-semibold text-sm text-[#1c1917]">{item.title}</span>
                </div>
                {item.presentedBy && (
                  <p className="text-[11px] text-[#78716c]">Presented by {item.presentedBy}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#57534E]">
                  {item.date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#7A1C3B]" />
                      {item.date}
                    </span>
                  )}
                  {item.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#7A1C3B]" />
                      {item.location}
                    </span>
                  )}
                  {item.stallNumber && (
                    <span className="inline-flex items-center gap-1">
                      <Store className="w-3 h-3 text-[#7A1C3B]" />
                      {item.stallNumber}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#EFE8E1] text-xs font-semibold text-[#1c1917] hover:bg-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(item.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
