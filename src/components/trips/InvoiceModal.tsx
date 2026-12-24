import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { Trip } from '../../types';
import { Modal } from '../ui/Modal';

interface InvoiceModalBaseProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PackageInvoiceDetails {
  id: string;
  title: string;
  destination: string;
  duration: number;
  startDate: string;
  endDate: string;
  adultPrice: number;
  childPrice: number;
  currencySymbol: string;
}

type InvoiceModalProps = InvoiceModalBaseProps & (
  | { trip: Trip; currencySymbol: string; packageDetails?: never }
  | { packageDetails: PackageInvoiceDetails; trip?: never; currencySymbol?: never }
);

interface InvoiceForm {
  fullName: string;
  email: string;
  address: string;
  phone: string;
  gstCompany: string;
  people: number;
  children: number;
  childAges: string[];
}

interface PaymentInstallment {
  name: string;
  date: string;
  amount: string;
}

interface CustomerPayment {
  date: string;
  amount: string;
  mode: string;
}

interface ChildPricingTier {
  category: string;
  modifier: number;
}

const getChildPricingTier = (ageValue: string): ChildPricingTier => {
  if (!ageValue.trim()) return { category: 'Adult / Teen', modifier: 1 };

  const age = Number(ageValue);
  if (!Number.isInteger(age) || age < 0 || age > 17) return { category: 'Adult / Teen', modifier: 1 };
  if (age < 2) return { category: 'Infant', modifier: 0.2 };
  if (age < 6) return { category: 'Child Without Bed', modifier: 0.4 };
  if (age < 13) return { category: 'Child With Bed', modifier: 0.75 };
  return { category: 'Adult / Teen', modifier: 1 };
};

interface CompanyDetails {
  name: string;
  website: string;
  gst: string;
  msme: string;
  address: string;
  phone: string;
  email: string;
  support: string;
  cardUrl: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  accountType: string;
  ifsc: string;
  bankLocation: string;
}

const fallbackCompanyDetails: CompanyDetails = {
  name: 'Travel4life Global',
  website: 'travel4life.net',
  gst: '07AIGPK7468L1ZN',
  msme: 'UDYAM-DIc02-0106969',
  address: '316 Basement, near by DAV PUBLIC SCHOOL, Gagan Vihar, Krishna Nagar, Delhi, 110051',
  phone: '+91 98716 21921',
  email: 'info@travel4life.net',
  support: 'travel4lifesales@gmail.com',
  cardUrl: 'https://razorpay.me/@travel4life',
  bankName: 'HDFC Bank',
  accountName: 'Travel4life Global',
  accountNumber: '50200116350847',
  accountType: 'Current',
  ifsc: 'HDFC0007564',
  bankLocation: 'Mangal Bazaar',
};

const initialForm: InvoiceForm = {
  fullName: '',
  email: '',
  address: '',
  phone: '',
  gstCompany: '',
  people: 1,
  children: 0,
  childAges: [],
};

const formatMoney = (value: number, currencySymbol: string) =>
  `${currencySymbol}${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (date: Date) => date.toLocaleDateString('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const parseCompanyDetails = (text: string): CompanyDetails => ({
  ...fallbackCompanyDetails,
  name: text.match(/^travel4life global\s*$/im)?.[0]?.trim() || fallbackCompanyDetails.name,
  website: text.match(/^(travel4life\.net)\s*$/im)?.[1] || fallbackCompanyDetails.website,
  gst: text.match(/^GST:\s*(.+)$/im)?.[1]?.trim() || fallbackCompanyDetails.gst,
  msme: text.match(/^MSME:\s*(.+)$/im)?.[1]?.trim() || fallbackCompanyDetails.msme,
  address: fallbackCompanyDetails.address,
  phone: fallbackCompanyDetails.phone,
  email: text.match(/^Email:\s*(.+)$/im)?.[1]?.trim() || fallbackCompanyDetails.email,
  support: text.match(/^Support:\s*(.+)$/im)?.[1]?.trim() || fallbackCompanyDetails.support,
});

export const InvoiceModal: React.FC<InvoiceModalProps> = (props) => {
  const { isOpen, onClose } = props;
  const packageDetails = props.packageDetails;
  const isPackageInvoice = Boolean(packageDetails);
  const trip = props.trip;
  const currencySymbol = packageDetails?.currencySymbol || props.currencySymbol || '$';
  const tripTitle = packageDetails?.title || trip?.title || '';
  const tripId = packageDetails?.id || trip?.id || '';
  const tripDestination = packageDetails?.destination || trip?.destination || '';
  const tripDuration = packageDetails?.duration ?? trip?.duration ?? 0;
  const tripStartDate = packageDetails?.startDate || trip?.start_date || '';
  const tripEndDate = packageDetails?.endDate || trip?.end_date || '';
  const adultPrice = Math.max(0, Number(packageDetails?.adultPrice ?? trip?.price) || 0);
  const [form, setForm] = useState<InvoiceForm>(initialForm);
  const [company, setCompany] = useState<CompanyDetails>(fallbackCompanyDetails);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [excludeTaxes, setExcludeTaxes] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState<PaymentInstallment[]>([]);
  const [paymentPlanError, setPaymentPlanError] = useState('');
  const [customerPayments, setCustomerPayments] = useState<CustomerPayment[]>([]);
  const [customerPaymentsError, setCustomerPaymentsError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    setCompanyLoading(true);
    fetch('/travel4life%20global---invoice%20all%20details.txt')
      .then(response => response.ok ? response.text() : '')
      .then(text => {
        if (text) setCompany(parseCompanyDetails(text));
      })
      .catch(() => setCompany(fallbackCompanyDetails))
      .finally(() => setCompanyLoading(false));
  }, [isOpen]);

  const totals = useMemo(() => {
    const adults = Math.max(1, Number(form.people) || 1);
    const children = isPackageInvoice ? Math.max(0, Number(form.children) || 0) : 0;
    const childPrices = form.childAges.slice(0, children).map((age) => {
      const tier = getChildPricingTier(age);
      return { age, ...tier, price: adultPrice * tier.modifier };
    });
    const childSubtotal = childPrices.reduce((sum, child) => sum + child.price, 0);
    const subtotal = adultPrice * adults + childSubtotal;
    const gst = excludeTaxes ? 0 : subtotal * 0.05;
    const gstInclusive = subtotal + gst;
    const tcs = excludeTaxes ? 0 : gstInclusive * 0.05;
    return {
      subtotal,
      adults,
      children,
      childPrices,
      childSubtotal,
      gst,
      gstInclusive,
      tcs,
      total: excludeTaxes ? subtotal : gstInclusive + tcs,
    };
  }, [adultPrice, excludeTaxes, form.childAges, form.children, form.people, isPackageInvoice]);

  const invoiceDates = useMemo(() => {
    const issued = new Date();
    const due = new Date(issued);
    due.setDate(due.getDate() + 14);
    return { issued: formatDate(issued), due: formatDate(due) };
  }, [isOpen]);

  const invoiceNumber = useMemo(() => {
    const date = new Date();
    return `T4L-${date.toISOString().slice(0, 10).replace(/-/g, '')}-${tripId.slice(0, 6).toUpperCase()}`;
  }, [tripId, isOpen]);

  const updateField = (field: keyof InvoiceForm, value: string) => {
    const count = Math.floor(Math.max(0, Number(value) || 0));
    setForm(previous => ({
      ...previous,
      [field]: field === 'people'
        ? Math.max(1, count)
        : field === 'children'
          ? count
          : value,
      ...(field === 'children' && {
        childAges: [
          ...previous.childAges.slice(0, count),
          ...Array.from(
            { length: count - previous.childAges.length },
            () => ''
          ),
        ],
      }),
    }));
  };

  const updateChildAge = (index: number, age: string) => {
    setForm((previous) => ({
      ...previous,
      childAges: previous.childAges.map((currentAge, currentIndex) => currentIndex === index ? age : currentAge),
    }));
  };

  const updateCustomerPayment = (index: number, field: keyof CustomerPayment, value: string) => {
    setCustomerPayments(previous => previous.map((payment, currentIndex) =>
      currentIndex === index ? { ...payment, [field]: value } : payment
    ));
    setCustomerPaymentsError('');
  };

  const updatePaymentInstallment = (index: number, field: keyof PaymentInstallment, value: string) => {
    setPaymentPlan((previous) => previous.map((installment, currentIndex) =>
      currentIndex === index ? { ...installment, [field]: value } : installment
    ));
    setPaymentPlanError('');
  };

  const validateCustomerPayments = () => {
    if (customerPayments.length === 0) return '';

    if (customerPayments.some(({ date, amount, mode }) =>
      !date || !mode || !amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0
    )) {
      return 'Complete each received payment with a date, amount, and payment mode.';
    }

    const receivedTotal = Math.round(customerPayments.reduce((sum, payment) => sum + Number(payment.amount) * 100, 0));
    if (receivedTotal > Math.round(totals.total * 100)) {
      return `Received payments cannot exceed ${formatMoney(totals.total, currencySymbol)}.`;
    }

    return '';
  };

  const validatePaymentPlan = () => {
    if (paymentPlan.length === 0) return '';

    if (paymentPlan.some(({ name, date, amount }) =>
      !name.trim() || !date || !amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0
    )) {
      return 'Complete each installment with a name, date, and positive amount.';
    }

    const plannedTotal = paymentPlan.reduce((sum, installment) => sum + Math.round(Number(installment.amount) * 100), 0);
    const invoiceTotal = Math.round(totals.total * 100);
    if (plannedTotal !== invoiceTotal) {
      return `Installment amounts must add up to ${formatMoney(totals.total, currencySymbol)}.`;
    }

    return '';
  };

  const buildInvoiceSvg = async () => {
    const text = (value: string) => escapeHtml(value);
    let logoDataUrl = '';
    let tourImageDataUrl = '';
    try {
      const logoResponse = await fetch('/logo-no-background.png');
      if (logoResponse.ok) {
        const logoBlob = await logoResponse.blob();
        logoDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.readAsDataURL(logoBlob);
        });
      }
    } catch {
      logoDataUrl = '';
    }
    try {
      const destinationText = `${tripTitle} ${tripDestination}`.toLowerCase();
      let tourImagePath = '/optimized/hero-beach.webp';
      if (destinationText.includes('amster') || destinationText.includes('nether')) {
        tourImagePath = '/optimized/amster1.webp';
      } else if (destinationText.includes('europe') || destinationText.includes('paris')) {
        tourImagePath = '/europa.png';
      } else if (trip?.images?.[0]?.startsWith('/')) {
        tourImagePath = trip.images[0];
      }
      const tourImageResponse = await fetch(tourImagePath);
      if (tourImageResponse.ok) {
        const tourImageBlob = await tourImageResponse.blob();
        tourImageDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.readAsDataURL(tourImageBlob);
        });
      }
    } catch {
      tourImageDataUrl = '';
    }

    const invoiceData = {
      invoiceNumber,
      customer: { fullName: form.fullName, email: form.email, phone: form.phone, address: form.address, gstCompany: form.gstCompany },
      package: { id: tripId, title: tripTitle },
      adults: totals.adults,
      children: totals.childPrices.map(({ age, category, modifier, price }) => ({ age: age === '' ? null : Number(age), category, modifier, price })),
      taxesExcluded: excludeTaxes,
      paymentPlan: paymentPlan.map(({ name, date, amount }) => ({ name, date, amount: Number(amount) })),
      totals: { subtotal: totals.subtotal, gst: totals.gst, tcs: totals.tcs, total: totals.total },
      customerPayments: customerPayments.map(({ date, amount, mode }) => ({ date, amount: Number(amount), mode })),
    };

    const wrapAddress = (value: string, maxChars = 52) => {
      const words = text(value).split(/\s+/);
      const lines: string[] = [];
      let line = '';
      words.forEach((word: string) => {
        if (`${line} ${word}`.trim().length > maxChars && line) {
          lines.push(line);
          line = word;
        } else {
          line = `${line} ${word}`.trim();
        }
      });
      if (line) lines.push(line);
      return lines.slice(0, 4);
    };
    const customerAddressLines = wrapAddress(form.address);
    const companyAddressLines = wrapAddress(company.address, 44);
    const extraRows = customerPayments.length + paymentPlan.length;
    const extraHeight = extraRows > 0 ? 130 + extraRows * 52 : 0;
    const invoiceHeight = 2105 + extraHeight;
    const paymentsTotal = customerPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const balanceDue = Math.max(0, totals.total - paymentsTotal);
    const paymentStatus = paymentsTotal >= totals.total
      ? 'PAID IN FULL'
      : paymentsTotal > 0
        ? 'PART PAYMENT RECEIVED'
        : 'AWAITING PAYMENT';
    const displayTripTitle = tripTitle.length > 20
      ? `${tripTitle.slice(0, 17).trimEnd()}...`
      : tripTitle;
    const itemRows = isPackageInvoice
      ? [
          { label: displayTripTitle, detail: tripDestination, quantity: totals.adults, amount: adultPrice * totals.adults },
          ...(totals.children > 0
            ? [{ label: 'Children travellers', detail: 'Age-based package pricing', quantity: totals.children, amount: totals.childSubtotal }]
            : []),
        ]
      : [{ label: displayTripTitle, detail: tripDestination, quantity: totals.adults, amount: adultPrice * totals.adults }];
    const itemRowsMarkup = itemRows.map((row, index) => {
      const y = 1018 + index * 88;
      const unitPrice = row.quantity > 0 ? row.amount / row.quantity : row.amount;
      return `<rect x="80" y="${y - 58}" width="1240" height="76" rx="12" fill="${index % 2 === 0 ? '#FFF8F1' : '#FFFFFF'}"/>
<text x="112" y="${y - 27}" class="itemTitle">${text(row.label)}</text>
<text x="112" y="${y + 4}" class="itemMeta">${text(row.detail)}</text>
<text x="900" y="${y - 12}" text-anchor="end" class="body">${text(formatMoney(unitPrice, currencySymbol))}</text>
<text x="1040" y="${y - 12}" text-anchor="middle" class="body">${row.quantity}</text>
<text x="1288" y="${y - 12}" text-anchor="end" class="body strong">${text(formatMoney(row.amount, currencySymbol))}</text>`;
    }).join('');
    const summaryY = 1018 + itemRows.length * 88;
    const taxRowsMarkup = excludeTaxes
      ? ''
      : `<text x="860" y="${summaryY - 42}" text-anchor="end" class="body muted">Package subtotal</text><text x="1288" y="${summaryY - 42}" text-anchor="end" class="body">${text(formatMoney(totals.subtotal, currencySymbol))}</text>
<text x="860" y="${summaryY}" text-anchor="end" class="body muted">GST (5%)</text><text x="1288" y="${summaryY}" text-anchor="end" class="body">${text(formatMoney(totals.gst, currencySymbol))}</text>
<text x="860" y="${summaryY + 42}" text-anchor="end" class="body muted">TCS (5%)</text><text x="1288" y="${summaryY + 42}" text-anchor="end" class="body">${text(formatMoney(totals.tcs, currencySymbol))}</text>`;
    const totalY = summaryY + (excludeTaxes ? 18 : 92);
    const secondaryY = 1395;
    const paymentRows: string[] = [];
    customerPayments.forEach((payment, index) => {
      const y = secondaryY + 62 + index * 52;
      paymentRows.push(`<text x="112" y="${y}" class="body">${text(payment.date)} · ${text(payment.mode)}</text><text x="1288" y="${y}" text-anchor="end" class="body strong">- ${text(formatMoney(Number(payment.amount), currencySymbol))}</text>`);
    });
    paymentPlan.forEach((installment, index) => {
      const y = secondaryY + 62 + (customerPayments.length + index) * 52;
      paymentRows.push(`<text x="112" y="${y}" class="body">${text(installment.name)}</text><text x="900" y="${y}" text-anchor="middle" class="body muted">${text(installment.date)}</text><text x="1288" y="${y}" text-anchor="end" class="body strong">${text(formatMoney(Number(installment.amount), currencySymbol))}</text>`);
    });
    const extraSection = extraRows > 0
      ? `<rect x="80" y="${secondaryY - 30}" width="1240" height="${110 + extraRows * 52}" rx="18" fill="#FFF8F1"/>
<text x="112" y="${secondaryY + 18}" class="eyebrow">${customerPayments.length ? 'Payment activity' : 'Payment plan'}</text>
${paymentRows.join('')} `
      : '';
    const detailsY = 1395 + extraHeight;
    const footerY = detailsY + 340;
    const logoMarkup = logoDataUrl
      ? `<image href="${logoDataUrl}" x="80" y="62" width="250" height="150" preserveAspectRatio="xMidYMid meet"/>`
      : `<text x="80" y="125" class="brand">TRAVEL4LIFE</text>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${invoiceHeight}" viewBox="0 0 1400 ${invoiceHeight}">
<metadata>${text(JSON.stringify(invoiceData))}</metadata>
<rect width="1400" height="${invoiceHeight}" fill="#FFFFFF"/>
<defs>
<clipPath id="travel-hero"><rect x="80" y="548" width="1240" height="230" rx="20"/></clipPath>
</defs>
<style>
text{font-family:'Plus Jakarta Sans',Arial,Helvetica,sans-serif;fill:#343A40}
text[fill="#FFFFFF"]{fill:#FFFFFF}text[fill="#FFF8F1"]{fill:#FFF8F1}text[fill="#FF7654"]{fill:#FF7654}text[fill="#FF4028"]{fill:#FF4028}
.brand{font-size:34px;font-weight:900;letter-spacing:-1px}.invoiceTitle{font-size:52px;font-weight:900;letter-spacing:-2px}.body{font-size:22px}.small{font-size:17px}.tiny{font-size:14px}.eyebrow{font-size:16px;font-weight:800;letter-spacing:2px;fill:#FF4028}.strong{font-weight:800}.muted{fill:#665650}.itemTitle{font-size:23px;font-weight:800}.itemMeta{font-size:17px;fill:#665650}.label{font-size:15px;font-weight:800;letter-spacing:1.4px;fill:#665650}.divider{stroke:#E8DED6;stroke-width:2}
</style>
<rect width="1400" height="22" fill="#FF4028"/>
<rect x="80" y="54" width="1240" height="164" rx="22" fill="#F4F6F8"/>
${logoMarkup}
<text x="1288" y="112" text-anchor="end" class="invoiceTitle" fill="#343A40">TAX INVOICE</text>
<rect x="1072" y="132" width="216" height="42" rx="21" fill="#FF4028"/>
<text x="1180" y="160" text-anchor="middle" font-size="16" font-weight="800" fill="#FFFFFF">BOOKING CONFIRMED</text>

<text x="80" y="275" class="eyebrow">ISSUED TO</text>
<text x="80" y="322" font-size="30" font-weight="900">${text(form.fullName)}</text>
${customerAddressLines.map((line, index) => `<text x="80" y="${360 + index * 30}" class="body muted">${text(line)}</text>`).join('')}
<text x="80" y="460" class="body">${text(form.phone)}  ·  ${text(form.email)}</text>
<text x="80" y="498" class="small muted">GST / Company: ${text(form.gstCompany || 'Not applicable')}</text>

<rect x="760" y="258" width="560" height="260" rx="18" fill="#FFF8F1"/>
<text x="792" y="300" class="eyebrow">INVOICE DETAILS</text>
<text x="792" y="344" class="label">INVOICE NUMBER</text>
<text x="1288" y="344" text-anchor="end" class="body strong">${text(invoiceNumber)}</text>
<text x="792" y="386" class="label">ORDER / REFERENCE</text>
<text x="1288" y="386" text-anchor="end" class="body strong">${text(tripId || 'PACKAGE')}</text>
<text x="792" y="428" class="label">ISSUE DATE</text>
<text x="1288" y="428" text-anchor="end" class="body">${text(invoiceDates.issued)}</text>
<text x="792" y="470" class="label">PAYMENT DUE</text>
<text x="1288" y="470" text-anchor="end" class="body strong">${text(invoiceDates.due)}</text>

<rect x="80" y="548" width="1240" height="230" rx="20" fill="#343A40"/>
${tourImageDataUrl ? `<image href="${tourImageDataUrl}" x="680" y="548" width="640" height="230" preserveAspectRatio="xMidYMid slice" opacity="0.30" clip-path="url(#travel-hero)"/><rect x="80" y="548" width="1240" height="230" rx="20" fill="#343A40" opacity="0.56" clip-path="url(#travel-hero)"/>` : ''}
<text x="112" y="594" font-size="16" font-weight="800" letter-spacing="2" fill="#FF4028">YOUR TRAVEL</text>
<text x="112" y="646" font-size="34" font-weight="900" fill="#FFFFFF">${text(displayTripTitle)}</text>
<text x="112" y="694" class="body" fill="#FFF8F1">${text(tripDestination)}</text>
<text x="112" y="736" class="small" fill="#FFFFFF">${text(String(tripDuration))} days  ·  ${totals.adults} adult${totals.adults === 1 ? '' : 's'}${totals.children ? `  ·  ${totals.children} child${totals.children === 1 ? '' : 'ren'}` : ''}</text>
<text x="1288" y="646" text-anchor="end" font-size="16" font-weight="800" fill="#FF4028">BOOKING STATUS</text>
<text x="1288" y="694" text-anchor="end" font-size="25" font-weight="900" fill="#FFFFFF">${text(paymentStatus)}</text>
<text x="1288" y="736" text-anchor="end" class="small" fill="#FFF8F1">${text(String(tripStartDate))} — ${text(String(tripEndDate))}</text>

<text x="80" y="846" class="eyebrow">BOOKING SUMMARY</text>
<text x="112" y="898" class="label">DESCRIPTION</text>
<text x="900" y="898" text-anchor="end" class="label">UNIT PRICE</text>
<text x="1040" y="898" text-anchor="middle" class="label">QTY</text>
<text x="1288" y="898" text-anchor="end" class="label">AMOUNT</text>
<line x1="80" y1="922" x2="1320" y2="922" class="divider"/>
${itemRowsMarkup}

<rect x="760" y="${summaryY - 38}" width="560" height="${excludeTaxes ? 190 : 242}" rx="18" fill="#FFF8F1"/>
${taxRowsMarkup}
<line x1="792" y1="${totalY - 12}" x2="1288" y2="${totalY - 12}" class="divider"/>
<text x="792" y="${totalY + 38}" class="label">${customerPayments.length ? 'BALANCE DUE' : 'TOTAL PAYABLE'}</text>
<text x="1288" y="${totalY + 42}" text-anchor="end" font-size="38" font-weight="900" fill="#FF4028">${text(formatMoney(balanceDue, currencySymbol))}</text>
<text x="792" y="${totalY + 76}" class="tiny muted">${excludeTaxes ? 'Taxes excluded' : 'GST and TCS calculated at the applicable rates'}</text>

${extraSection}

<rect x="80" y="${detailsY}" width="604" height="310" rx="18" fill="#FFF8F1"/>
<text x="112" y="${detailsY + 48}" class="eyebrow">PAYMENT DETAILS</text>
<text x="112" y="${detailsY + 92}" class="small">Bank transfer</text>
<text x="112" y="${detailsY + 130}" class="body strong">${text(company.bankName)}</text>
<text x="112" y="${detailsY + 168}" class="small muted">Account name  ·  ${text(company.accountName)}</text>
<text x="112" y="${detailsY + 202}" class="small muted">Account no.  ·  ${text(company.accountNumber)}</text>
<text x="112" y="${detailsY + 236}" class="small muted">IFSC  ·  ${text(company.ifsc)}  ·  ${text(company.accountType)} account</text>
<text x="112" y="${detailsY + 270}" class="tiny muted">Pay securely: ${text(company.cardUrl)}</text>

<rect x="716" y="${detailsY}" width="604" height="310" rx="18" fill="#FFF8F1"/>
<text x="748" y="${detailsY + 48}" class="eyebrow">TRAVEL4LIFE</text>
<text x="748" y="${detailsY + 88}" class="body strong">${text(company.name)}</text>
${companyAddressLines.map((line, index) => `<text x="748" y="${detailsY + 126 + index * 30}" class="small muted">${text(line)}</text>`).join('')}
<text x="748" y="${detailsY + 206}" class="body strong">${text(company.phone)}</text>
<text x="748" y="${detailsY + 244}" class="small">${text(company.email)}</text>
<text x="748" y="${detailsY + 278}" class="tiny muted">GST ${text(company.gst)} · MSME ${text(company.msme)}</text>

<rect x="80" y="${footerY}" width="1240" height="220" rx="18" fill="#FFF8F1"/>
<line x1="684" y1="${footerY + 26}" x2="684" y2="${footerY + 194}" class="divider"/>
<text x="112" y="${footerY + 38}" class="eyebrow">ISSUED BY</text>
<text x="112" y="${footerY + 70}" class="small strong">${text(company.name)}, Sheela Kapoor</text>
${companyAddressLines.slice(0, 3).map((line, index) => `<text x="112" y="${footerY + 96 + index * 20}" class="tiny muted">${text(line)}</text>`).join('')}
<text x="112" y="${footerY + 158}" class="tiny muted">GSTIN: ${text(company.gst)}</text>
<text x="112" y="${footerY + 180}" class="tiny muted">MSME: ${text(company.msme)}</text>

<text x="720" y="${footerY + 38}" class="eyebrow">CONTACT &amp; FOLLOW</text>
<text x="720" y="${footerY + 68}" class="tiny">Customer service: ${text(company.phone)}</text>
<text x="720" y="${footerY + 91}" class="tiny">Travel concierge: +91 95114 46642  ·  ${text(company.email)}</text>
<text x="720" y="${footerY + 114}" class="tiny">Website: www.travel4life.net</text>
<text x="720" y="${footerY + 140}" class="tiny">Instagram: instagram.com/travel4life_net</text>
<text x="720" y="${footerY + 163}" class="tiny">Facebook: facebook.com/travellife2  ·  facebook.com/thetravellersstore</text>
<text x="720" y="${footerY + 186}" class="tiny">Reviews: travel4life.net/#reviews  ·  Google: share.google/A8SbO5BriJrmdT7Zl</text>

<rect x="80" y="${footerY + 240}" width="1240" height="58" rx="29" fill="#FF4028"/>
<text x="700" y="${footerY + 276}" text-anchor="middle" font-size="16" font-weight="800" fill="#FFFFFF">Payment required within 7 days · Passport and PAN copies may be required to confirm travel</text>
<text x="80" y="${footerY + 328}" class="tiny muted">Thank you for travelling with Travel4life</text>
<text x="1320" y="${footerY + 328}" text-anchor="end" class="tiny muted">This invoice is not payment confirmation unless marked PAID IN FULL</text>
</svg>`;
  };

  const hasRequiredDetails = () =>
    Boolean(form.fullName.trim() && form.email.trim() && form.address.trim() && form.phone.trim());

  const handleDownloadImage = async () => {
    if (!hasRequiredDetails()) return;

    const paymentsError = validateCustomerPayments();
    if (paymentsError) {
      setCustomerPaymentsError(paymentsError);
      return;
    }

    const planError = validatePaymentPlan();
    if (planError) {
      setPaymentPlanError(planError);
      return;
    }

    const svgBlob = new Blob([await buildInvoiceSvg()], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth || 1400;
      canvas.height = image.naturalHeight || 1900;
      const context = canvas.getContext('2d');
      context?.drawImage(image, 0, 0);
      canvas.toBlob(blob => {
        if (!blob) return;
        const imageUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = `${invoiceNumber}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(imageUrl);
      }, 'image/png');
      URL.revokeObjectURL(svgUrl);
    };
    image.onerror = () => {
      console.error('Branded invoice SVG could not be rendered as an image.');
      URL.revokeObjectURL(svgUrl);
    };
    image.src = svgUrl;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={packageDetails ? 'Create package invoice' : 'Create trip invoice'} maxWidth="max-w-3xl">
      <form onSubmit={event => { event.preventDefault(); handleDownloadImage(); }} className="space-y-4">
        <div className="rounded-lg border border-sky-100 bg-sky-50 p-3 text-xs leading-relaxed text-sky-900">
          {isPackageInvoice
            ? `Enter the customer details and traveler counts. Child prices use the adult package price and age-based tiers. ${excludeTaxes ? 'Taxes are excluded; the total is based on the traveler prices only.' : 'GST is calculated at 5%, then TCS at 5% on the GST-inclusive amount.'} Payment is due within 14 days.`
            : `Enter the customer details and booking quantity. ${excludeTaxes ? 'Taxes are excluded; the total is the price per person multiplied by the number of people.' : 'GST is calculated at 5%, then TCS at 5% on the GST-inclusive amount.'} Payment is due within 14 days.`}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">Full Name *
            <input required value={form.fullName} onChange={event => updateField('fullName', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
          </label>
          <label className="text-sm font-medium text-gray-700">Email *
            <input required type="email" value={form.email} onChange={event => updateField('email', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
          </label>
          <label className="text-sm font-medium text-gray-700">Phone Number *
            <input required type="tel" value={form.phone} onChange={event => updateField('phone', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
          </label>
          <label className="text-sm font-medium text-gray-700">GST / Company
            <input value={form.gstCompany} onChange={event => updateField('gstCompany', event.target.value)} placeholder="Optional" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
          </label>
          <label className="text-sm font-medium text-gray-700 md:col-span-2">Address *
            <textarea required rows={2} value={form.address} onChange={event => updateField('address', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
          </label>
          <label className="text-sm font-medium text-gray-700">{packageDetails ? 'Number of adults *' : 'Number of people *'}
            <input required min={1} type="number" value={form.people} onChange={event => updateField('people', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
          </label>
          {isPackageInvoice && (
            <>
              <label className="text-sm font-medium text-gray-700">Number of children
                <input min={0} type="number" value={form.children} onChange={event => updateField('children', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
              </label>
              {form.childAges.slice(0, form.children).map((age, index) => {
                const tier = getChildPricingTier(age);
                const hasValidAge = age !== '' && Number.isInteger(Number(age)) && Number(age) >= 0 && Number(age) <= 17;
                return (
                  <label key={`child-age-${index}`} className="text-sm font-medium text-gray-700">
                    Child Age{form.children > 1 ? ` ${index + 1}` : ''}
                    <select
                      aria-label={`Child Age ${index + 1}`}
                      value={age}
                      onChange={(event) => updateChildAge(index, event.target.value)}
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    >
                      <option value="">Age not provided (full adult rate)</option>
                      {Array.from({ length: 18 }, (_, childAge) => (
                        <option key={childAge} value={childAge}>{childAge} years</option>
                      ))}
                    </select>
                    <span className="mt-1 block text-xs text-gray-500">
                      {hasValidAge
                        ? `${tier.category} · ${Math.round(tier.modifier * 100)}% of adult price`
                        : 'Age missing · Adult / Teen · 100% of adult price'}
                    </span>
                  </label>
                );
              })}
            </>
          )}
        </div>

        <label className="flex items-start gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={excludeTaxes}
            onChange={event => setExcludeTaxes(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500"
          />
          <span>
            Exclude taxes (GST and TCS)
            <span className="mt-0.5 block text-xs text-gray-500">Calculate the invoice total using the number of people and traveler prices only.</span>
          </span>
        </label>

        <section className="rounded-lg border border-gray-200 p-4" aria-labelledby="payments-received-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 id="payments-received-heading" className="text-sm font-semibold text-gray-900">Payments received <span className="font-normal text-gray-500">(optional)</span></h3>
              <p className="mt-1 text-xs text-gray-500">Record payments already made by the customer and reduce the invoice balance.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCustomerPayments(previous => [...previous, { date: '', amount: '', mode: '' }]);
                setCustomerPaymentsError('');
              }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Add payment
            </button>
          </div>
          {customerPayments.map((payment, index) => (
            <div key={`customer-payment-${index}`} className="mb-3 grid grid-cols-1 items-end gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <label className="text-xs font-medium text-gray-700">
                Payment date
                <input type="date" value={payment.date} onChange={event => updateCustomerPayment(index, 'date', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Amount
                <input type="number" min="0.01" step="0.01" value={payment.amount} onChange={event => updateCustomerPayment(index, 'amount', event.target.value)} placeholder="0.00" className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Mode of payment
                <select value={payment.mode} onChange={event => updateCustomerPayment(index, 'mode', event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100">
                  <option value="">Select mode</option>
                  <option value="Bank transfer">Bank transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="Credit card">Credit card</option>
                  <option value="Debit card">Debit card</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Razorpay">Razorpay</option>
                </select>
              </label>
              <button type="button" onClick={() => { setCustomerPayments(previous => previous.filter((_, currentIndex) => currentIndex !== index)); setCustomerPaymentsError(''); }} aria-label={`Remove payment ${index + 1}`} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-white">Remove</button>
            </div>
          ))}
          {customerPaymentsError && <p role="alert" className="mt-2 text-sm text-red-600">{customerPaymentsError}</p>}
        </section>

        <section className="rounded-lg border border-gray-200 p-4" aria-labelledby="payment-plan-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 id="payment-plan-heading" className="text-sm font-semibold text-gray-900">Payment plan <span className="font-normal text-gray-500">(optional)</span></h3>
              <p className="mt-1 text-xs text-gray-500">Add installments with a name, due date, and amount. Amounts must add up to the invoice total.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPaymentPlan(previous => [...previous, { name: '', date: '', amount: '' }]);
                setPaymentPlanError('');
              }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Add installment
            </button>
          </div>
          {paymentPlan.map((installment, index) => (
            <div key={`payment-installment-${index}`} className="mb-3 grid grid-cols-1 items-end gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <label className="text-xs font-medium text-gray-700">
                Installment name
                <input
                  type="text"
                  value={installment.name}
                  onChange={event => updatePaymentInstallment(index, 'name', event.target.value)}
                  placeholder="e.g. Booking deposit"
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Due date
                <input
                  type="date"
                  value={installment.date}
                  onChange={event => updatePaymentInstallment(index, 'date', event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="text-xs font-medium text-gray-700">
                Amount
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={installment.amount}
                  onChange={event => updatePaymentInstallment(index, 'amount', event.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-gray-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setPaymentPlan(previous => previous.filter((_, currentIndex) => currentIndex !== index));
                  setPaymentPlanError('');
                }}
                aria-label={`Remove installment ${index + 1}`}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-white"
              >
                Remove
              </button>
            </div>
          ))}
          {paymentPlanError && <p role="alert" className="mt-2 text-sm text-red-600">{paymentPlanError}</p>}
        </section>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
          <div className="mb-3 flex items-center gap-2 font-semibold text-gray-900"><FileText className="h-4 w-4 text-sky-600" /> {tripTitle}</div>
          <div className="grid grid-cols-2 gap-2 text-gray-600 md:grid-cols-5">
            <span>{packageDetails ? `Adult: ${formatMoney(adultPrice, currencySymbol)} × ${totals.adults}` : `Unit: ${formatMoney(adultPrice, currencySymbol)}`}</span>
            {isPackageInvoice && <span>Children: {formatMoney(totals.childSubtotal, currencySymbol)}</span>}
            {!isPackageInvoice && <span>Qty: {form.people}</span>}
            {!excludeTaxes && <span>GST: {formatMoney(totals.gst, currencySymbol)}</span>}
            {!excludeTaxes && <span>TCS: {formatMoney(totals.tcs, currencySymbol)}</span>}
            {customerPayments.length > 0 && (
              <span>Paid: {formatMoney(customerPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0), currencySymbol)}</span>
            )}
            <strong className="text-gray-900">
              {customerPayments.length > 0 ? 'Balance' : 'Total'}:{' '}
              {formatMoney(Math.max(0, totals.total - customerPayments.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0)), currencySymbol)}
            </strong>
          </div>
          <p className="mt-2 text-xs text-gray-500">Invoice date: {invoiceDates.issued} · Due date: {invoiceDates.due}{companyLoading ? ' · Loading company details...' : ''}</p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700"><Download className="h-4 w-4" /> Download Invoice Image</button>
        </div>
      </form>
    </Modal>
  );
};
