import React, { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentSeo } from '../hooks/useDocumentTitle';

interface TermsClause {
  id: string;
  number: string;
  title: string;
  titleHi: string;
  summary: string;
  points: string[];
}

const ZEENKART_TERMS_SECTIONS: TermsClause[] = [
  {
    id: 'acceptance',
    number: '01',
    title: 'Platform Overview & Acceptance of Terms',
    titleHi: 'प्लेटफ़ॉर्म परिचय और शर्तों की स्वीकृति',
    summary:
      'These Terms & Conditions govern your access to and use of the Zeenkart shopping website, mobile web app, and buyer/seller services operated by Zeenkart Commerce India Private Limited.',
    points: [
      'By browsing, registering an account, adding items to your cart, or placing an order on Zeenkart, you agree to be legally bound by these Terms & Conditions and all linked store policies.',
      'Zeenkart operates as a value-first Indian e-commerce platform offering Mobile Accessories, Audio (Earbuds, Headphones, Neckbands), Smart Watches, Bluetooth Speakers, Computer & Car Accessories, Gaming Gear, Storage Devices, and Smart Electronics.',
      'We reserve the right to update these terms periodically to reflect new shopping features, regulatory updates, or payment security enhancements. The latest revision date is always displayed at the top of this page.',
    ],
  },
  {
    id: 'account-auth',
    number: '02',
    title: 'User Account, Eligibility & Multi-Option Login',
    titleHi: 'यूज़र अकाउंट, पात्रता और लॉगिन नियम',
    summary:
      'Zeenkart supports seamless authentication via Mobile Number (+91 OTP), Email ID & Password, and Google Sign-In so you can manage orders, addresses, and GST bills securely.',
    points: [
      'You must be at least 18 years of age (or shopping under the supervision of a parent or legal guardian) to create an account and complete purchases on Zeenkart.',
      'Customers may sign up or log in using any of our three verified methods: (a) 10-digit Indian Mobile Number with 6-digit SMS OTP, (b) Email ID & Password with password reset support, or (c) 1-Tap Google Account Login.',
      'You are responsible for maintaining the confidentiality of your login credentials and OTPs. All orders placed under your authenticated account are deemed authorized by you.',
      'Please ensure your full name, 10-digit mobile number, email address, and 6-digit Indian PIN code are accurate so courier partners and GST tax invoices carry valid customer details.',
    ],
  },
  {
    id: 'catalog-pricing',
    number: '03',
    title: 'Product Catalog, MRP, Selling Price & Stock Availability',
    titleHi: 'प्रोडक्ट कैटलॉग, कीमतें (MRP) और स्टॉक उपलब्धता',
    summary:
      'All products listed on Zeenkart display transparent Indian Rupee (₹ INR) pricing, including regular MRP, discounted Selling Price, percentage savings, and live variant stock.',
    points: [
      'Every product card and product detail page on Zeenkart clearly shows the Selling Price in ₹ (INR), the strikethrough Regular MRP, and the exact percentage discount (% OFF) where applicable.',
      'Selectable variants (such as Size, Color, or Model) and real-time stock status ("In Stock" or "Out of Stock") are validated automatically before checkout and inside an atomic order transaction.',
      'Product images, HTML/Markdown specifications, and sizing charts are provided for accurate discovery. Minor color variations may occur due to studio lighting or device screen calibration.',
      'In the rare event of a typographical pricing error or sudden stock exhaustion after payment, Zeenkart will immediately notify you and process a 100% full refund within 24 hours.',
    ],
  },
  {
    id: 'payments-online',
    number: '04',
    title: 'Payments — 100% Secure Prepaid Online Payment Only',
    titleHi: 'पेमेंट नियम — 100% सुरक्षित ऑनलाइन पेमेंट (UPI, कार्ड और नेटबैंकिंग)',
    summary:
      'Zeenkart operates exclusively on 100% Secure Prepaid Online Payments with 256-bit SSL encryption. Cash on Delivery (COD) is not offered on Zeenkart.',
    points: [
      'Online Prepaid Orders Only: Customers can pay securely online using UPI (Google Pay, PhonePe, Paytm, BHIM), Visa/Mastercard/RuPay Debit & Credit Cards, NetBanking, and supported digital wallets.',
      'No Cash on Delivery: To ensure fastest dispatch, authentic factory-direct pricing, and zero fake-order cancellations, Cash on Delivery (COD) is permanently disabled across the platform.',
      'Payment Verification: All online transactions are verified via cryptographic payment signatures and recorded with a unique Online Payment Reference ID on your order and official GST Tax Invoice.',
      'Zeenkart never asks for your UPI PIN, ATM PIN, CVV, or bank OTP over phone calls or WhatsApp. Please do not share sensitive banking credentials with anyone.',
    ],
  },
  {
    id: 'gst-tax-invoice',
    number: '05',
    title: 'Official GST Tax Invoice & Printable PDF Bill',
    titleHi: 'आधिकारिक GST टैक्स इनवॉइस और PDF बिल डाउनलोड',
    summary:
      'Every order placed on Zeenkart generates an official, standard Indian e-commerce GST Tax Invoice / Bill of Supply that you can view and download as an A4 PDF.',
    points: [
      'Your Zeenkart Tax Invoice follows the industry-standard Indian retail format (similar to Amazon, Flipkart, and Meesho tax bills) and includes the official Zeenkart brand identity, Invoice Number, Order ID, and AWB barcode.',
      'The bill contains complete Seller Details (Zeenkart Commerce India Private Limited, GSTIN, PAN, CIN, State Code) and complete Customer Details (Billed To & Shipped To Name, Mobile Number, Email ID, Street Address, City, State, PIN Code, and Place of Supply).',
      'Each line item on the bill displays the Product Description, Variant/Size, SKU, HSN/SAC Code, Quantity, Unit MRP, Taxable Value, and itemized CGST + SGST breakdown along with the Grand Total in figures and Indian Rupees in Words.',
      'Customers can download their official Bill PDF anytime with one click from the Order Confirmation page, My Orders page, or Order Tracking page.',
    ],
  },
  {
    id: 'shipping-delivery',
    number: '06',
    title: 'Pan-India Shipping, PIN Code Serviceability & Delivery',
    titleHi: 'पैन-इंडिया शिपिंग और डिलीवरी की शर्तें',
    summary:
      'Zeenkart delivers across 26,000+ Indian PIN codes through trusted national courier partners with real-time stage-by-stage tracking.',
    points: [
      'Orders above the store’s Free Shipping Threshold (or orders with an active Free Shipping coupon such as FREESHIP) qualify for ₹0 Free Delivery across India.',
      'Verified orders are packed and dispatched from our fulfillment center within 24 to 48 business hours. Metro cities typically receive delivery in 2–4 business days, while Tier-2/3 towns and rural PIN codes take 4–7 business days.',
      'Once shipped, your live Courier Partner name and AWB Tracking Number appear on the Track Order page and on your downloadable PDF Tax Invoice.',
    ],
  },
  {
    id: 'returns-replacements',
    number: '07',
    title: '7-Day Easy Return, Exchange & Replacement Policy',
    titleHi: '7-दिन की आसान रिटर्न और रिप्लेसमेंट पॉलिसी',
    summary:
      'Shop with complete peace of mind: Zeenkart offers a 7-Day Easy Return & Replacement window from the date of delivery.',
    points: [
      'If you receive a damaged, defective, wrong size, or different item—or if you are not satisfied with the fit or quality—you may raise a return or exchange request within 7 days of delivery from the My Orders page.',
      'Our courier partner will arrange a free doorstep reverse pickup from your delivery address. Please keep the product unused, unwashed, and with all original brand tags, boxes, and invoice intact.',
      'Certain hygiene-sensitive items (such as opened innerwear, cosmetics with broken seals, or customized products) are eligible for return only if delivered in a damaged or defective condition.',
    ],
  },
  {
    id: 'refunds-wallet-upi',
    number: '08',
    title: '24-Hour Refund Settlement, Zeenkart Wallet & UPI Payouts',
    titleHi: '24-घंटे में रिफंड, ज़ीनकार्ट वॉलेट और बैंक/UPI भुगतान',
    summary:
      'Refunds for cancelled or returned orders are initiated within 24 hours of pickup verification.',
    points: [
      'For all Prepaid Online orders, approved refunds are credited directly back to your original payment method (UPI, Bank Account, or Card) or to your Zeenkart Wallet Balance as per your preference.',
      'Customers may also save a verified UPI ID or Bank Account under Account → Bank & UPI Details for instant refund transfers.',
      'You can track the real-time refund amount and settlement status directly on the My Orders and Zeenkart Wallet screens.',
    ],
  },
  {
    id: 'coupons-referrals',
    number: '09',
    title: 'Coupons, Promotional Offers & Refer & Earn Program',
    titleHi: 'कूपन, डिस्काउंट ऑफ़र और रेफर एंड अर्न नियम',
    summary:
      'Zeenkart rewards shoppers with promotional discount codes (such as ZEEN10, WELCOME150, FREESHIP) and referral cashback.',
    points: [
      'Promotional coupons are subject to minimum order value requirements, validity dates, and per-customer usage limits displayed at checkout.',
      'Under the Zeenkart Refer & Earn program (Code: ZEENKART150), inviting friends grants eligible first-time shoppers instant discounts and rewards your Zeenkart Balance once their order is delivered without cancellation.',
      'Zeenkart reserves the right to revoke promotional credits obtained through automated bots, duplicate fake accounts, or coupon abuse.',
    ],
  },
  {
    id: 'creator-supplier',
    number: '10',
    title: 'Share & Earn, Creator Hub & Supplier Standards',
    titleHi: 'शेयर एंड अर्न, क्रिएटर हब और सप्लायर नियम',
    summary:
      'Zeenkart empowers resellers, creators, and Indian manufacturers/suppliers with 0% commission direct-to-consumer tools.',
    points: [
      'Users sharing products via WhatsApp or social links using Zeenkart’s "Share & Earn" feature must share truthful product prices, descriptions, and policies.',
      'Suppliers listing products via the Zeenkart Admin / Supplier Hub must guarantee 100% genuine inventory, accurate GST/HSN classification, and timely dispatch within service-level timelines.',
    ],
  },
  {
    id: 'ip-reviews',
    number: '11',
    title: 'Intellectual Property, Zeenkart Branding & Customer Reviews',
    titleHi: 'बौद्धिक संपदा (Trademark), ब्रांडिंग और ग्राहक रिव्यू',
    summary:
      'All Zeenkart trademarks, logos, UI designs, and catalog compilations are protected under Indian intellectual property laws.',
    points: [
      'The brand name "Zeenkart", the custom Z shopping cart monogram logo, and the tagline "Shop Smart • Live Better" are proprietary trademarks of Zeenkart Commerce India.',
      'When submitting 1-to-5 star ratings, written reviews, or product photos on Zeenkart, you grant Zeenkart a non-exclusive license to display your feedback to help other shoppers make informed buying decisions.',
      'Reviews containing abusive language, spam links, or personal contact numbers may be moderated by our trust & safety team.',
    ],
  },
  {
    id: 'grievance-law',
    number: '12',
    title: 'Grievance Redressal Officer & Governing Law (India)',
    titleHi: 'शिकायत निवारण अधिकारी और भारतीय कानून (Governing Law)',
    summary:
      'Published in accordance with the Consumer Protection (E-Commerce) Rules, 2020 and the Information Technology Act, 2000.',
    points: [
      'Every customer complaint or billing query is assigned a unique ticket and acknowledged within 48 hours, with full resolution targeted within 15 business days.',
      'These Terms & Conditions are governed by and construed in accordance with the laws of India. Any legal disputes shall be subject to the exclusive jurisdiction of the competent courts in Katni / Madhya Pradesh, India.',
    ],
  },
];

export function PolicyPage({ defaultType }: { defaultType?: string } = {}) {
  const { type: routeType } = useParams<{ type: string }>();
  const location = useLocation();
  const { settings } = useStore();
  const [downloadingTermsPdf, setDownloadingTermsPdf] = useState(false);

  const resolvedType =
    defaultType ||
    (location.pathname === '/terms' || location.pathname === '/terms-and-conditions'
      ? 'terms'
      : routeType || 'terms');

  const isTermsView = resolvedType === 'terms' || resolvedType === 'terms-and-conditions';

  const supportEmail = settings.email || 'support@zeenkart.com';
  const supportPhone = settings.phone || '+91 98765 43210';

  const POLICY_MAP: Record<string, { title: string; subtitle: string; body: string[] }> = {
    about: {
      title: `About ${settings.storeName}`,
      subtitle: 'Built for everyday Indian households — honest quality, direct value.',
      body: [
        `${settings.storeName} is a modern Indian shopping platform connecting trusted regional artisans, apparel studios, electronics makers, and home essentials directly with shoppers across the country.`,
        'Every item in our catalog goes through multi-stage quality verification before dispatch, ensuring accurate sizing, durable materials, official GST billing, and reliable packaging.',
        'Whether you are shopping for wireless earbuds, smart watches, fast power banks, Bluetooth speakers, or car and computer accessories, we back every order with transparent pricing, 256-bit SSL encrypted online checkout, and 7-day easy returns.',
      ],
    },
    help: {
      title: 'Help Center & Customer Support',
      subtitle: 'Fast resolution for orders, GST bills, returns, and account queries.',
      body: [
        `Need help with an existing order or want to download your GST Tax Invoice? Head to the My Orders or Track Order page and click "Download Bill PDF" or "View Bill" for an instant A4 Tax Invoice.`,
        `For return requests, replacements, or payment inquiries, reach our customer support team at ${supportEmail} or call ${supportPhone} between 9:00 AM and 8:00 PM IST (Monday to Saturday).`,
        'Refunds for prepaid orders are initiated within 24 hours of return pickup confirmation and reflect in your original payment source or Zeenkart Wallet within 3–5 business days.',
      ],
    },
    returns: {
      title: '7-Day Easy Return & Refund Policy',
      subtitle: 'Simple, transparent returns with doorstep reverse pickup across India.',
      body: [
        'Most items purchased on Zeenkart are eligible for a no-questions-asked return or replacement within 7 days of delivery, provided the product is unused and retains all original boxes, accessories, invoice, and packaging.',
        'Once our courier partner completes the doorstep return pickup and quality check, your refund is processed within 24 hours directly to your original payment source, verified UPI ID, or Zeenkart Balance.',
        'You can monitor live return pickup and refund settlement updates inside the My Orders and Wallet sections of your Zeenkart account.',
      ],
    },
    shipping: {
      title: 'Shipping & Pan-India Delivery Policy',
      subtitle: 'Reliable doorstep delivery across 26,000+ Indian PIN codes.',
      body: [
        `Orders above ₹${settings.freeShippingThreshold.toLocaleString('en-IN')} qualify for Free Standard Delivery across India. Orders below that threshold carry a flat shipping fee of ₹${settings.standardShippingFee}.`,
        'Verified prepaid orders are packed and handed over to our logistics partners within 24–48 hours. Metro deliveries typically arrive in 2–4 business days, and Tier-2/3 towns in 4–7 business days.',
        'Real-time AWB tracking numbers and downloadable GST Tax Invoices are updated in your Order Tracking dashboard as soon as your package leaves our fulfillment center.',
      ],
    },
    privacy: {
      title: 'Privacy & Data Protection Policy',
      subtitle: 'Your personal data and payment security come first.',
      body: [
        'We collect only the information required to fulfill your orders, issue compliant GST tax invoices, synchronize your cart across devices, and provide customer support (such as your name, email address, phone number, and delivery address).',
        'All online payments are processed via 256-bit SSL encrypted PCI-DSS compliant payment gateways. Zeenkart never stores your raw credit/debit card numbers, CVV, or UPI PINs.',
        'We never sell your personal contact details to third-party marketing agencies. Delivery details are shared solely with verified courier partners for shipping your order.',
      ],
    },
    terms: {
      title: 'Terms & Conditions of Use & Sale',
      subtitle:
        'Official User Agreement, Purchase Terms, GST Billing Rules & Buyer Protection Policy for Zeenkart.',
      body: [],
    },
  };

  const content = POLICY_MAP[resolvedType] || POLICY_MAP.terms;

  useDocumentSeo({
    title: `${content.title} — ${settings.storeName}`,
    description: content.subtitle,
  });

  const handleDownloadTermsPdf = () => {
    setDownloadingTermsPdf(true);
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 14;
      const maxLineWidth = pageWidth - margin * 2;
      let y = 18;

      pdf.setFillColor(15, 118, 110);
      pdf.rect(0, 0, pageWidth, 26, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(15);
      pdf.text('ZEENKART — OFFICIAL TERMS & CONDITIONS', margin, 12);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.text(
        'Zeenkart Commerce India Private Limited | Effective Date: November 2026 | www.zeenkart.com/terms',
        margin,
        19
      );

      y = 35;

      for (const sec of ZEENKART_TERMS_SECTIONS) {
        if (y > pageHeight - 40) {
          pdf.addPage();
          y = 18;
        }
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10.5);
        pdf.setTextColor(15, 118, 110);
        pdf.text(`${sec.number}. ${sec.title}`, margin, y);
        y += 5;

        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(8.2);
        pdf.setTextColor(71, 85, 105);
        const sumLines = pdf.splitTextToSize(sec.summary, maxLineWidth);
        pdf.text(sumLines, margin, y);
        y += sumLines.length * 4 + 2;

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(15, 23, 42);
        for (const pt of sec.points) {
          const ptLines = pdf.splitTextToSize(`• ${pt}`, maxLineWidth - 2);
          if (y + ptLines.length * 4 > pageHeight - 18) {
            pdf.addPage();
            y = 18;
          }
          pdf.text(ptLines, margin + 2, y);
          y += ptLines.length * 3.9 + 1.5;
        }
        y += 4;
      }

      pdf.save('Zeenkart-Terms-And-Conditions.pdf');
    } finally {
      setDownloadingTermsPdf(false);
    }
  };

  const policyTabs = [
    { id: 'terms', label: 'Terms & Conditions', to: '/terms' },
    { id: 'returns', label: '7-Day Return Policy', to: '/policy/returns' },
    { id: 'shipping', label: 'Shipping & Delivery', to: '/policy/shipping' },
    { id: 'privacy', label: 'Privacy Policy', to: '/policy/privacy' },
    { id: 'help', label: 'Help Centre', to: '/policy/help' },
    { id: 'about', label: 'About Zeenkart', to: '/policy/about' },
  ];

  return (
    <div className="bg-[#F8FAFC] min-h-screen py-6 sm:py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Policy Navigation Tabs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-2xs">
          {policyTabs.map((tab) => {
            const active =
              (tab.id === 'terms' && isTermsView) ||
              (!isTermsView && resolvedType === tab.id);
            return (
              <Link
                key={tab.id}
                to={tab.to}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0F766E] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {isTermsView ? (
          /* ---------------- COMPREHENSIVE ZEENKART TERMS & CONDITIONS PAGE ---------------- */
          <div className="space-y-6">
            {/* Hero Banner */}
            <div className="rounded-2xl bg-gradient-to-br from-[#0F766E] via-[#115E59] to-slate-900 text-white p-6 sm:p-8 shadow-md">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
                    <Scale className="w-3.5 h-3.5" />
                    Zeenkart Legal &amp; Buyer Protection
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                    Terms &amp; Conditions (नियम एवं शर्तें)
                  </h1>
                  <p className="text-xs sm:text-sm text-teal-100 leading-relaxed">
                    Welcome to <strong>Zeenkart</strong>. These Terms &amp; Conditions govern your
                    use of the Zeenkart website and mobile shopping platform, including product
                    orders, 100% secure prepaid online payments, official GST Tax Invoices, and our
                    7-Day Easy Return guarantee.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-4 text-[11px] text-teal-200 font-mono">
                    <span>Effective Date: 28 November 2026</span>
                    <span>•</span>
                    <span>Entity: Zeenkart Commerce India Pvt. Ltd.</span>
                    <span>•</span>
                    <span>GSTIN: 23AABCZ9481K1Z5</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadTermsPdf}
                    disabled={downloadingTermsPdf}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#0F766E] hover:bg-teal-50 px-4 py-2.5 text-xs font-extrabold shadow-sm transition-colors disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    {downloadingTermsPdf ? 'Generating PDF...' : 'Download Terms PDF'}
                  </button>
                  <Link
                    to="/orders"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white px-4 py-2.5 text-xs font-bold transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    My Orders &amp; GST Bills
                  </Link>
                </div>
              </div>
            </div>

            {/* Key Highlights Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  icon: <ShieldCheck className="w-5 h-5 text-[#0F766E]" />,
                  title: '100% Buyer Protection',
                  desc: 'Verified products & atomic stock guarantee',
                },
                {
                  icon: <FileText className="w-5 h-5 text-[#9F2089]" />,
                  title: 'Official GST Bill PDF',
                  desc: 'Standard retail tax invoice on every order',
                },
                {
                  icon: <RotateCcw className="w-5 h-5 text-[#0F766E]" />,
                  title: '7-Day Easy Returns',
                  desc: 'Free doorstep pickup & 24-hour refund initiation',
                },
                {
                  icon: <CreditCard className="w-5 h-5 text-[#9F2089]" />,
                  title: '100% Online Prepaid',
                  desc: '256-bit SSL UPI, Google Pay, PhonePe, Cards & NetBanking',
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start gap-3 shadow-2xs"
                >
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Section Index */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                Quick Jump — 12 Official Clauses
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {ZEENKART_TERMS_SECTIONS.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#0F766E] hover:bg-[#F0FDF9] hover:text-[#0F766E] transition-colors"
                  >
                    <span className="font-mono font-extrabold text-[#0F766E]">{sec.number}.</span>
                    <span className="truncate">{sec.title}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Detailed 12 Sections */}
            <div className="space-y-4">
              {ZEENKART_TERMS_SECTIONS.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-2xs scroll-mt-24"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F0FDF9] border border-[#D1FAE5] font-mono text-xs font-black text-[#0F766E]">
                        {sec.number}
                      </span>
                      <div>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                          {sec.title}
                        </h2>
                        <p className="text-xs font-semibold text-[#9F2089]">{sec.titleHi}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      <BadgeCheck className="w-3.5 h-3.5 text-[#0F766E]" />
                      Zeenkart Verified Clause
                    </span>
                  </div>

                  <p className="mt-3 text-xs sm:text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200/70 rounded-xl p-3.5 leading-relaxed">
                    {sec.summary}
                  </p>

                  <ul className="mt-4 space-y-2.5">
                    {sec.points.map((point, pIdx) => (
                      <li
                        key={pIdx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            {/* Grievance Redressal Officer & Contact Box */}
            <div className="bg-white border-2 border-[#0F766E]/30 rounded-2xl p-6 sm:p-7 shadow-2xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-[#F0FDF9] px-2.5 py-1 text-[11px] font-extrabold text-[#0F766E]">
                    <Building2 className="w-3.5 h-3.5" />
                    STATUTORY COMPLIANCE &amp; GRIEVANCE OFFICER
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Zeenkart Commerce India — Customer Grievance Cell
                  </h3>
                  <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                    In accordance with the Indian Consumer Protection (E-Commerce) Rules, 2020 and
                    Information Technology Act, 2000, the name and contact details of our Grievance
                    Officer are provided below:
                  </p>
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                    <p className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>
                        <strong>Grievance Officer:</strong> Compliance Desk, Zeenkart India
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>
                        <strong>Email:</strong> {supportEmail}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>
                        <strong>Helpline:</strong> {supportPhone} (Mon–Sat, 9 AM – 8 PM)
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span>
                        <strong>HQ:</strong> Katni / Madhya Pradesh – 483501, India
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 shrink-0">
                  <Link
                    to="/shop"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white px-5 py-3 text-xs font-extrabold shadow-xs transition-colors"
                  >
                    <span>Continue Shopping on Zeenkart</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/orders"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-5 py-2.5 text-xs font-bold transition-colors"
                  >
                    <FileText className="w-4 h-4 text-[#9F2089]" />
                    <span>Go to My Orders &amp; Download Bill</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ---------------- OTHER STORE POLICIES (RETURNS, SHIPPING, PRIVACY, HELP, ABOUT) ---------------- */
          <div className="border border-[#E5E7EB] rounded-2xl bg-white p-6 sm:p-10 space-y-6 shadow-2xs">
            <div className="pb-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  {settings.storeName} Official Policy
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2937] mt-1">
                  {content.title}
                </h1>
                <p className="text-sm text-[#64748B] mt-2">{content.subtitle}</p>
              </div>
              <Link
                to="/terms"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F0FDF9] border border-[#D1FAE5] px-4 py-2.5 text-xs font-bold text-[#0F766E] hover:bg-[#D1FAE5]/60 shrink-0"
              >
                <Scale className="w-4 h-4" />
                Read Full Terms &amp; Conditions
              </Link>
            </div>

            <div className="space-y-4 text-sm text-[#1F2937] leading-relaxed">
              {content.body.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="pt-6 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
              <span>
                Questions? Contact <strong>{supportEmail}</strong> or{' '}
                <strong>{supportPhone}</strong>
              </span>
              <div className="flex items-center gap-4">
                <Link to="/terms" className="font-bold text-[#9F2089] hover:underline">
                  Terms &amp; Conditions
                </Link>
                <Link to="/shop" className="font-semibold text-[#0F766E] hover:text-[#115E59]">
                  Continue Shopping →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
