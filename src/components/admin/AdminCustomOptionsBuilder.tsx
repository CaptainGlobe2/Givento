'use client';

import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { PersonalisationField, ProductVariant } from '../../types';

interface AdminCustomOptionsBuilderProps {
  title?: string;
  variants: ProductVariant[];
  onVariantsChange: (next: ProductVariant[]) => void;
  customFields: PersonalisationField[];
  onCustomFieldsChange: (next: PersonalisationField[]) => void;
  categoryDefaultVariants?: ProductVariant[];
  categoryDefaultFields?: PersonalisationField[];
  onCopyFromCategory?: () => void;
}

export default function AdminCustomOptionsBuilder({
  title = 'Custom Options (Size, Shape, Text, etc.)',
  variants,
  onVariantsChange,
  customFields,
  onCustomFieldsChange,
  categoryDefaultVariants,
  categoryDefaultFields,
  onCopyFromCategory,
}: AdminCustomOptionsBuilderProps) {
  const [groupName, setGroupName] = useState('');
  const [groupChoices, setGroupChoices] = useState('');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<'text' | 'textarea' | 'select'>('text');
  const [fieldOptionsText, setFieldOptionsText] = useState('');
  const [fieldRequired, setFieldRequired] = useState(false);

  const hasCatDefaults =
    Boolean(categoryDefaultVariants?.length) || Boolean(categoryDefaultFields?.length);

  const handleAddVariantGroup = () => {
    const cleanName = groupName.trim();
    const parsedChoices = Array.from(
      new Set(
        groupChoices
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      )
    );
    if (!cleanName || parsedChoices.length === 0) return;

    const existingIdx = variants.findIndex(
      (v) => v.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (existingIdx >= 0) {
      const merged = Array.from(
        new Set([...variants[existingIdx].options, ...parsedChoices])
      );
      const next = [...variants];
      next[existingIdx] = { name: variants[existingIdx].name, options: merged };
      onVariantsChange(next);
    } else {
      onVariantsChange([...variants, { name: cleanName, options: parsedChoices }]);
    }

    setGroupName('');
    setGroupChoices('');
  };

  const handleRemoveVariantChoice = (variantIdx: number, choice: string) => {
    const next = variants
      .map((v, idx) =>
        idx === variantIdx
          ? { ...v, options: v.options.filter((opt) => opt !== choice) }
          : v
      )
      .filter((v) => v.options.length > 0);
    onVariantsChange(next);
  };

  const handleRemoveVariantGroup = (variantIdx: number) => {
    onVariantsChange(variants.filter((_, idx) => idx !== variantIdx));
  };

  const handleAddCustomField = () => {
    const cleanLabel = fieldLabel.trim();
    if (!cleanLabel) return;

    const opts =
      fieldType === 'select'
        ? Array.from(
            new Set(
              fieldOptionsText
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean)
            )
          )
        : undefined;

    if (fieldType === 'select' && (!opts || opts.length === 0)) return;

    const nextField: PersonalisationField = {
      id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanLabel,
      type: fieldType,
      required: fieldRequired,
      placeholder: `Enter ${cleanLabel.toLowerCase()}...`,
      ...(opts ? { options: opts } : {}),
    };

    onCustomFieldsChange([...customFields, nextField]);
    setFieldLabel('');
    setFieldOptionsText('');
    setFieldRequired(false);
  };

  return (
    <div className="p-3 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg space-y-3 text-xs font-sans">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#1c1917]">{title}</span>
        {hasCatDefaults && onCopyFromCategory && (
          <button
            type="button"
            onClick={onCopyFromCategory}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#7a1c3b] hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Use Category Options</span>
          </button>
        )}
      </div>

      {/* Existing Variant / Option Groups */}
      {variants.length > 0 && (
        <div className="space-y-1.5">
          {variants.map((v, vIdx) => (
            <div
              key={`${v.name}-${vIdx}`}
              className="bg-white border border-[#EFE8E1] rounded-lg p-2 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#7a1c3b] text-[11px]">{v.name}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveVariantGroup(vIdx)}
                  className="text-[#78716c] hover:text-rose-600 cursor-pointer"
                  title={`Delete ${v.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {v.options.map((opt) => (
                  <span
                    key={opt}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#faf7f2] border border-[#EFE8E1] text-[11px] font-medium text-[#1c1917]"
                  >
                    <span>{opt}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveVariantChoice(vIdx, opt)}
                      className="text-[#78716c] hover:text-rose-700 cursor-pointer"
                      aria-label={`Remove ${opt}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Option Group (e.g. Size -> Small, Medium, Large) */}
      <div className="space-y-1.5 bg-white border border-[#EFE8E1] rounded-lg p-2.5">
        <span className="text-[11px] font-semibold text-[#6A5B60] block">
          Add Choice Option (Size, Shape, Finish, etc.)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <input
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Option name (e.g. Size)"
            className="sm:col-span-4 px-2.5 py-1.5 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-[11px]"
          />
          <input
            type="text"
            value={groupChoices}
            onChange={(e) => setGroupChoices(e.target.value)}
            placeholder="Choices (comma separated, e.g. 6 Inch, 8 Inch)"
            className="sm:col-span-6 px-2.5 py-1.5 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-[11px]"
          />
          <button
            type="button"
            onClick={handleAddVariantGroup}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#7a1c3b] hover:bg-[#5a1230] text-white rounded-lg text-[11px] font-semibold cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Existing Customer Input Fields */}
      {customFields.length > 0 && (
        <div className="space-y-1">
          <span className="text-[10px] font-semibold text-[#6A5B60] block">
            Customer Input Boxes:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {customFields.map((f, fIdx) => (
              <span
                key={f.id || fIdx}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#EFE8E1] text-[11px] font-medium text-[#1c1917]"
              >
                <span>
                  {f.label} ({f.type === 'textarea' ? 'Long Text' : f.type === 'select' ? 'Dropdown' : 'Text'}
                  {f.required ? ' *' : ''})
                </span>
                <button
                  type="button"
                  onClick={() => onCustomFieldsChange(customFields.filter((_, idx) => idx !== fIdx))}
                  className="text-[#78716c] hover:text-rose-700 cursor-pointer"
                  aria-label={`Remove ${f.label}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Add Customer Input Field */}
      <div className="space-y-1.5 bg-white border border-[#EFE8E1] rounded-lg p-2.5">
        <span className="text-[11px] font-semibold text-[#6A5B60] block">
          Add Customer Input Box (Name to print, Quote, etc.)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
          <input
            type="text"
            value={fieldLabel}
            onChange={(e) => setFieldLabel(e.target.value)}
            placeholder="Box label (e.g. Name on Keychain)"
            className="sm:col-span-5 px-2.5 py-1.5 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-[11px]"
          />
          <select
            value={fieldType}
            onChange={(e) => setFieldType(e.target.value as 'text' | 'textarea' | 'select')}
            className="sm:col-span-3 px-2 py-1.5 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-[11px]"
          >
            <option value="text">Text Box</option>
            <option value="textarea">Long Message</option>
            <option value="select">Dropdown List</option>
          </select>
          <label className="sm:col-span-2 inline-flex items-center gap-1 px-1.5 text-[11px] text-[#44403c] cursor-pointer">
            <input
              type="checkbox"
              checked={fieldRequired}
              onChange={(e) => setFieldRequired(e.target.checked)}
              className="rounded text-[#7a1c3b]"
            />
            <span>Required</span>
          </label>
          <button
            type="button"
            onClick={handleAddCustomField}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#1c1917] hover:bg-[#292524] text-white rounded-lg text-[11px] font-semibold cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>
        {fieldType === 'select' && (
          <input
            type="text"
            value={fieldOptionsText}
            onChange={(e) => setFieldOptionsText(e.target.value)}
            placeholder="Dropdown options (comma separated, e.g. Black Text, Gold Text)"
            className="w-full px-2.5 py-1.5 bg-[#faf7f2] border border-[#EFE8E1] rounded-lg text-[11px]"
          />
        )}
      </div>
    </div>
  );
}
