'use client';

import React from 'react';
import { CheckCircle2, Quote, Star } from 'lucide-react';
import { REVIEWS } from '../data/sampleData';

interface ShowcaseReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  comment: string;
  productPurchased: string;
  date: string;
}

const EXTENDED_SHOWCASE_REVIEWS: ShowcaseReview[] = [
  ...REVIEWS.map((r) => ({
    id: r.id,
    author: r.author,
    city: r.city,
    rating: r.rating,
    comment: r.comment,
    productPurchased: r.productPurchased,
    date: r.date,
  })),
  {
    id: 'rev-4',
    author: 'Fathima S.',
    city: 'Chennai',
    rating: 5,
    comment:
      'Ordered a custom gold-foiled Nikah certificate frame with our calligraphy details. Packed with foam and glass protection — looked breathtaking on stage.',
    productPurchased: 'Nikah & Keepsake Frame',
    date: '5 days ago',
  },
  {
    id: 'rev-5',
    author: 'Nivedha P.',
    city: 'Coimbatore',
    rating: 5,
    comment:
      'The handmade hamper felt like opening a luxury boutique parcel. My best friend loved the handwritten note sealed in burgundy wax!',
    productPurchased: 'Curated Gift Hamper',
    date: '1 week ago',
  },
  {
    id: 'rev-6',
    author: 'Hana & Rizwan',
    city: 'Madurai',
    rating: 5,
    comment:
      'Picked up crochet hibiscus clips and frosted rose earrings as bridesmaid favors. Everything looked delicate, uniform, and craft-studio authentic.',
    productPurchased: 'Crochet Hair Clips & Hoops',
    date: '2 weeks ago',
  },
];

function ReviewCard({ review }: { review: ShowcaseReview }) {
  return (
    <article className="w-[290px] sm:w-[340px] shrink-0 bg-white rounded-3xl p-5 sm:p-6 border border-[#EFE8E1] hover:border-[#7A1C3B]/30 shadow-2xs flex flex-col justify-between gap-4 transition-colors select-none">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 text-[#D4AF37]" aria-label={`${review.rating} out of 5 stars`}>
            {Array.from({ length: review.rating }).map((_, idx) => (
              <Star key={idx} className="w-3.5 h-3.5 fill-[#D4AF37]" />
            ))}
          </div>
          <Quote className="w-4 h-4 text-[#C5A059]/60" />
        </div>

        <p className="font-body text-xs sm:text-[13px] text-[#44403C] leading-relaxed line-clamp-4">
          &ldquo;{review.comment}&rdquo;
        </p>
      </div>

      <div className="pt-3 border-t border-[#FAF7F2] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading font-normal text-sm sm:text-base text-[#1C1917] truncate">
            {review.author}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-body font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
            <CheckCircle2 className="w-2.5 h-2.5" />
            <span>Verified</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-body text-[#78716C]">
          <span className="truncate font-medium text-[#7A1C3B]">
            {review.productPurchased}
          </span>
          <span className="shrink-0 text-[#8C827A]">{review.city}</span>
        </div>
      </div>
    </article>
  );
}

export default function CustomerReviewsSection() {
  return (
    <section
      aria-label="Customer Reviews"
      className="py-10 sm:py-14 bg-[#FAF7F2] border-b border-[#EFE8E1] overflow-hidden"
    >
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7A1C3B]" />
              <span className="font-body text-[11px] font-bold tracking-[0.22em] text-[#7A1C3B] uppercase">
                Verified Happy Customers
              </span>
            </div>
            <h2 className="font-heading font-normal text-2xl sm:text-3xl md:text-4xl text-[#1C1917] tracking-tight">
              Loved Across India
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#EFE8E1] shadow-2xs self-start sm:self-auto">
            <div className="flex items-center gap-0.5 text-[#D4AF37]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-[#D4AF37]" />
              ))}
            </div>
            <span className="font-body text-xs font-semibold text-[#1C1917]">
              5.0 Studio Rating
            </span>
          </div>
        </div>
      </div>

      {/* Auto-Scrolling Seamless Marquee Track */}
      <div className="givento-reviews-viewport relative w-full overflow-hidden">
        {/* Soft Left & Right Edge Fades */}
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-y-0 left-0 w-16 md:w-24 bg-gradient-to-r from-[#FAF7F2] to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-y-0 right-0 w-16 md:w-24 bg-gradient-to-l from-[#FAF7F2] to-transparent z-10"
        />

        <div className="givento-reviews-track gap-4 px-4">
          {EXTENDED_SHOWCASE_REVIEWS.map((review) => (
            <ReviewCard key={`track-a-${review.id}`} review={review} />
          ))}
          {EXTENDED_SHOWCASE_REVIEWS.map((review) => (
            <ReviewCard key={`track-b-${review.id}`} review={review} />
          ))}
        </div>
      </div>
    </section>
  );
}
