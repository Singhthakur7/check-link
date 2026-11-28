import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';

export function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const { settings } = useStore();

  const map: Record<string, { title: string; content: string }> = {
    returns: {
      title: 'Return & Replacement Policy',
      content: settings.returnPolicy || '7-day replacement guarantee for defective or damaged items.',
    },
    refunds: {
      title: 'Refund Policy',
      content: settings.refundPolicy || 'Refunds are processed within 3–5 business days after pickup verification.',
    },
    privacy: {
      title: 'Privacy Policy',
      content: settings.privacyPolicy || 'Customer data is strictly used for order delivery and support.',
    },
    terms: {
      title: 'Terms & Conditions',
      content: settings.termsConditions || 'All orders are subject to stock availability and Pan-India shipping guidelines.',
    },
  };

  const entry = map[type || 'returns'] || map.returns;

  useDocumentSeo({
    title: `${entry.title} — ${settings.storeName}`,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-[#0A0A0B] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Storefront
      </Link>
      <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0B] mb-6">{entry.title}</h1>
      <div className="prose prose-zinc max-w-none text-sm sm:text-base text-zinc-700 leading-relaxed whitespace-pre-line border border-zinc-200 rounded-2xl bg-white p-6 sm:p-8">
        {entry.content}
      </div>
      <div className="mt-8 text-xs text-zinc-500">
        For support inquiries, email <span className="font-medium text-[#0A0A0B]">{settings.email}</span> or call{' '}
        <span className="font-medium text-[#0A0A0B]">{settings.phone}</span>.
      </div>
    </div>
  );
}
