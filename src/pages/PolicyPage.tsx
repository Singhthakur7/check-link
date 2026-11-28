import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';

const ZEENKART_FAQS = [
  {
    q: 'Does Zeenkart offer Cash on Delivery (COD) across India?',
    a: 'Yes! Cash on Delivery is available across 19,000+ Indian PIN codes at zero extra fee on eligible orders. You can also check serviceability directly on any product page using our 6-digit PIN code checker.',
  },
  {
    q: 'How long does Zeenkart take to deliver my order?',
    a: 'Most orders are dispatched within 24 hours from our fulfillment centers. Metro deliveries arrive in 2–4 business days, while regional and Tier-2/3 PIN codes typically deliver in 4–6 business days.',
  },
  {
    q: 'How do returns and refunds work?',
    a: 'All eligible products come with a 7-Day Easy Return & Replacement guarantee. Once doorstep pickup is verified, refunds for prepaid orders are issued within 3–5 business days, and replacements are dispatched immediately.',
  },
  {
    q: 'How do I apply a Zeenkart coupon code?',
    a: 'Add your items to the Cart and enter codes like ZEEN10, WELCOME150, or FREESHIP in the Apply Coupon box on the Cart or Checkout page.',
  },
  {
    q: 'How can I track my order live?',
    a: 'Sign in to your Zeenkart account and visit My Orders or the Track Order page. You will see a live status timeline along with your courier partner and AWB tracking ID once shipped.',
  },
];

export function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const { settings } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const key = (type || 'about').toLowerCase();

  const map: Record<string, { title: string; subtitle: string; content: string }> = {
    about: {
      title: 'About Zeenkart',
      subtitle: 'Smart everyday Indian shopping for fashion, home, beauty, and electronics.',
      content:
        'Zeenkart is built to bring thoughtfully curated Indian fashion, home & kitchen essentials, skincare, footwear, and creator electronics together under one trusted roof.\n\nWe partner directly with verified Indian brands and quality-checked suppliers so shoppers across metros, towns, and Tier-2/3 cities enjoy transparent pricing, GST invoices, Cash on Delivery, and fast 7-day returns.',
    },
    contact: {
      title: 'Contact Zeenkart Support',
      subtitle: 'Our customer care team is available Monday to Saturday, 9:00 AM – 8:00 PM IST.',
      content:
        'Have a question about sizing, delivery PIN codes, bulk orders, or an existing shipment? Reach out to our support desk using the verified contact details below and include your Order ID (e.g. ZK-...) for faster resolution.',
    },
    help: {
      title: 'Zeenkart Help Center',
      subtitle: 'Quick answers for orders, shipping, returns, payments, and account support.',
      content:
        'Need help with a recent purchase? You can cancel newly placed orders directly from My Account → My Orders, track live shipments from the Track Order page, or browse the frequently asked questions below.',
    },
    faq: {
      title: 'Frequently Asked Questions',
      subtitle: 'Everything you need to know about shopping on Zeenkart.',
      content:
        'Browse answers to our most common customer questions regarding Cash on Delivery, Pan-India shipping, coupons, and 7-day doorstep returns.',
    },
    shipping: {
      title: 'Shipping & Delivery Policy',
      subtitle: 'Fast Pan-India dispatch across 19,000+ serviceable PIN codes.',
      content: `Orders above ₹${settings.freeShippingThreshold} qualify for Free Express Delivery across India. Orders below ₹${settings.freeShippingThreshold} carry a flat ₹${settings.standardShippingFee} delivery fee unless a free shipping coupon (like FREESHIP) is applied.\n\nOrders are packed and dispatched within 24 business hours. You receive live timeline tracking and courier AWB updates inside your Zeenkart account.`,
    },
    returns: {
      title: 'Return & Replacement Policy',
      subtitle: '7-Day hassle-free doorstep pickup and exchange.',
      content:
        settings.returnPolicy ||
        'Zeenkart offers a 7-day easy return and replacement window for damaged, defective, incorrect, or unused items with original tags and packaging intact. Doorstep pickup is arranged across serviceable PIN codes at no extra cost.',
    },
    refunds: {
      title: 'Refund Policy',
      subtitle: 'Transparent and timely refunds after quality verification.',
      content:
        settings.refundPolicy ||
        'Once your returned item is picked up and verified, refunds are initiated within 24 hours and credited to your original payment source or bank/UPI account within 3–5 business days.',
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'How Zeenkart protects your account and delivery information.',
      content:
        settings.privacyPolicy ||
        'Your personal details—name, mobile number, email, and delivery addresses—are used strictly to fulfill orders, generate GST invoices, provide shipment updates, and support your Zeenkart account. We never sell customer data to third parties.',
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Guidelines governing purchases and storefront use on Zeenkart.',
      content:
        settings.termsConditions ||
        'All orders placed on Zeenkart are subject to real-time inventory availability, serviceable PIN code verification, and applicable Indian consumer protection regulations. Coupon discounts apply only when minimum cart conditions are met.',
    },
    careers: {
      title: 'Careers at Zeenkart',
      subtitle: 'Build the next generation of trustworthy Indian e-commerce.',
      content:
        'We are growing across Engineering, Category Merchandising, Supply Chain Operations, and Customer Delight in Bengaluru and New Delhi.\n\nSend your portfolio or resume to our team email below with the role you are excited about.',
    },
  };

  const entry = map[key] || map.about;
  const showFaqs = key === 'faq' || key === 'help';

  useDocumentSeo({
    title: `${entry.title} — ${settings.storeName}`,
    description: entry.subtitle,
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#115E59]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Zeenkart Home
      </Link>

      <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">{entry.title}</h1>
          <p className="text-sm text-[#64748B] mt-1">{entry.subtitle}</p>
        </div>

        <div className="text-sm sm:text-base text-[#1F2937] leading-relaxed whitespace-pre-line pt-4 border-t border-[#E5E7EB]">
          {entry.content}
        </div>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4">
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
            <Mail className="w-4 h-4 text-[#0F766E]" />
            <p className="text-xs font-bold text-[#1F2937]">Support Email</p>
            <p className="text-xs text-[#64748B] break-all">{settings.email}</p>
          </div>
          {settings.phone && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
              <Phone className="w-4 h-4 text-[#0F766E]" />
              <p className="text-xs font-bold text-[#1F2937]">Customer Care</p>
              <p className="text-xs text-[#64748B]">{settings.phone}</p>
            </div>
          )}
          {settings.address && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] space-y-1">
              <MapPin className="w-4 h-4 text-[#0F766E]" />
              <p className="text-xs font-bold text-[#1F2937]">Registered Office</p>
              <p className="text-xs text-[#64748B]">{settings.address}</p>
            </div>
          )}
        </div>
      </div>

      {/* Interactive FAQ Accordion */}
      {showFaqs && (
        <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-[#1F2937]">Popular Questions</h2>
          <div className="divide-y divide-[#E5E7EB]">
            {ZEENKART_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#1F2937]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#0F766E] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-xs sm:text-sm text-[#64748B] leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
