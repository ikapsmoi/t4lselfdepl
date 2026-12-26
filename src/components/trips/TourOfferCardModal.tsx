import React, { useRef, useState } from 'react';
import { Download, Facebook, Instagram, MessageCircle, Share2, Sparkles, Star } from 'lucide-react';
import html2canvas from 'html2canvas';
import type { Trip } from '../../types';
import { INDIA_CATEGORIES, TRIP_TYPES } from '../../utils/constants';
import { formatCitiesForDisplay, formatTripDateRange, formatTripPrice } from '../../utils/formatters';
import { getTripCanonicalUrl } from '../../utils/tripSeo';
import { resolveTripImage } from '../../utils/tripImages';
import { Modal } from '../ui/Modal';
import { useAnalytics } from '../../utils/analytics';

interface TourOfferCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
}

const formatDate = (date: string): string => new Date(date).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const travel4lifeSocialLinks = [
  { label: 'Instagram', imageHandle: '@travel4life_net', platform: 'instagram', href: 'https://www.instagram.com/travel4life_net/' },
  { label: 'Facebook', imageHandle: '/thetravellersstore', platform: 'facebook', href: 'https://www.facebook.com/thetravellersstore/' },
  { label: 'Google Reviews', imageHandle: 'Write a review', platform: 'google', href: 'https://share.google/A8SbO5BriJrmdT7Zl' },
] as const;

const SocialIcon: React.FC<{ platform: typeof travel4lifeSocialLinks[number]['platform']; className?: string }> = ({
  platform,
  className = 'h-4 w-4',
}) => {
  if (platform === 'instagram') return <Instagram className={className} aria-hidden="true" />;
  if (platform === 'facebook') return <Facebook className={className} fill="currentColor" aria-hidden="true" />;
  return <span className={`font-extrabold text-[#4285f4] ${className}`} aria-hidden="true">G</span>;
};

const toImageBlob = (canvas: HTMLCanvasElement): Promise<Blob> => new Promise((resolve, reject) => {
  canvas.toBlob(blob => {
    if (blob) {
      resolve(blob);
    } else {
      reject(new Error('The offer card image could not be created.'));
    }
  }, 'image/png');
});

export const TourOfferCardModal: React.FC<TourOfferCardModalProps> = ({ isOpen, onClose, trip }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [feedback, setFeedback] = useState('');
  const { shareTrip } = useAnalytics();

  const destination = formatCitiesForDisplay(trip.itinerary?.cities) || trip.destination;
  const tripType = TRIP_TYPES.find(type => type.value === trip.type)?.label || 'Group Adventure';
  const isIndiaTrip = trip.type === 'indian_special' || INDIA_CATEGORIES.some(category => category.value === trip.type);
  const hasPrice = Number.isFinite(trip.price) && trip.price > 0 && Boolean(trip.currency);
  const price = hasPrice ? formatTripPrice(trip.price, trip.currency, isIndiaTrip) : 'Price on request';
  const dateRange = formatTripDateRange(trip.start_date, trip.end_date, trip.dates_flexible, formatDate);
  const discount = Number.isFinite(trip.group_discount) && trip.group_discount > 0 && trip.group_discount <= 100
    ? trip.group_discount
    : 0;
  const earlyBirdValue = Number(trip.early_bird_discount);
  const earlyBirdDiscount = Number.isFinite(earlyBirdValue)
    && earlyBirdValue > 0
    && earlyBirdValue <= 100
    ? earlyBirdValue
    : 0;
  const resolvedImage = resolveTripImage(
    trip.title,
    trip.destination,
    trip.type,
    trip.images,
    '/optimized/hero-city.webp',
  );
  const tripUrl = getTripCanonicalUrl(trip.id);
  const shareText = [
    `✨ ${trip.title}`,
    `📍 ${destination} · ${trip.duration} days`,
    `💰 ${hasPrice ? `${price} per person` : price}`,
    discount ? `🎉 Group offer: ${discount}% off for 4+ travelers` : '',
    earlyBirdDiscount ? `⏳ Early-booking offer: ${earlyBirdDiscount}% off` : '',
    `See trip details: ${tripUrl}`,
  ].filter(Boolean).join('\n');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const fileName = `travel4life-${trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'tour-offer'}.png`;

  const createImageFile = async (): Promise<File> => {
    if (!cardRef.current) throw new Error('The offer card preview is not ready.');

    const canvas = await html2canvas(cardRef.current, {
      backgroundColor: '#19191b',
      scale: 3,
      useCORS: true,
      allowTaint: false,
      imageTimeout: 15000,
      logging: false,
    });
    const blob = await toImageBlob(canvas);
    return new File([blob], fileName, { type: 'image/png' });
  };

  const downloadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = async () => {
    setIsWorking(true);
    setFeedback('');
    try {
      const file = await createImageFile();
      downloadFile(file);
      shareTrip(trip.id, 'download');
      setFeedback('Your 4:5 tour image is downloaded and ready to share.');
    } catch (error) {
      console.error('Could not create the tour offer card:', error);
      setFeedback(error instanceof Error ? error.message : 'Could not create the offer card. Please try again.');
    } finally {
      setIsWorking(false);
    }
  };

  const handleShareImage = async () => {
    setIsWorking(true);
    setFeedback('');
    try {
      const file = await createImageFile();
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: trip.title, text: shareText });
        shareTrip(trip.id, 'image_share');
        setFeedback('Share menu opened. Choose WhatsApp or another available app.');
      } else {
        downloadFile(file);
        shareTrip(trip.id, 'image_share_download');
        setFeedback('Image downloaded. Attach it to WhatsApp or another channel, and include the trip details link.');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setFeedback('Sharing was cancelled.');
      } else {
        console.error('Could not share the tour offer card:', error);
        setFeedback(error instanceof Error ? error.message : 'Could not share the offer card. Please download it instead.');
      }
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create a Tour Offer Card" maxWidth="max-w-4xl">
      <div className="grid gap-6 lg:grid-cols-[minmax(260px,360px)_1fr] lg:items-center">
        <div>
          <div
            ref={cardRef}
            className="relative isolate mx-auto aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-[26px] bg-[#fbfaf6] text-[#17212b] shadow-2xl"
          >
            <img
              src={resolvedImage.src}
              alt=""
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[44%] w-full object-cover"
              onError={event => { event.currentTarget.style.display = 'none'; }}
            />
            <div className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#111820]/55 via-[#111820]/5 to-[#111820]/70" />
            <div className="absolute inset-x-0 bottom-0 top-[38%] rounded-t-[26px] bg-[#fbfaf6]" />
            <div className="relative flex h-full flex-col p-[5%]">
              <div className="flex items-center justify-between gap-2">
                <div className="rounded-full bg-[#fbfaf6]/95 px-3 py-1.5 text-[10px] font-extrabold tracking-wide text-[#17212b]">
                  travel4life
                </div>
                <span className="rounded-full border border-white/50 bg-[#17212b]/60 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  {tripType}
                </span>
              </div>

              <div className="mt-auto">
                <p className="mb-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#14776f]">
                  {destination} <span className="text-[#d58a32]">·</span> {trip.duration} days
                </p>
                <h2 className="line-clamp-2 break-words text-[clamp(1rem,3.8vw,1.3rem)] font-extrabold leading-[1.04] tracking-tight">
                  {trip.title}
                </h2>
                <p className="mt-0.5 line-clamp-1 text-[9px] font-medium text-[#68777d]">{dateRange}</p>

                <div className="mt-1.5 flex min-h-8 items-center justify-between gap-2 rounded-xl bg-[#f1f5f2] px-2.5 py-1">
                  <span className="inline-flex min-w-0 items-center gap-1 text-[10px] font-bold text-[#334047]">
                    <Star className="h-3 w-3 shrink-0 fill-[#d58a32] text-[#d58a32]" aria-hidden="true" />
                    4.7/5 Travel4life reviews
                  </span>
                  <span className="shrink-0 text-[8px] font-bold text-[#334047]">13 years festive</span>
                </div>

                <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-1.5">
                  <div className="flex min-h-11 min-w-0 flex-col justify-center rounded-xl border border-[#e5e9e6] bg-white px-2">
                    <p className="text-[8px] font-extrabold uppercase tracking-wide text-[#68777d]">
                      {hasPrice ? 'Per person' : 'Trip price'}
                    </p>
                    <p className="truncate text-[13px] font-extrabold leading-tight">{price}</p>
                  </div>
                  <div className="flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl bg-[#11776f] px-2 text-white">
                    <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-[9px] font-extrabold uppercase leading-tight tracking-wide">Ask us on WhatsApp</span>
                  </div>
                </div>

                {(discount > 0 || earlyBirdDiscount > 0) && (
                  <p className="mt-1 line-clamp-1 text-[8px] font-bold text-[#14776f]">
                    {[
                      discount > 0 ? `Group offer ${discount}% off for 4+` : '',
                      earlyBirdDiscount > 0 ? `Early booking ${earlyBirdDiscount}% off` : '',
                    ].filter(Boolean).join(' · ')}
                  </p>
                )}

                <div className="mt-1.5 flex items-stretch gap-1">
                  {travel4lifeSocialLinks.map(({ label, imageHandle, platform, href }) => (
                    <a
                      key={platform}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Travel4life ${label}`}
                      className="flex min-h-10 min-w-0 flex-1 flex-col items-center justify-center rounded-lg border border-[#e0e7e5] bg-white px-1 py-1 text-[#334047]"
                    >
                      <span className="inline-flex items-center gap-1 text-[8px] font-bold leading-none">
                        <SocialIcon platform={platform} className="h-3 w-3 shrink-0" />
                        {label === 'Google Reviews' ? 'Google' : label}
                      </span>
                      <span className="mt-1 max-w-full break-all text-center text-[7px] font-semibold leading-none text-[#68777d]">
                        {imageHandle}
                      </span>
                    </a>
                  ))}
                </div>

                <div className="mt-1 flex items-center justify-between gap-2 text-[8px] font-semibold text-[#68777d]">
                  <span>travel4life.net</span>
                  <span className="truncate text-right">Dates &amp; availability on inquiry</span>
                </div>
                {resolvedImage.credit && (
                  <p className="mt-0.5 line-clamp-1 text-[7px] text-[#68777d]">
                    Photo: {resolvedImage.credit.artist} · {resolvedImage.credit.license}
                  </p>
                )}
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-gray-500">Portrait 4:5 · optimized for WhatsApp chats and social sharing</p>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-orange-100 bg-orange-50 p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4028]" aria-hidden="true" />
              <div>
                <h4 className="font-bold text-gray-900">A quick, share-ready trip offer</h4>
                <p className="mt-1 text-sm leading-6 text-gray-700">
                  The card includes the tour photo, destination, dates, duration, listed price and any actual discounts on this tour.
                  The review score is Travel4life-wide. Confirm tour price and availability before booking.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" aria-label="Travel4life social and review links">
            {travel4lifeSocialLinks.map(({ label, platform, href }) => (
              <a
                key={platform}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14776f] focus-visible:ring-offset-2"
              >
                <SocialIcon platform={platform} className="h-3.5 w-3.5 shrink-0" />
                {label}
              </a>
            ))}
          </div>
          <p className="text-xs leading-5 text-gray-500">
            Social icons on the downloaded image are visual; these links remain clickable here.
          </p>

          <button
            type="button"
            onClick={handleShareImage}
            disabled={isWorking}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ff4028] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#e93522] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7654] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            {isWorking ? 'Preparing your card…' : 'Share tour image'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isWorking}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download tour image
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => shareTrip(trip.id, 'whatsapp')}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#b7e5cd] bg-[#effaf4] px-4 py-3 text-sm font-semibold text-[#146c43] transition hover:bg-[#e2f5eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#198754] focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Share trip details on WhatsApp
          </a>

          <p aria-live="polite" className={`min-h-10 text-sm ${feedback ? 'text-gray-700' : 'text-gray-500'}`}>
            {feedback || 'On supported devices, choose WhatsApp or another app from the share menu. Otherwise download and attach the image.'}
          </p>
        </div>
      </div>
    </Modal>
  );
};
