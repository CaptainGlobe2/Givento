'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Upload,
} from 'lucide-react';
import { Category, Product } from '../../types';
import { SiteSettings } from '../../lib/storeTypes';
import {
  WEBSITE_IMAGE_SECTIONS,
  WEBSITE_IMAGE_SLOTS,
  WebsiteImageSectionId,
  resolveWebsiteImage,
  uploadWebsiteImageFile,
} from '../../lib/websiteImages';

interface WebsiteImageManagerProps {
  settings: SiteSettings | null;
  products: Product[];
  categories: Category[];
  onSaveSiteImages: (nextImages: Record<string, string>) => Promise<void>;
  onSaveProductImage: (productId: string, nextImageUrl: string) => Promise<void>;
}

interface ImageManagementCardProps {
  title: string;
  subtitle: string;
  badge?: string;
  currentUrl: string;
  stagedUrl?: string;
  defaultUrl?: string;
  aspectClass?: string;
  onStageUrl: (nextUrl: string) => void;
  onResetStage: () => void;
  onSave: () => Promise<void>;
}

function ImageManagementCard({
  title,
  subtitle,
  badge,
  currentUrl,
  stagedUrl,
  defaultUrl,
  aspectClass = 'aspect-[16/10]',
  onStageUrl,
  onResetStage,
  onSave,
}: ImageManagementCardProps) {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const effectiveUrl = stagedUrl ?? currentUrl;
  const hasPendingChange = stagedUrl !== undefined && stagedUrl !== currentUrl;
  const isModifiedFromDefault = Boolean(defaultUrl && currentUrl !== defaultUrl);

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setJustSaved(false);
    setIsUploading(true);
    try {
      const uploadedUrl = await uploadWebsiteImageFile(file);
      onStageUrl(uploadedUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveClick = async () => {
    if (!hasPendingChange || isSaving) return;
    setErrorMsg('');
    setIsSaving(true);
    try {
      await onSave();
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className={`bg-white rounded-2xl border overflow-hidden shadow-2xs flex flex-col justify-between transition-all ${
        hasPendingChange
          ? 'border-[#C5A059] ring-2 ring-[#C5A059]/20'
          : 'border-[#EFE8E1] hover:border-[#DFD5CB]'
      }`}
    >
      {/* Hidden native file inputs for Upload Image & Replace Image */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        onChange={handleFilePicked}
        className="hidden"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        onChange={handleFilePicked}
        className="hidden"
      />

      {/* Current Image Preview */}
      <div>
        <div className={`relative w-full ${aspectClass} bg-[#FAF7F2] border-b border-[#EFE8E1] overflow-hidden`}>
          {effectiveUrl ? (
            <img
              src={effectiveUrl}
              alt={title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/sunflower-bouquet.svg';
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#A8A29E] gap-1.5">
              <ImageIcon className="w-7 h-7" />
              <span className="text-[11px]">No image set</span>
            </div>
          )}

          {/* Status Pill */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            {hasPendingChange ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold tracking-wide shadow-xs">
                Preview Ready — Save to Publish
              </span>
            ) : justSaved ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold tracking-wide shadow-xs flex items-center gap-1">
                <Check className="w-3 h-3" />
                Live on Website
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-[#1C1917]/75 backdrop-blur-xs text-white text-[10px] font-medium">
                {isModifiedFromDefault ? 'Custom Image' : 'Current Preview'}
              </span>
            )}
          </div>

          {badge && (
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/95 text-[#7A1C3B] border border-[#EFE8E1] text-[10px] font-bold shadow-2xs">
              {badge}
            </span>
          )}

          {isUploading && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-[#7A1C3B]">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-semibold">Uploading image...</span>
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="p-4 pb-3 space-y-1">
          <h4 className="font-heading font-medium text-sm sm:text-base text-[#1C1917] leading-snug line-clamp-1">
            {title}
          </h4>
          <p className="font-body text-[11px] text-[#78716C] leading-relaxed line-clamp-2">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Controls: Upload Image, Replace Image, Save Changes */}
      <div className="px-4 pb-4 space-y-2.5">
        {errorMsg && (
          <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 font-medium">
            {errorMsg}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isUploading || isSaving}
            onClick={() => uploadInputRef.current?.click()}
            className="px-3 py-2 rounded-xl border border-[#E5DACD] bg-[#FAF7F2] hover:bg-[#F3ECE2] text-[#1C1917] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5 text-[#7A1C3B]" />
            <span>Upload Image</span>
          </button>

          <button
            type="button"
            disabled={isUploading || isSaving}
            onClick={() => replaceInputRef.current?.click()}
            className="px-3 py-2 rounded-xl border border-[#E5DACD] bg-white hover:bg-[#FAF7F2] text-[#7A1C3B] text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Replace Image</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasPendingChange || isUploading || isSaving}
            onClick={handleSaveClick}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              hasPendingChange
                ? 'bg-[#7A1C3B] hover:bg-[#5A1230] text-white shadow-xs'
                : justSaved
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#F3ECE2] text-[#8C827A] cursor-not-allowed'
            }`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : justSaved && !hasPendingChange ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved Changes</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </>
            )}
          </button>

          {hasPendingChange && (
            <button
              type="button"
              disabled={isSaving}
              onClick={onResetStage}
              title="Discard unsaved preview"
              className="p-2.5 rounded-xl border border-[#EFE8E1] hover:bg-[#FAF7F2] text-[#78716C] hover:text-[#1C1917] transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WebsiteImageManager({
  settings,
  products,
  categories,
  onSaveSiteImages,
  onSaveProductImage,
}: WebsiteImageManagerProps) {
  const [activeSection, setActiveSection] = useState<'all' | WebsiteImageSectionId>('all');
  const [productQuery, setProductQuery] = useState('');
  const [stagedSiteImages, setStagedSiteImages] = useState<Record<string, string>>({});
  const [stagedProductImages, setStagedProductImages] = useState<Record<string, string>>({});
  const [isSavingAll, setIsSavingAll] = useState(false);

  const liveSiteImages = useMemo(() => settings?.websiteImages || {}, [settings]);

  // Combine built-in category slots with any dynamic categories created in Admin
  const categorySlots = useMemo(() => {
    const builtIn = WEBSITE_IMAGE_SLOTS.filter((s) => s.section === 'category');
    const knownKeys = new Set(builtIn.map((s) => s.key));
    const dynamicExtras = categories
      .filter((c) => {
        const key = `category.${(c.slug || c.id).toLowerCase()}`;
        const altKey = `category.${c.id.toLowerCase()}`;
        return !knownKeys.has(key) && !knownKeys.has(altKey);
      })
      .map((c) => ({
        key: `category.${c.slug || c.id}`,
        section: 'category' as const,
        label: `${c.plainName || c.name} Category Avatar`,
        description: c.description || 'Circular storefront category avatar image.',
        location: `/category/${c.slug || c.id}`,
        defaultUrl: '/images/sunflower-bouquet.svg',
      }));
    return [...builtIn, ...dynamicExtras];
  }, [categories]);

  const newArrivalsProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    const nonFeatured = products.filter((p) => !p.featured);
    return [...featured, ...nonFeatured].slice(0, 12);
  }, [products]);

  const filteredCatalogProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.categoryName || p.realmName || '').toLowerCase().includes(q)
    );
  }, [products, productQuery]);

  const pendingSiteKeys = Object.keys(stagedSiteImages).filter((k) => {
    const liveVal = resolveWebsiteImage(liveSiteImages, k);
    return stagedSiteImages[k] !== liveVal;
  });

  const pendingProductIds = Object.keys(stagedProductImages).filter((id) => {
    const prod = products.find((p) => p.id === id);
    const liveVal = prod?.images?.[0] || '/images/sunflower-bouquet.svg';
    return stagedProductImages[id] !== liveVal;
  });

  const totalPendingCount = pendingSiteKeys.length + pendingProductIds.length;

  const saveSingleSiteSlot = async (key: string) => {
    const nextUrl = stagedSiteImages[key];
    if (!nextUrl) return;
    const merged = { ...liveSiteImages, [key]: nextUrl };
    await onSaveSiteImages(merged);
    setStagedSiteImages((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const saveSingleProductSlot = async (productId: string) => {
    const nextUrl = stagedProductImages[productId];
    if (!nextUrl) return;
    await onSaveProductImage(productId, nextUrl);
    setStagedProductImages((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  };

  const handleSaveAllPending = async () => {
    if (totalPendingCount === 0 || isSavingAll) return;
    setIsSavingAll(true);
    try {
      if (pendingSiteKeys.length > 0) {
        const merged = { ...liveSiteImages };
        pendingSiteKeys.forEach((k) => {
          merged[k] = stagedSiteImages[k];
        });
        await onSaveSiteImages(merged);
      }

      for (const id of pendingProductIds) {
        await onSaveProductImage(id, stagedProductImages[id]);
      }

      setStagedSiteImages({});
      setStagedProductImages({});
    } finally {
      setIsSavingAll(false);
    }
  };

  const visibleSections = WEBSITE_IMAGE_SECTIONS.filter(
    (sec) => activeSection === 'all' || sec.id === activeSection
  );

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="bg-white border border-[#EFE8E1] rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-2xl text-[#1C1917]">
              Website Image Management
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#F6E9EE] text-[#7A1C3B] text-[10px] font-bold uppercase tracking-wider">
              Live CMS
            </span>
          </div>
          <p className="font-body text-xs sm:text-sm text-[#78716C] max-w-2xl">
            Upload and replace images across every section of Givento.in right here. Save Changes publishes directly to the live website without touching any code or URLs.
          </p>
        </div>

        {totalPendingCount > 0 && (
          <button
            type="button"
            disabled={isSavingAll}
            onClick={handleSaveAllPending}
            className="shrink-0 px-5 py-3 rounded-xl bg-[#7A1C3B] hover:bg-[#5A1230] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition cursor-pointer disabled:opacity-60"
          >
            {isSavingAll ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save All {totalPendingCount} Pending {totalPendingCount === 1 ? 'Change' : 'Changes'}</span>
          </button>
        )}
      </div>

      {/* Section Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveSection('all')}
          className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
            activeSection === 'all'
              ? 'bg-[#7A1C3B] text-white shadow-xs'
              : 'bg-white text-[#57534E] border border-[#EFE8E1] hover:bg-[#FAF7F2]'
          }`}
        >
          All Sections
        </button>

        {WEBSITE_IMAGE_SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setActiveSection(sec.id)}
            className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
              activeSection === sec.id
                ? 'bg-[#7A1C3B] text-white shadow-xs'
                : 'bg-white text-[#57534E] border border-[#EFE8E1] hover:bg-[#FAF7F2]'
            }`}
          >
            {sec.title}
          </button>
        ))}
      </div>

      {/* Sections Grid */}
      <div className="space-y-8">
        {visibleSections.map((section) => {
          if (section.id === 'new_arrivals') {
            return (
              <section key={section.id} className="space-y-4">
                <div className="border-b border-[#EFE8E1] pb-2.5 flex items-end justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-xl text-[#1C1917]">{section.title}</h3>
                    <p className="font-body text-xs text-[#78716C]">{section.description}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#8C827A]">
                    {newArrivalsProducts.length} items
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {newArrivalsProducts.map((p) => {
                    const liveUrl = p.images?.[0] || '/images/sunflower-bouquet.svg';
                    return (
                      <ImageManagementCard
                        key={`new-arrival-${p.id}`}
                        title={p.name}
                        subtitle={`${p.categoryName || p.realmName || 'Catalog'} · Featured in New Arrivals`}
                        badge="New Arrival"
                        aspectClass="aspect-[4/3]"
                        currentUrl={liveUrl}
                        stagedUrl={stagedProductImages[p.id]}
                        onStageUrl={(url) =>
                          setStagedProductImages((prev) => ({ ...prev, [p.id]: url }))
                        }
                        onResetStage={() =>
                          setStagedProductImages((prev) => {
                            const copy = { ...prev };
                            delete copy[p.id];
                            return copy;
                          })
                        }
                        onSave={() => saveSingleProductSlot(p.id)}
                      />
                    );
                  })}
                </div>
              </section>
            );
          }

          if (section.id === 'product') {
            return (
              <section key={section.id} className="space-y-4">
                <div className="border-b border-[#EFE8E1] pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-xl text-[#1C1917]">{section.title}</h3>
                    <p className="font-body text-xs text-[#78716C]">{section.description}</p>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#8C827A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder="Filter product images..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#EFE8E1] bg-white text-xs text-[#1C1917] focus:outline-none focus:border-[#7A1C3B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredCatalogProducts.map((p) => {
                    const liveUrl = p.images?.[0] || '/images/sunflower-bouquet.svg';
                    return (
                      <ImageManagementCard
                        key={`prod-img-${p.id}`}
                        title={p.name}
                        subtitle={`${p.categoryName || p.realmName || 'Studio Craft'} · /product/${p.slug}`}
                        badge={p.categoryName || p.realmName}
                        aspectClass="aspect-square"
                        currentUrl={liveUrl}
                        stagedUrl={stagedProductImages[p.id]}
                        onStageUrl={(url) =>
                          setStagedProductImages((prev) => ({ ...prev, [p.id]: url }))
                        }
                        onResetStage={() =>
                          setStagedProductImages((prev) => {
                            const copy = { ...prev };
                            delete copy[p.id];
                            return copy;
                          })
                        }
                        onSave={() => saveSingleProductSlot(p.id)}
                      />
                    );
                  })}
                </div>
              </section>
            );
          }

          const slots =
            section.id === 'category'
              ? categorySlots
              : WEBSITE_IMAGE_SLOTS.filter((s) => s.section === section.id);

          return (
            <section key={section.id} className="space-y-4">
              <div className="border-b border-[#EFE8E1] pb-2.5 flex items-end justify-between gap-3">
                <div>
                  <h3 className="font-heading text-xl text-[#1C1917]">{section.title}</h3>
                  <p className="font-body text-xs text-[#78716C]">{section.description}</p>
                </div>
                <span className="text-[11px] font-semibold text-[#8C827A]">
                  {slots.length} {slots.length === 1 ? 'image' : 'images'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {slots.map((slot) => {
                  const currentUrl = resolveWebsiteImage(liveSiteImages, slot.key, slot.defaultUrl);
                  return (
                    <ImageManagementCard
                      key={slot.key}
                      title={slot.label}
                      subtitle={`${slot.description} (${slot.location})`}
                      aspectClass={section.id === 'category' ? 'aspect-square' : 'aspect-[16/10]'}
                      currentUrl={currentUrl}
                      defaultUrl={slot.defaultUrl}
                      stagedUrl={stagedSiteImages[slot.key]}
                      onStageUrl={(url) =>
                        setStagedSiteImages((prev) => ({ ...prev, [slot.key]: url }))
                      }
                      onResetStage={() =>
                        setStagedSiteImages((prev) => {
                          const copy = { ...prev };
                          delete copy[slot.key];
                          return copy;
                        })
                      }
                      onSave={() => saveSingleSiteSlot(slot.key)}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
