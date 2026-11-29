import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { CheckCircle2, Download, FileText, Printer, ShieldCheck, X } from 'lucide-react';
import type { Order, StoreSettings } from '../../types';
import { formatDateTime, toJsDate } from '../../utils/format';
import { ZEENKART_LOGO_URL } from '../../utils/seedData';

const SELLER_DETAILS = {
  legalName: 'ZEENKART COMMERCE INDIA PRIVATE LIMITED',
  tradeName: 'Zeenkart Official Fulfillment Center',
  addressLine1: 'Plot No. 14, Zeenkart Logistics Park, Commercial Hub',
  addressLine2: 'Katni / Indore Highway, Madhya Pradesh - 483501, India',
  gstin: '23AABCZ9481K1Z5',
  pan: 'AABCZ9481K',
  cin: 'U52100MP2025PTC094812',
  stateName: 'Madhya Pradesh',
  stateCode: '23',
  supportEmail: 'support@zeenkart.com',
  supportPhone: '+91 98765 43210',
  website: 'www.zeenkart.com',
};

const STATE_CODE_MAP: Record<string, string> = {
  'andhra pradesh': '37',
  'assam': '18',
  'bihar': '10',
  'chhattisgarh': '22',
  'delhi': '07',
  'new delhi': '07',
  'goa': '30',
  'gujarat': '24',
  'haryana': '06',
  'himachal pradesh': '02',
  'jharkhand': '20',
  'karnataka': '29',
  'kerala': '32',
  'madhya pradesh': '23',
  'maharashtra': '27',
  'odisha': '21',
  'punjab': '03',
  'rajasthan': '08',
  'tamil nadu': '33',
  'telangana': '36',
  'uttar pradesh': '09',
  'uttarakhand': '05',
  'west bengal': '19',
};

function getStateCode(stateName: string): string {
  const key = (stateName || '').trim().toLowerCase();
  return STATE_CODE_MAP[key] || '23';
}

function getHsnAndGstRate(itemName: string, unitPrice: number): { hsn: string; gstPercent: number } {
  const lower = (itemName || '').toLowerCase();
  if (
    lower.includes('saree') ||
    lower.includes('kurti') ||
    lower.includes('kurta') ||
    lower.includes('dress') ||
    lower.includes('gown') ||
    lower.includes('lehenga') ||
    lower.includes('shirt') ||
    lower.includes('t-shirt') ||
    lower.includes('jeans') ||
    lower.includes('top') ||
    lower.includes('suit') ||
    lower.includes('dupatta') ||
    lower.includes('cotton')
  ) {
    return {
      hsn: '6204',
      gstPercent: unitPrice <= 1000 ? 5 : 12,
    };
  }
  if (
    lower.includes('shoe') ||
    lower.includes('sandal') ||
    lower.includes('slipper') ||
    lower.includes('heel') ||
    lower.includes('sneaker') ||
    lower.includes('footwear')
  ) {
    return {
      hsn: '6403',
      gstPercent: unitPrice <= 1000 ? 12 : 18,
    };
  }
  if (
    lower.includes('watch') ||
    lower.includes('mic') ||
    lower.includes('earbud') ||
    lower.includes('headphone') ||
    lower.includes('speaker') ||
    lower.includes('cable') ||
    lower.includes('charger') ||
    lower.includes('electronic')
  ) {
    return {
      hsn: '8518',
      gstPercent: 18,
    };
  }
  if (
    lower.includes('jewel') ||
    lower.includes('necklace') ||
    lower.includes('earring') ||
    lower.includes('bangle') ||
    lower.includes('ring')
  ) {
    return {
      hsn: '7117',
      gstPercent: 3,
    };
  }
  return {
    hsn: '3924',
    gstPercent: 12,
  };
}

/**
 * Converts an Indian Rupee integer amount into standard Indian English words
 * e.g. 1699 -> "Indian Rupees One Thousand Six Hundred Ninety-Nine Only"
 */
export function numberToIndianRupeesWords(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  if (rounded === 0) return 'Indian Rupees Zero Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  const twoDigits = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const o = n % 10;
    return `${tens[t]}${o > 0 ? '-' + ones[o] : ''}`;
  };

  const threeDigits = (n: number): string => {
    if (n === 0) return '';
    const h = Math.floor(n / 100);
    const rem = n % 100;
    if (h > 0 && rem > 0) return `${ones[h]} Hundred ${twoDigits(rem)}`;
    if (h > 0) return `${ones[h]} Hundred`;
    return twoDigits(rem);
  };

  let n = rounded;
  const parts: string[] = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  const rest = n;

  if (crore > 0) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigits(rest));

  return `Indian Rupees ${parts.join(' ')} Only`;
}

export interface ComputedInvoiceItem {
  sNo: number;
  name: string;
  variant: string;
  sku: string;
  hsn: string;
  qty: number;
  mrpUnit: number;
  sellingUnit: number;
  grossMrpTotal: number;
  unitDiscount: number;
  lineTotal: number;
  gstPercent: number;
  taxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  totalTaxAmount: number;
}

export function computeOrderInvoiceBreakdown(order: Order) {
  const invoiceNumber = `INV-${order.orderNumber.replace(/^ZK-/i, 'ZK')}`;
  const orderDateObj = toJsDate(order.createdAt);
  const invoiceDateStr = orderDateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const orderDateTimeStr = formatDateTime(order.createdAt);

  const isPrepaid =
    order.paymentMethod !== 'cod' ||
    order.paymentStatus === 'paid' ||
    (order.customerNotes || '').includes('Razorpay Payment ID');

  const paymentModeLabel =
    order.paymentMethod === 'cod'
      ? 'CASH ON DELIVERY (COD)'
      : 'PREPAID (RAZORPAY ONLINE / UPI / CARD)';

  const paymentStatusBadge = isPrepaid
    ? 'PAID ONLINE'
    : order.status === 'delivered'
      ? 'PAID ON DELIVERY'
      : 'COLLECT ON DELIVERY';

  const razorpayMatch = (order.customerNotes || '').match(/Razorpay Payment ID:\s*([A-Za-z0-9_]+)/i);
  const transactionRef = razorpayMatch
    ? razorpayMatch[1]
    : isPrepaid
      ? `RZP_${order.id.slice(-8).toUpperCase()}`
      : `COD_${order.orderNumber}`;

  const awbNumber =
    order.trackingNumber || `ZEX${order.orderNumber.replace(/[^0-9]/g, '')}94IN`;
  const courierPartner = order.shippingProvider || 'Zeenkart Express Surface';
  const customerStateCode = getStateCode(order.shippingAddress.state);

  const items: ComputedInvoiceItem[] = order.items.map((item, idx) => {
    const { hsn, gstPercent } = getHsnAndGstRate(item.name, item.unitPrice);
    const mrpUnit = Math.max(item.originalPrice || item.unitPrice, item.unitPrice);
    const sellingUnit = item.unitPrice;
    const grossMrpTotal = mrpUnit * item.quantity;
    const lineTotal = item.lineTotal || sellingUnit * item.quantity;
    const unitDiscount = Math.max(0, mrpUnit - sellingUnit);

    // Inclusive GST calculation (Standard Indian E-commerce Retail Invoice formula)
    const taxableValue = Number(((lineTotal * 100) / (100 + gstPercent)).toFixed(2));
    const totalTaxAmount = Number((lineTotal - taxableValue).toFixed(2));
    const cgstAmount = Number((totalTaxAmount / 2).toFixed(2));
    const sgstAmount = Number((totalTaxAmount - cgstAmount).toFixed(2));

    return {
      sNo: idx + 1,
      name: item.name,
      variant: item.variantName || 'Free Size / Standard',
      sku: item.sku || `ZK-SKU-${idx + 1}`,
      hsn,
      qty: item.quantity,
      mrpUnit,
      sellingUnit,
      grossMrpTotal,
      unitDiscount,
      lineTotal,
      gstPercent,
      taxableValue,
      cgstAmount,
      sgstAmount,
      totalTaxAmount,
    };
  });

  const totalGrossMrp = items.reduce((s, i) => s + i.grossMrpTotal, 0);
  const totalTaxableValue = Number(items.reduce((s, i) => s + i.taxableValue, 0).toFixed(2));
  const totalCgst = Number(items.reduce((s, i) => s + i.cgstAmount, 0).toFixed(2));
  const totalSgst = Number(items.reduce((s, i) => s + i.sgstAmount, 0).toFixed(2));
  const totalGst = Number((totalCgst + totalSgst).toFixed(2));
  const totalMrpSavings = Math.max(0, totalGrossMrp - order.subtotal) + (order.discount || 0);
  const amountInWords = numberToIndianRupeesWords(order.total);

  return {
    invoiceNumber,
    invoiceDateStr,
    orderDateTimeStr,
    isPrepaid,
    paymentModeLabel,
    paymentStatusBadge,
    transactionRef,
    awbNumber,
    courierPartner,
    customerStateCode,
    items,
    totalGrossMrp,
    totalTaxableValue,
    totalCgst,
    totalSgst,
    totalGst,
    totalMrpSavings,
    amountInWords,
  };
}

function formatInrPdf(val: number): string {
  return `Rs. ${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

async function loadLogoBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Generates and downloads an authentic Amazon / Flipkart / Meesho-style A4 GST Tax Invoice PDF
 */
export async function downloadOrderInvoicePdf(
  order: Order,
  _settings?: StoreSettings
): Promise<void> {
  const info = computeOrderInvoiceBreakdown(order);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 186mm
  let y = 12;

  // Try embedding official Zeenkart logo
  const logoDataUrl = await loadLogoBase64(ZEENKART_LOGO_URL);

  // Outer Document Border
  pdf.setDrawColor(180, 188, 198);
  pdf.setLineWidth(0.35);
  pdf.rect(margin, y, contentWidth, pageHeight - 24);

  // ---------------- 1. TOP BRAND & TAX INVOICE HEADER BAND ----------------
  pdf.setFillColor(15, 23, 42); // Slate-900 dark header strip
  pdf.rect(margin, y, contentWidth, 24, 'F');

  if (logoDataUrl) {
    try {
      pdf.addImage(logoDataUrl, 'JPEG', margin + 4, y + 3, 18, 18);
    } catch {
      // Fallback monogram box
    }
  }

  const brandOffsetX = logoDataUrl ? margin + 25 : margin + 5;
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  pdf.text('ZEENKART', brandOffsetX, y + 10);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(203, 213, 225);
  pdf.text('Shop Smart • Live Better | Official Retail Tax Invoice', brandOffsetX, y + 15.5);
  pdf.text(`Website: ${SELLER_DETAILS.website} | Support: ${SELLER_DETAILS.supportEmail}`, brandOffsetX, y + 20);

  // Right side of header banner
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.text('TAX INVOICE / BILL OF SUPPLY', pageWidth - margin - 4, y + 9, { align: 'right' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(167, 243, 208);
  pdf.text('(Original for Recipient - Customer Copy)', pageWidth - margin - 4, y + 14.5, {
    align: 'right',
  });
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Invoice No: ${info.invoiceNumber}`, pageWidth - margin - 4, y + 20, { align: 'right' });

  y += 24;

  // ---------------- 2. ORDER META & BARCODE STRIP ----------------
  pdf.setFillColor(248, 250, 252);
  pdf.rect(margin, y, contentWidth, 21, 'F');
  pdf.setDrawColor(203, 213, 225);
  pdf.line(margin, y + 21, pageWidth - margin, y + 21);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(8);

  // Left meta column
  pdf.setFont('helvetica', 'bold');
  pdf.text('Order Number:', margin + 4, y + 6);
  pdf.setFont('helvetica', 'normal');
  pdf.text(order.orderNumber, margin + 28, y + 6);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Order Date:', margin + 4, y + 11.5);
  pdf.setFont('helvetica', 'normal');
  pdf.text(info.orderDateTimeStr, margin + 28, y + 11.5);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Invoice Date:', margin + 4, y + 17);
  pdf.setFont('helvetica', 'normal');
  pdf.text(info.invoiceDateStr, margin + 28, y + 17);

  // Center meta column
  const midX = margin + 74;
  pdf.setFont('helvetica', 'bold');
  pdf.text('Payment Mode:', midX, y + 6);
  pdf.setFont('helvetica', 'normal');
  pdf.text(info.paymentModeLabel, midX + 24, y + 6);

  pdf.setFont('helvetica', 'bold');
  pdf.text('Payment Status:', midX, y + 11.5);
  pdf.setTextColor(info.isPrepaid ? 4 : 180, info.isPrepaid ? 120 : 83, info.isPrepaid ? 87 : 9);
  pdf.text(info.paymentStatusBadge, midX + 24, y + 11.5);

  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Txn / Ref ID:', midX, y + 17);
  pdf.setFont('helvetica', 'normal');
  pdf.text(info.transactionRef, midX + 24, y + 17);

  // Right visual Barcode block (Amazon/Flipkart/Meesho AWB style)
  const barcodeStartX = pageWidth - margin - 46;
  pdf.setFillColor(15, 23, 42);
  let bx = barcodeStartX;
  const pattern = [1.1, 0.5, 0.4, 0.8, 1.3, 0.5, 0.4, 1.0, 0.5, 0.7, 1.2, 0.4, 0.8, 0.5, 1.1, 0.4, 0.7, 1.0, 0.5, 0.9, 0.4, 1.2];
  for (let i = 0; i < pattern.length; i++) {
    const w = pattern[i];
    if (i % 2 === 0) {
      pdf.rect(bx, y + 3.5, w, 10, 'F');
    }
    bx += w + 0.55;
  }
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(7);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`AWB: ${info.awbNumber}`, barcodeStartX + 21, y + 17.5, { align: 'center' });

  y += 21;

  // ---------------- 3. SOLD BY vs CUSTOMER BILLING & SHIPPING ADDRESS ----------------
  const addrBoxHeight = 40;
  const colSplitX = margin + contentWidth / 2;

  pdf.setDrawColor(203, 213, 225);
  pdf.line(colSplitX, y, colSplitX, y + addrBoxHeight);
  pdf.line(margin, y + addrBoxHeight, pageWidth - margin, y + addrBoxHeight);

  // Left: Sold By / Seller Details
  pdf.setFillColor(241, 245, 249);
  pdf.rect(margin + 0.2, y + 0.2, contentWidth / 2 - 0.4, 6.5, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(15, 118, 110);
  pdf.text('SOLD BY / SHIPPED FROM (AUTHORIZED SELLER)', margin + 4, y + 4.6);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(8.5);
  pdf.text(SELLER_DETAILS.legalName, margin + 4, y + 11.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(51, 65, 85);
  pdf.text(SELLER_DETAILS.tradeName, margin + 4, y + 16);
  pdf.text(SELLER_DETAILS.addressLine1, margin + 4, y + 20.2);
  pdf.text(SELLER_DETAILS.addressLine2, margin + 4, y + 24.4);

  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(15, 23, 42);
  pdf.text(`GSTIN: ${SELLER_DETAILS.gstin}   |   PAN: ${SELLER_DETAILS.pan}`, margin + 4, y + 30);
  pdf.setFont('helvetica', 'normal');
  pdf.text(
    `State: ${SELLER_DETAILS.stateName} (Code: ${SELLER_DETAILS.stateCode}) | Helpline: ${SELLER_DETAILS.supportPhone}`,
    margin + 4,
    y + 34.8
  );

  // Right: Customer Billing & Delivery Details
  pdf.setFillColor(241, 245, 249);
  pdf.rect(colSplitX + 0.2, y + 0.2, contentWidth / 2 - 0.4, 6.5, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(159, 32, 137);
  pdf.text('BILLED TO & SHIPPED TO (CUSTOMER DETAILS)', colSplitX + 4, y + 4.6);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(9);
  pdf.text(order.customerName || 'Valued Zeenkart Customer', colSplitX + 4, y + 11.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(51, 65, 85);

  const addrLine1 = [order.shippingAddress.line1, order.shippingAddress.landmark]
    .filter(Boolean)
    .join(', ');
  const wrappedAddr = pdf.splitTextToSize(addrLine1, contentWidth / 2 - 8);
  const line1Text = wrappedAddr[0] || '';
  const line2Text =
    wrappedAddr.length > 1
      ? wrappedAddr.slice(1).join(' ')
      : `${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pinCode}`;

  pdf.text(line1Text, colSplitX + 4, y + 16.2);
  pdf.text(line2Text.slice(0, 62), colSplitX + 4, y + 20.4);
  if (wrappedAddr.length > 1) {
    pdf.text(
      `${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pinCode} (${order.shippingAddress.country || 'India'})`,
      colSplitX + 4,
      y + 24.6
    );
  } else {
    pdf.text(`Country: ${order.shippingAddress.country || 'India'}`, colSplitX + 4, y + 24.6);
  }

  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(15, 23, 42);
  pdf.text(
    `Phone: ${order.customerPhone || 'N/A'}  |  Email: ${(order.customerEmail || 'N/A').slice(0, 28)}`,
    colSplitX + 4,
    y + 30
  );
  pdf.setFont('helvetica', 'normal');
  pdf.text(
    `Place of Supply: ${order.shippingAddress.state} (State Code: ${info.customerStateCode})`,
    colSplitX + 4,
    y + 34.8
  );

  y += addrBoxHeight;

  // ---------------- 4. ITEMIZED GST TAX TABLE HEADER ----------------
  const cols = {
    sno: margin + 2,
    desc: margin + 10,
    hsn: margin + 78,
    qty: margin + 92,
    mrp: margin + 102,
    taxable: margin + 122,
    cgst: margin + 143,
    sgst: margin + 160,
    total: pageWidth - margin - 3,
  };

  pdf.setFillColor(15, 118, 110); // Zeenkart Deep Teal table header
  pdf.rect(margin, y, contentWidth, 8, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.2);

  pdf.text('#', cols.sno, y + 5.2);
  pdf.text('Item Description & Variant / SKU', cols.desc, y + 5.2);
  pdf.text('HSN', cols.hsn, y + 5.2);
  pdf.text('Qty', cols.qty, y + 5.2);
  pdf.text('Unit MRP', cols.mrp, y + 5.2);
  pdf.text('Taxable Val', cols.taxable, y + 5.2);
  pdf.text('CGST', cols.cgst, y + 5.2);
  pdf.text('SGST', cols.sgst, y + 5.2);
  pdf.text('Total (Rs.)', cols.total, y + 5.2, { align: 'right' });

  y += 8;

  // ---------------- 5. ITEM ROWS ----------------
  pdf.setTextColor(15, 23, 42);
  for (const item of info.items) {
    const titleLines = pdf.splitTextToSize(item.name, 65).slice(0, 2);
    const rowHeight = Math.max(13, titleLines.length * 4 + 6.5);

    // Check page break if very large order
    if (y + rowHeight > pageHeight - 75) {
      pdf.addPage();
      y = 16;
      pdf.setDrawColor(180, 188, 198);
      pdf.rect(margin, 12, contentWidth, pageHeight - 24);
    }

    if (item.sNo % 2 === 0) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(margin + 0.2, y, contentWidth - 0.4, rowHeight, 'F');
    }

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    pdf.text(String(item.sNo), cols.sno, y + 5);

    pdf.text(titleLines, cols.desc, y + 4.8);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(6.8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      `Variant: ${item.variant} | SKU: ${item.sku.slice(0, 18)}`,
      cols.desc,
      y + 4.8 + titleLines.length * 3.8
    );

    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(7.4);
    pdf.text(item.hsn, cols.hsn, y + 5.2);
    pdf.text(String(item.qty), cols.qty + 2, y + 5.2);
    pdf.text(item.mrpUnit.toFixed(2), cols.mrp, y + 5.2);
    pdf.text(item.taxableValue.toFixed(2), cols.taxable, y + 5.2);

    const halfRate = (item.gstPercent / 2).toFixed(1).replace(/\.0$/, '');
    pdf.text(`${item.cgstAmount.toFixed(2)}`, cols.cgst, y + 4.8);
    pdf.setFontSize(6.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`(@${halfRate}%)`, cols.cgst, y + 8.5);

    pdf.setFontSize(7.4);
    pdf.setTextColor(15, 23, 42);
    pdf.text(`${item.sgstAmount.toFixed(2)}`, cols.sgst, y + 4.8);
    pdf.setFontSize(6.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`(@${halfRate}%)`, cols.sgst, y + 8.5);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(15, 23, 42);
    pdf.text(item.lineTotal.toFixed(2), cols.total, y + 5.5, { align: 'right' });

    y += rowHeight;
    pdf.setDrawColor(226, 232, 240);
    pdf.line(margin, y, pageWidth - margin, y);
  }

  // ---------------- 6. TAX TOTALS & GRAND TOTAL SUMMARY BLOCK ----------------
  const summaryStartY = y;
  const leftSummaryWidth = 110;
  const rightSummaryX = margin + leftSummaryWidth;

  // Left side: Amount in words & Customer savings box
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(100, 116, 139);
  pdf.text('TOTAL INVOICE AMOUNT IN WORDS:', margin + 4, y + 6);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(15, 23, 42);
  const wordsLines = pdf.splitTextToSize(info.amountInWords, leftSummaryWidth - 8);
  pdf.text(wordsLines, margin + 4, y + 11);

  if (info.totalMrpSavings > 0) {
    pdf.setFillColor(240, 253, 244);
    pdf.setDrawColor(187, 247, 208);
    pdf.roundedRect(margin + 4, y + 18, leftSummaryWidth - 10, 10, 1.5, 1.5, 'FD');
    pdf.setTextColor(4, 120, 87);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.8);
    pdf.text(
      `Total Customer Savings on this Bill: ${formatInrPdf(info.totalMrpSavings)}`,
      margin + 7,
      y + 24.2
    );
  }

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(71, 85, 105);
  pdf.text(
    `Courier Partner: ${info.courierPartner}  |  AWB: ${info.awbNumber}`,
    margin + 4,
    y + 34
  );

  // Right side: Financial Breakdown Rows
  pdf.setDrawColor(203, 213, 225);
  pdf.line(rightSummaryX, summaryStartY, rightSummaryX, summaryStartY + 38);

  let ry = summaryStartY + 5.5;
  const drawRightRow = (label: string, val: string, bold = false, highlight = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(bold ? 8.5 : 7.5);
    if (highlight) {
      pdf.setTextColor(15, 118, 110);
    } else {
      pdf.setTextColor(15, 23, 42);
    }
    pdf.text(label, rightSummaryX + 4, ry);
    pdf.text(val, pageWidth - margin - 4, ry, { align: 'right' });
    ry += 5.2;
  };

  drawRightRow('Taxable Value (Excl. GST):', formatInrPdf(info.totalTaxableValue));
  drawRightRow('Total CGST + SGST (Incl.):', formatInrPdf(info.totalGst));
  drawRightRow('Items Subtotal (Incl. Tax):', formatInrPdf(order.subtotal));
  if (order.discount > 0) {
    drawRightRow(
      `Coupon Discount${order.couponCode ? ` (${order.couponCode})` : ''}:`,
      `- ${formatInrPdf(order.discount)}`,
      false,
      true
    );
  }
  drawRightRow(
    'Shipping & Handling Charges:',
    order.shippingCharge === 0 ? 'FREE (Rs. 0.00)' : formatInrPdf(order.shippingCharge),
    false,
    order.shippingCharge === 0
  );

  // Grand Total Highlight Band
  pdf.setFillColor(253, 242, 248);
  pdf.rect(rightSummaryX + 0.2, summaryStartY + 30.5, contentWidth - leftSummaryWidth - 0.4, 7.5, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(159, 32, 137);
  pdf.text('GRAND TOTAL:', rightSummaryX + 4, summaryStartY + 35.6);
  pdf.text(formatInrPdf(order.total), pageWidth - margin - 4, summaryStartY + 35.6, {
    align: 'right',
  });

  y = summaryStartY + 38;
  pdf.setDrawColor(203, 213, 225);
  pdf.line(margin, y, pageWidth - margin, y);

  // ---------------- 7. DECLARATION & AUTHORIZED SIGNATORY BLOCK ----------------
  y += 5;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.2);
  pdf.setTextColor(15, 23, 42);
  pdf.text('DECLARATION & TERMS OF SALE:', margin + 4, y);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.8);
  pdf.setTextColor(71, 85, 105);
  const declLines = [
    '1. We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
    '2. Whether tax is payable on reverse charge basis: NO. All prices are inclusive of applicable GST as per Indian GST Rules.',
    '3. Goods sold are intended for end-user retail consumption. Covered under Zeenkart 7-Day Easy Return & Replacement Policy.',
    '4. All disputes are subject to jurisdiction of courts in Madhya Pradesh. Visit www.zeenkart.com/terms for full Terms & Conditions.',
  ];
  pdf.text(declLines, margin + 4, y + 4.5);

  // Authorized Signatory Box on Right
  const sigBoxX = pageWidth - margin - 56;
  pdf.setDrawColor(15, 118, 110);
  pdf.setFillColor(240, 253, 250);
  pdf.roundedRect(sigBoxX, y - 2, 52, 22, 1.5, 1.5, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.8);
  pdf.setTextColor(15, 23, 42);
  pdf.text('For ZEENKART COMMERCE INDIA', sigBoxX + 26, y + 2.5, { align: 'center' });

  pdf.setFont('times', 'bolditalic');
  pdf.setFontSize(10);
  pdf.setTextColor(15, 118, 110);
  pdf.text('Zeenkart Verified', sigBoxX + 26, y + 10.5, { align: 'center' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text('Authorized Signatory (Digitally Signed)', sigBoxX + 26, y + 17.5, { align: 'center' });

  // Bottom Computer Generated Footer
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(6.8);
  pdf.setTextColor(100, 116, 139);
  pdf.text(
    'This is a computer-generated official Zeenkart Tax Invoice and does not require a physical wet signature.',
    pageWidth / 2,
    pageHeight - 14.5,
    { align: 'center' }
  );

  pdf.save(`Zeenkart-Tax-Invoice-${order.orderNumber}.pdf`);
}

interface TaxInvoiceModalProps {
  order: Order | null;
  settings?: StoreSettings;
  onClose: () => void;
}

export function TaxInvoiceModal({ order, settings, onClose }: TaxInvoiceModalProps) {
  const [downloading, setDownloading] = useState(false);

  if (!order) return null;

  const info = computeOrderInvoiceBreakdown(order);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadOrderInvoicePdf(order, settings);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Action Toolbar */}
        <div className="bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
                Official GST Tax Invoice &amp; Bill ({info.invoiceNumber})
              </h2>
              <p className="text-[11px] text-slate-300">
                Amazon / Flipkart / Meesho Standard Retail Tax Invoice • Ready for PDF Download
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-colors disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Generating PDF...' : 'Download Bill PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-2 text-xs font-bold text-white transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print Bill</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Invoice Canvas */}
        <div className="overflow-y-auto p-3 sm:p-6 bg-slate-100 flex-1">
          <div className="mx-auto max-w-3xl bg-white border-2 border-slate-300 shadow-md rounded-lg overflow-hidden text-slate-900">
            {/* 1. Top Brand & Document Title Banner */}
            <div className="bg-slate-900 text-white p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-300">
              <div className="flex items-center gap-3.5">
                <img
                  src={ZEENKART_LOGO_URL}
                  alt="Zeenkart Logo"
                  className="w-14 h-14 rounded-xl object-cover border-2 border-teal-400/50 bg-slate-950 shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl sm:text-2xl font-black tracking-tight text-white">
                      ZEENKART
                    </span>
                    <span className="rounded bg-teal-500/20 border border-teal-400/40 px-2 py-0.5 text-[10px] font-extrabold text-teal-300 uppercase">
                      GST Verified
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Shop Smart • Live Better | Official Indian Retail Marketplace
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {SELLER_DETAILS.website} • {SELLER_DETAILS.supportEmail}
                  </p>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xs sm:text-sm font-black tracking-wider uppercase text-white">
                  TAX INVOICE / BILL OF SUPPLY / CASH MEMO
                </p>
                <p className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                  (Original for Recipient — Customer Copy)
                </p>
                <p className="text-xs font-mono font-bold text-white mt-1.5 bg-white/10 inline-block px-2.5 py-1 rounded">
                  Invoice No: {info.invoiceNumber}
                </p>
              </div>
            </div>

            {/* 2. Order Meta + Courier AWB Barcode Bar */}
            <div className="bg-slate-50 p-4 border-b border-slate-300 grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-xs">
              <div className="md:col-span-4 space-y-1">
                <p>
                  <span className="text-slate-500 font-medium">Order ID:</span>{' '}
                  <strong className="font-mono text-slate-900">{order.orderNumber}</strong>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Order Date:</span>{' '}
                  <strong className="text-slate-800">{info.orderDateTimeStr}</strong>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Invoice Date:</span>{' '}
                  <strong className="text-slate-800">{info.invoiceDateStr}</strong>
                </p>
              </div>

              <div className="md:col-span-5 space-y-1">
                <p>
                  <span className="text-slate-500 font-medium">Payment Mode:</span>{' '}
                  <strong className="text-slate-900">{info.paymentModeLabel}</strong>
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Payment Status:</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      info.isPrepaid
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    {info.paymentStatusBadge}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Txn / Ref ID:</span>{' '}
                  <span className="font-mono text-[11px] font-semibold text-slate-800">
                    {info.transactionRef}
                  </span>
                </p>
              </div>

              {/* AWB Barcode Visual Box (Like Meesho / Flipkart / Amazon Shipping Label) */}
              <div className="md:col-span-3 flex flex-col items-start md:items-end">
                <div className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-center">
                  <div
                    className="flex items-center justify-center gap-[2px] h-7"
                    aria-hidden="true"
                  >
                    {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 2].map(
                      (w, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-900 h-full inline-block"
                          style={{ width: `${w * 1.5}px` }}
                        />
                      )
                    )}
                  </div>
                  <p className="text-[10px] font-mono font-bold text-slate-800 mt-1">
                    AWB: {info.awbNumber}
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Two-Column Sold By & Customer Billing/Shipping Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-300 border-b border-slate-300 text-xs">
              {/* Left: Sold By */}
              <div className="p-4 space-y-1.5">
                <div className="inline-block rounded bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F766E]">
                  Sold By / Shipped From (Seller)
                </div>
                <p className="text-sm font-extrabold text-slate-900 pt-0.5">
                  {SELLER_DETAILS.legalName}
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {SELLER_DETAILS.tradeName}
                  <br />
                  {SELLER_DETAILS.addressLine1}
                  <br />
                  {SELLER_DETAILS.addressLine2}
                </p>
                <div className="pt-1.5 space-y-0.5 font-mono text-[11px] text-slate-800">
                  <p>
                    <strong>GSTIN:</strong> {SELLER_DETAILS.gstin} &nbsp;|&nbsp;{' '}
                    <strong>PAN:</strong> {SELLER_DETAILS.pan}
                  </p>
                  <p>
                    <strong>CIN:</strong> {SELLER_DETAILS.cin}
                  </p>
                  <p>
                    <strong>State:</strong> {SELLER_DETAILS.stateName} (Code:{' '}
                    {SELLER_DETAILS.stateCode})
                  </p>
                </div>
              </div>

              {/* Right: Customer Details (Billed To & Shipped To) */}
              <div className="p-4 space-y-1.5 bg-pink-50/20">
                <div className="inline-block rounded bg-[#FDF2F8] border border-pink-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#9F2089]">
                  Billed To &amp; Shipped To (Customer Details)
                </div>
                <p className="text-sm font-extrabold text-slate-900 pt-0.5">
                  {order.customerName}
                </p>
                <p className="text-slate-700 leading-relaxed">
                  {order.shippingAddress.line1}
                  {order.shippingAddress.landmark ? `, ${order.shippingAddress.landmark}` : ''}
                  <br />
                  {order.shippingAddress.city}, {order.shippingAddress.state} –{' '}
                  <strong className="font-mono">{order.shippingAddress.pinCode}</strong>
                  <br />
                  {order.shippingAddress.country || 'India'}
                </p>
                <div className="pt-1.5 space-y-0.5 text-[11px] text-slate-800">
                  <p>
                    <strong>Customer Mobile:</strong>{' '}
                    <span className="font-mono">{order.customerPhone}</span>
                  </p>
                  <p>
                    <strong>Customer Email:</strong>{' '}
                    <span className="font-mono">{order.customerEmail}</span>
                  </p>
                  <p>
                    <strong>Place of Supply:</strong> {order.shippingAddress.state} (State Code:{' '}
                    {info.customerStateCode})
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Itemized GST Tax Table */}
            <div className="overflow-x-auto border-b border-slate-300">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0F766E] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3 font-bold">#</th>
                    <th className="py-2.5 px-3 font-bold">Product Description &amp; SKU</th>
                    <th className="py-2.5 px-2.5 font-bold">HSN</th>
                    <th className="py-2.5 px-2.5 font-bold text-center">Qty</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Unit MRP</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">Taxable Val</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">CGST</th>
                    <th className="py-2.5 px-2.5 font-bold text-right">SGST</th>
                    <th className="py-2.5 px-3 font-bold text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {info.items.map((item) => {
                    const halfRate = (item.gstPercent / 2).toFixed(1).replace(/\.0$/, '');
                    return (
                      <tr key={item.sNo} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-bold text-slate-700">{item.sNo}</td>
                        <td className="py-3 px-3 max-w-xs">
                          <p className="font-bold text-slate-900 leading-snug">{item.name}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Variant: <strong>{item.variant}</strong> • SKU:{' '}
                            <span className="font-mono">{item.sku}</span>
                          </p>
                        </td>
                        <td className="py-3 px-2.5 font-mono text-slate-700">{item.hsn}</td>
                        <td className="py-3 px-2.5 text-center font-bold text-slate-900">
                          {item.qty}
                        </td>
                        <td className="py-3 px-2.5 text-right font-mono text-slate-600">
                          ₹{item.mrpUnit.toFixed(2)}
                        </td>
                        <td className="py-3 px-2.5 text-right font-mono text-slate-800">
                          ₹{item.taxableValue.toFixed(2)}
                        </td>
                        <td className="py-3 px-2.5 text-right font-mono text-slate-700">
                          ₹{item.cgstAmount.toFixed(2)}
                          <span className="block text-[10px] text-slate-400">(@{halfRate}%)</span>
                        </td>
                        <td className="py-3 px-2.5 text-right font-mono text-slate-700">
                          ₹{item.sgstAmount.toFixed(2)}
                          <span className="block text-[10px] text-slate-400">(@{halfRate}%)</span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-extrabold text-slate-900">
                          ₹{item.lineTotal.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 5. Totals & Amount in Words Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-300 border-b border-slate-300 text-xs">
              {/* Left 7 Cols: Amount in words & savings */}
              <div className="md:col-span-7 p-4 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Total Invoice Amount in Words
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 mt-1">
                    {info.amountInWords}
                  </p>
                </div>

                {info.totalMrpSavings > 0 && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-emerald-800 flex items-center justify-between">
                    <span className="font-bold">Total Savings on MRP &amp; Coupons:</span>
                    <span className="font-mono font-extrabold text-sm">
                      ₹{info.totalMrpSavings.toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <span>
                    Logistics Partner: <strong className="text-slate-700">{info.courierPartner}</strong>
                  </span>
                  <span>
                    Reverse Charge Applicable: <strong className="text-slate-700">No</strong>
                  </span>
                </div>
              </div>

              {/* Right 5 Cols: Accounting Summary */}
              <div className="md:col-span-5 p-4 space-y-2 bg-slate-50/60">
                <div className="flex justify-between text-slate-600">
                  <span>Total Taxable Value</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ₹{info.totalTaxableValue.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Total CGST + SGST (Included)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ₹{info.totalGst.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Items Subtotal (Incl. GST)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    ₹{order.subtotal.toFixed(2)}
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-[#0F766E] font-semibold">
                    <span>
                      Coupon Discount {order.couponCode ? `(${order.couponCode})` : ''}
                    </span>
                    <span className="font-mono">−₹{order.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Shipping &amp; Delivery Charges</span>
                  <span className="font-mono font-semibold text-[#0F766E]">
                    {order.shippingCharge === 0
                      ? 'FREE (₹0.00)'
                      : `₹${order.shippingCharge.toFixed(2)}`}
                  </span>
                </div>
                <div className="pt-2.5 border-t-2 border-slate-300 flex items-center justify-between text-base font-black text-[#9F2089]">
                  <span>Grand Total</span>
                  <span className="font-mono">₹{order.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* 6. Declaration & Authorized Signatory Footer */}
            <div className="p-4 sm:p-5 bg-white grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-[11px] text-slate-600">
              <div className="md:col-span-8 space-y-1">
                <p className="font-extrabold text-slate-900 uppercase tracking-wider">
                  Customer Declaration &amp; Terms of Sale:
                </p>
                <p>
                  1. We declare that this tax invoice shows the actual price of the goods described
                  and that all particulars are true and correct.
                </p>
                <p>
                  2. Goods sold are intended for end-user retail consumption and are eligible for
                  Zeenkart&apos;s 7-Day Easy Return &amp; Replacement Policy.
                </p>
                <p>
                  3. All disputes are subject to the exclusive jurisdiction of courts in Madhya
                  Pradesh. Refer to <strong>zeenkart.com/terms</strong> for full Terms &amp;
                  Conditions.
                </p>
              </div>

              <div className="md:col-span-4 flex flex-col items-center justify-center rounded-xl border-2 border-teal-700/30 bg-teal-50/40 p-3 text-center">
                <p className="text-[10px] font-extrabold uppercase text-slate-800">
                  For {SELLER_DETAILS.legalName}
                </p>
                <div className="my-1.5 inline-flex items-center gap-1 rounded-full bg-[#0F766E] px-3 py-1 text-[11px] font-bold text-white shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Zeenkart Digitally Signed
                </div>
                <p className="text-[10px] font-bold text-slate-500">Authorized Signatory</p>
              </div>
            </div>

            <div className="bg-slate-100 border-t border-slate-200 px-4 py-2 text-center text-[11px] text-slate-500">
              This is a computer-generated official Zeenkart Tax Invoice and does not require a
              physical signature.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
