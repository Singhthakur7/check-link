import React, { useState } from 'react';
import {
  Check,
  Clock,
  Headphones,
  Package,
  PackageCheck,
  RotateCcw,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import type { OrderStatus } from '../../types';
import { optimizeImageUrl } from '../../utils/format';

// Resilient Image Component (Zero-Broken-Image Policy)
interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  optimizeWidth?: number;
}

export function SafeImage({
  src,
  alt,
  fallbackTitle,
  optimizeWidth = 800,
  className = '',
  ...rest
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F4F4F2] text-zinc-400 select-none ${className}`}
        aria-label={alt}
      >
        <Headphones className="w-8 h-8 mb-1.5 opacity-60" />
        <span className="text-xs font-medium text-zinc-500 px-3 text-center line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={optimizeImageUrl(src, optimizeWidth)}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-white border border-zinc-200/80 rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-square bg-zinc-100" />
      <div className="p-4 space-y-2.5">
        <div className="h-3 w-24 bg-zinc-100 rounded" />
        <div className="h-4 w-full bg-zinc-100 rounded" />
        <div className="h-4 w-2/3 bg-zinc-100 rounded" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-20 bg-zinc-100 rounded" />
          <div className="h-8 w-24 bg-zinc-100 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 bg-zinc-100 rounded-lg w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border border-zinc-200 rounded-xl bg-white px-6 py-14 text-center max-w-lg mx-auto">
      {icon && (
        <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-700 flex items-center justify-center mx-auto mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-[#0A0A0B] mb-1.5">{title}</h3>
      <p className="text-sm text-zinc-600 mb-6 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`relative bg-white rounded-xl border border-zinc-200 w-full ${maxWidth} max-h-[90vh] overflow-y-auto shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-zinc-200">
            <h2 className="text-base font-semibold text-[#0A0A0B]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 text-zinc-500 hover:text-[#0A0A0B] rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        {!title && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-3 right-3 z-10 p-2 bg-white/90 text-zinc-600 hover:text-[#0A0A0B] rounded-full border border-zinc-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-zinc-600 leading-relaxed mb-6">{message}</p>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-zinc-700 border border-zinc-300 rounded-lg hover:bg-zinc-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 ${
            danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#0A0A0B] hover:bg-zinc-800'
          }`}
        >
          {loading ? 'Processing...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

const TIMELINE_STEPS: { key: OrderStatus; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'placed', label: 'Order Placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: Check },
  { key: 'processing', label: 'Processing', icon: Package },
  { key: 'packed', label: 'Packed', icon: PackageCheck },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Check },
];

export function getOrderStatusLabel(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    placed: 'Order Placed',
    confirmed: 'Order Confirmed',
    processing: 'Processing',
    packed: 'Packed',
    shipped: 'Shipped',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    returned: 'Returned',
  };
  return map[status] || status;
}

export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'cancelled' || status === 'returned') {
    const isCancelled = status === 'cancelled';
    return (
      <div className="flex items-center gap-3 p-4 rounded-lg bg-zinc-50 border border-zinc-200">
        {isCancelled ? (
          <XCircle className="w-5 h-5 text-red-600 shrink-0" />
        ) : (
          <RotateCcw className="w-5 h-5 text-amber-700 shrink-0" />
        )}
        <div>
          <p className="text-sm font-semibold text-[#0A0A0B]">
            {isCancelled ? 'Order Cancelled' : 'Order Returned'}
          </p>
          <p className="text-xs text-zinc-600">
            {isCancelled
              ? 'This order was cancelled and will not be shipped.'
              : 'This shipment has been marked as returned. Refund updates appear in payment status.'}
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = TIMELINE_STEPS.findIndex((s) => s.key === status);

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex items-start justify-between min-w-[600px] relative">
        {TIMELINE_STEPS.map((step, idx) => {
          const completed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          const Icon = step.icon;
          return (
            <div key={step.key} className="flex-1 flex flex-col items-center relative">
              {idx < TIMELINE_STEPS.length - 1 && (
                <div
                  className={`absolute top-4 left-1/2 w-full h-[2px] ${
                    idx < currentIdx ? 'bg-[#0A0A0B]' : 'bg-zinc-200'
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                  completed
                    ? 'bg-[#0A0A0B] border-[#0A0A0B] text-white'
                    : 'bg-white border-zinc-300 text-zinc-400'
                } ${isCurrent ? 'ring-4 ring-zinc-900/10' : ''}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`mt-2 text-xs text-center px-1 whitespace-nowrap ${
                  completed ? 'font-semibold text-[#0A0A0B]' : 'text-zinc-400'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
