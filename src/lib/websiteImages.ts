export type WebsiteImageSectionId =
  | 'hero'
  | 'category'
  | 'about'
  | 'contact'
  | 'new_arrivals'
  | 'product'
  | 'banner'
  | 'other';

export interface WebsiteImageSectionMeta {
  id: WebsiteImageSectionId;
  title: string;
  description: string;
}

export interface WebsiteImageSlot {
  key: string;
  section: Exclude<WebsiteImageSectionId, 'new_arrivals' | 'product'>;
  label: string;
  description: string;
  location: string;
  defaultUrl: string;
}

export const WEBSITE_IMAGE_SECTIONS: WebsiteImageSectionMeta[] = [
  {
    id: 'hero',
    title: 'Homepage Hero Images',
    description: 'Slides featured in the full-width carousel at the top of the home page.',
  },
  {
    id: 'category',
    title: 'Category Images',
    description: 'Circular category visuals shown in the storefront category strip.',
  },
  {
    id: 'about',
    title: 'About Us Studio Images',
    description: 'Storytelling and craft workshop images displayed on the About Us page.',
  },
  {
    id: 'contact',
    title: 'Contact Us Background Images',
    description: 'Header backdrop visual displayed behind the Contact Us hero section.',
  },
  {
    id: 'new_arrivals',
    title: 'New Arrivals Images',
    description: 'Primary display images for items featured in the New Arrivals carousel.',
  },
  {
    id: 'product',
    title: 'Product Images',
    description: 'Primary catalog product photos shown on product cards and detail pages.',
  },
  {
    id: 'banner',
    title: 'Banner Images',
    description: 'Welcome modal showcase visuals and fallback storefront banner photography.',
  },
  {
    id: 'other',
    title: 'Other Website Images',
    description: 'Studio emblem, customer review samples, tracking thumbnails, and defaults.',
  },
];

export const WEBSITE_IMAGE_SLOTS: WebsiteImageSlot[] = [
  // Homepage Hero Images
  {
    key: 'hero.slide1',
    section: 'hero',
    label: 'Hero Slide 1 — Limited Offer Banner',
    description: 'Opening hero banner for the storefront welcome offer slider.',
    location: '/ (Hero Carousel Slide 1)',
    defaultUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1600&q=85',
  },
  {
    key: 'hero.slide2',
    section: 'hero',
    label: 'Hero Slide 2 — Everlasting Bouquets',
    description: 'Handcrafted everlasting crepe paper and chocolate bouquet banner.',
    location: '/ (Hero Carousel Slide 2)',
    defaultUrl:
      'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=1600&q=85',
  },
  {
    key: 'hero.slide3',
    section: 'hero',
    label: 'Hero Slide 3 — Aesthetic Gift Hampers',
    description: 'Curated celebration boxes and keepsake gift hamper banner.',
    location: '/ (Hero Carousel Slide 3)',
    defaultUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1600&q=85',
  },
  {
    key: 'hero.slide4',
    section: 'hero',
    label: 'Hero Slide 4 — Anti-Tarnish Jewellery',
    description: 'Waterproof 18k PVD everyday stainless steel jewellery showcase.',
    location: '/ (Hero Carousel Slide 4)',
    defaultUrl:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1600&q=85',
  },

  // Category Images
  {
    key: 'category.stainless-steel-jewellery',
    section: 'category',
    label: 'Jewellery Category Avatar',
    description: 'Circular category image for Anti-Tarnish Jewellery.',
    location: '/category/stainless-steel-jewellery',
    defaultUrl:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.bouquets',
    section: 'category',
    label: 'Bouquets Category Avatar',
    description: 'Circular category image for Sunflowers, Roses & Custom Bouquets.',
    location: '/category/bouquets',
    defaultUrl:
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.gift-hampers',
    section: 'category',
    label: 'Hampers Category Avatar',
    description: 'Circular category image for Curated Gift Hampers.',
    location: '/category/gift-hampers',
    defaultUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.hair-accessories',
    section: 'category',
    label: 'Hair Clips Category Avatar',
    description: 'Circular category image for Crochet & Floral Hair Accessories.',
    location: '/category/hair-accessories',
    defaultUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.resin-art',
    section: 'category',
    label: 'Resin Art Category Avatar',
    description: 'Circular category image for Clocks & Botanical Resin Keepsakes.',
    location: '/category/resin-art',
    defaultUrl:
      'https://images.unsplash.com/photo-1582738411706-bfc8e691d1c2?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.crafts',
    section: 'category',
    label: 'Crafts Category Avatar',
    description: 'Circular category image for Handmade Studio Crafts.',
    location: '/category/crafts',
    defaultUrl:
      'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.keychains',
    section: 'category',
    label: 'Keychains Category Avatar',
    description: 'Circular category image for Personalized Resin Keychains.',
    location: '/category/keychains',
    defaultUrl:
      'https://images.unsplash.com/photo-1611591475155-4284ec28d351?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.phone-charms',
    section: 'category',
    label: 'Charms Category Avatar',
    description: 'Circular category image for Beaded Straps & Bag Charms.',
    location: '/category/phone-charms',
    defaultUrl:
      'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.others',
    section: 'category',
    label: 'Others Category Avatar',
    description: 'Circular category image for Studio Exclusives.',
    location: '/category/others',
    defaultUrl:
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.gifts',
    section: 'category',
    label: 'Gifts Category Avatar',
    description: 'Circular category image for Special Occasion Gifts.',
    location: '/category/gifts',
    defaultUrl:
      'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=320&q=80',
  },
  {
    key: 'category.frames',
    section: 'category',
    label: 'Frames Category Avatar',
    description: 'Circular category image for Nikah & Keepsake Frames.',
    location: '/category/frames',
    defaultUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=320&q=80',
  },

  // About Us Studio Images
  {
    key: 'about.story1',
    section: 'about',
    label: 'Our Story — Bouquets Photo',
    description: 'Top-left image in the Our Story two-column showcase.',
    location: '/about (Our Story Left Tile)',
    defaultUrl:
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=600&q=80',
  },
  {
    key: 'about.story2',
    section: 'about',
    label: 'Our Story — Frames Photo',
    description: 'Bottom-right image in the Our Story two-column showcase.',
    location: '/about (Our Story Right Tile)',
    defaultUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80',
  },
  {
    key: 'about.cardBouquets',
    section: 'about',
    label: 'Workshop Card — Everlasting Bouquets',
    description: 'Craft showcase card photo for paper flower bouquets.',
    location: '/about (What We Make #1)',
    defaultUrl:
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=600&q=80',
  },
  {
    key: 'about.cardFrames',
    section: 'about',
    label: 'Workshop Card — Nikah & Keepsake Frames',
    description: 'Craft showcase card photo for custom glass & gold-foil frames.',
    location: '/about (What We Make #2)',
    defaultUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80',
  },
  {
    key: 'about.cardJewellery',
    section: 'about',
    label: 'Workshop Card — Everyday Jewellery',
    description: 'Craft showcase card photo for waterproof PVD jewellery.',
    location: '/about (What We Make #3)',
    defaultUrl:
      'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=600&q=80',
  },
  {
    key: 'about.cardHampers',
    section: 'about',
    label: 'Workshop Card — Curated Hampers',
    description: 'Craft showcase card photo for gift boxes & wax-sealed hampers.',
    location: '/about (What We Make #4)',
    defaultUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=600&q=80',
  },

  // Contact Us Background Images
  {
    key: 'contact.heroBg',
    section: 'contact',
    label: 'Contact Page Hero Background',
    description: 'Full-width editorial background visual behind the Contact Us title.',
    location: '/contact (Hero Banner Backdrop)',
    defaultUrl:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1600&q=80',
  },

  // Banner Images
  {
    key: 'banner.welcomeHeroMain',
    section: 'banner',
    label: 'Welcome Screen — Center Showcase Banner',
    description: 'Primary centerpiece image displayed in the Welcome modal.',
    location: 'Welcome Screen (Center Featured Card)',
    defaultUrl:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=500&q=80',
  },
  {
    key: 'banner.welcomeLeft',
    section: 'banner',
    label: 'Welcome Screen — Left Floral Showcase',
    description: 'Left editorial photo displayed inside the Welcome modal.',
    location: 'Welcome Screen (Left Feature Card)',
    defaultUrl:
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=400&q=80',
  },
  {
    key: 'banner.welcomeRight',
    section: 'banner',
    label: 'Welcome Screen — Right Jewellery Showcase',
    description: 'Right editorial photo displayed inside the Welcome modal.',
    location: 'Welcome Screen (Right Feature Card)',
    defaultUrl:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=400&q=80',
  },
  {
    key: 'banner.catalogBackdrop',
    section: 'banner',
    label: 'Storefront Default Product Banner / Fallback',
    description: 'Fallback studio image shown when a product card has no uploaded photo.',
    location: 'Catalog / New Arrivals / Category Fallback',
    defaultUrl:
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80',
  },

  // Other Website Images
  {
    key: 'other.brandLogo',
    section: 'other',
    label: 'Givento Studio Logo Emblem',
    description: 'Brand icon displayed on the admin dashboard, login page, and metadata.',
    location: '/admin, /admin/login & Site Metadata',
    defaultUrl: '/images/givento-logo.png',
  },
  {
    key: 'other.reviewSample1',
    section: 'other',
    label: 'Product Review Sample Photo 1',
    description: 'Customer unboxing sample image attached to resin reviews.',
    location: '/product/[slug] (Customer Reviews #1)',
    defaultUrl: '/images/resin-keychain.svg',
  },
  {
    key: 'other.reviewSample2',
    section: 'other',
    label: 'Product Review Sample Photo 2',
    description: 'Customer unboxing sample image attached to Nikah frame reviews.',
    location: '/product/[slug] (Customer Reviews #2)',
    defaultUrl: '/images/nikah-frame.svg',
  },
  {
    key: 'other.orderFallback',
    section: 'other',
    label: 'Order Tracking Default Thumbnail',
    description: 'Fallback thumbnail shown on order tracking items without a product image.',
    location: '/track & /order/[id]',
    defaultUrl:
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=400&q=80',
  },
];

const DEFAULT_SLOT_MAP = new Map<string, string>(
  WEBSITE_IMAGE_SLOTS.map((slot) => [slot.key, slot.defaultUrl])
);

/** Return built-in default URL for a registered website image slot key. */
export function getDefaultWebsiteImage(key: string): string {
  return DEFAULT_SLOT_MAP.get(key) || '/images/sunflower-bouquet.svg';
}

/** Resolve live override URL if non-empty, otherwise return explicit fallback or registered default. */
export function resolveWebsiteImage(
  websiteImages: Record<string, string> | undefined | null,
  key: string,
  explicitFallback?: string
): string {
  const configured = websiteImages?.[key];
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim();
  }
  if (explicitFallback && explicitFallback.trim().length > 0) {
    return explicitFallback.trim();
  }
  return getDefaultWebsiteImage(key);
}

/** Upload an image file to /api/upload and return the hosted URL. */
export async function uploadWebsiteImageFile(file: File): Promise<string> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WEBP, GIF, or SVG image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size exceeds the 5MB limit. Please choose a smaller file.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !data.url) {
    throw new Error(data.error || 'Failed to upload image. Please try again.');
  }
  return data.url;
}
