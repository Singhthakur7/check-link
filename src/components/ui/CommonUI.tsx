import React, { useState } from 'react';
import {
  Check,
  Clock,
  Package,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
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
        className={`flex flex-col items-center justify-center bg-[#FFFDF7] text-[#64748B] select-none ${className}`}
        aria-label={alt}
      >
        <ShoppingBag className="w-7 h-7 mb-1.5 text-[#0F766E]/60" />
        <span className="text-xs font-medium text-[#64748B] px-3 text-center line-clamp-2">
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
    <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden animate-pulse">
      <div className="aspect-[4/4] bg-slate-100" />
      <div className="p-3 sm:p-4 space-y-2.5">
        <div className="h-3 w-20 bg-slate-100 rounded" />
        <div className="h-4 w-full bg-slate-100 rounded" />
        <div className="h-4 w-2/3 bg-slate-100 rounded" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-20 bg-slate-100 rounded" />
          <div className="h-8 w-16 bg-slate-100 rounded-md" />
        </div>
      </div>
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 bg-slate-100 rounded-lg w-full" />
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
    <div className="border border-[#E5E7EB] rounded-xl bg-white px-6 py-12 sm:py-14 text-center max-w-lg mx-auto">
      {icon && (
        <div className="w-12 h-12 rounded-full bg-[#D1FAE5]/60 text-[#0F766E] flex items-center justify-center mx-auto mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-[#1F2937] mb-1.5">{title}</h3>
      <p className="text-sm text-[#64748B] mb-6 leading-relaxed">{description}</p>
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`relative bg-white rounded-xl border border-[#E5E7EB] w-full ${maxWidth} max-h-[90vh] overflow-y-auto shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-[#E5E7EB]">
            <h2 className="text-base font-semibold text-[#1F2937]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-1.5 text-[#64748B] hover:text-[#1F2937] rounded-lg hover:bg-slate-100 transition-colors"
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
            className="absolute top-3 right-3 z-10 p-2 bg-white/95 text-[#64748B] hover:text-[#1F2937] rounded-full border border-[#E5E7EB] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <div className="p-5 sm:p-6">{children}</div>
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
      <p className="text-sm text-[#64748B] leading-relaxed mb-6">{message}</p>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-[#1F2937] border border-[#E5E7EB] rounded-lg hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 ${
            danger ? 'bg-[#E85D4F] hover:bg-red-600' : 'bg-[#0F766E] hover:bg-[#115E59]'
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
      <div className="flex items-center gap-3 p-4 rounded-lg bg-[#FFFDF7] border border-[#E5E7EB]">
        {isCancelled ? (
          <XCircle className="w-5 h-5 text-[#E85D4F] shrink-0" />
        ) : (
          <RotateCcw className="w-5 h-5 text-amber-700 shrink-0" />
        )}
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">
            {isCancelled ? 'Order Cancelled' : 'Order Returned'}
          </p>
          <p className="text-xs text-[#64748B]">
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
      <div className="flex items-start justify-between min-w-[580px] relative">
        {TIMELINE_STEPS.map((step, idx) => {
          const completed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          const Icon = step.icon;
          return (
            <div key={step.key} className="flex-1 flex flex-col items-center relative">
              {idx < TIMELINE_STEPS.length - 1 && (
                <div
                  className={`absolute top-4 left-1/2 w-full h-[2px] ${
                    idx < currentIdx ? 'bg-[#0F766E]' : 'bg-[#E5E7EB]'
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                  completed
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-white border-[#CBD5E1] text-[#64748B]'
                } ${isCurrent ? 'ring-4 ring-[#D1FAE5]' : ''}`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`mt-2 text-xs text-center px-1 whitespace-nowrap ${
                  completed ? 'font-semibold text-[#0F766E]' : 'text-[#64748B]'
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
