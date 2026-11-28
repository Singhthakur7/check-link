import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { SafeImage } from '../ui/CommonUI';

export function ProductGallery({
  images,
  productName,
}: {
  images: string[];
  productName: string;
}) {
  const safeImages = images.length > 0 ? images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);

  const currentImg = safeImages[activeIndex] || safeImages[0];

  const prev = () => setActiveIndex((i) => (i === 0 ? safeImages.length - 1 : i - 1));
  const next = () => setActiveIndex((i) => (i === safeImages.length - 1 ? 0 : i + 1));

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  return (
    <div className="space-y-3">
      {/* Primary Showcase Image with Hover Zoom */}
      <div
        className="relative aspect-square rounded-2xl bg-[#F6F6F4] border border-zinc-200/80 overflow-hidden cursor-zoom-in group"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setZoomOrigin(null)}
        onClick={() => setLightboxOpen(true)}
      >
        <SafeImage
          src={currentImg}
          alt={`${productName} — view ${activeIndex + 1}`}
          optimizeWidth={1200}
          className="w-full h-full object-cover transition-transform duration-200"
          style={
            zoomOrigin
              ? {
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: 'scale(1.65)',
                }
              : undefined
          }
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(true);
          }}
          aria-label="Enlarge image"
          className="absolute bottom-3 right-3 p-2.5 bg-white/95 border border-zinc-200 rounded-lg text-zinc-700 hover:text-[#0A0A0B] shadow-sm transition-opacity"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 border border-zinc-200 rounded-full flex items-center justify-center text-[#0A0A0B] hover:bg-white shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 border border-zinc-200 rounded-full flex items-center justify-center text-[#0A0A0B] hover:bg-white shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Navigation */}
      {safeImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {safeImages.map((img, idx) => (
            <button
              key={`${img}_${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-[#F6F6F4] border-2 shrink-0 transition-all ${
                idx === activeIndex
                  ? 'border-[#0A0A0B]'
                  : 'border-zinc-200/80 opacity-75 hover:opacity-100'
              }`}
            >
              <SafeImage
                src={img}
                alt={`${productName} thumbnail ${idx + 1}`}
                optimizeWidth={200}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Enlarged Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close enlarged view"
            className="absolute top-5 right-5 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          {safeImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                aria-label="Previous photo"
                className="absolute left-4 sm:left-8 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                aria-label="Next photo"
                className="absolute right-4 sm:right-8 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[85vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={currentImg}
              alt={productName}
              optimizeWidth={1600}
              className="max-h-[85vh] w-auto object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
