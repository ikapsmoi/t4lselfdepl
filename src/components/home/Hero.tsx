import React, { useState, useEffect, memo, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Camera, CalendarDays, Star } from 'lucide-react';
import { SearchBar } from '../search/SearchBar';
import type { SearchFilters, Trip } from '../../types';

interface HeroProps {
  trips: Trip[];
  tripsLoading: boolean;
  searchTrips: (filters: SearchFilters) => void;
}

const Hero: React.FC<HeroProps> = memo(({ trips, tripsLoading, searchTrips }) => {
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [loadedBackgrounds, setLoadedBackgrounds] = useState(() => new Set([0]));
  const [isVideoUnavailable, setIsVideoUnavailable] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const [isTextVisible, setIsTextVisible] = useState(true);

  const heroHeadlines = [
    'Festival FOMO? We’ve Got You.',
    'Weekend Escapes from ₹9,000',
    'Cash, Cards or Bank. We’ve Got You.',
    'Travel with Group? We’ve Got You.',
    'Weddings & Corp Events Under ₹7L'
  ];
  const activeHeadline = heroHeadlines[currentBgIndex];
  const headlineWords = activeHeadline.split(' ');

  const heroBackgrounds = React.useMemo(() => [
    {
      url: '/optimized/hero-beach.webp',
      title: 'A group relaxing by the sea',
      vibe: 'Beach trip'
    },
    {
      url: '/optimized/hero-mountain.webp',
      title: 'Travellers exploring the mountains',
      vibe: 'Mountain trip'
    },
    {
      url: '/optimized/hero-city.webp',
      title: 'A group discovering a new city',
      vibe: 'City trip'
    },
    {
      url: 'https://images.pexels.com/photos/34030625/pexels-photo-34030625.jpeg?auto=compress&cs=tinysrgb&w=1440&h=960&q=78&fm=webp',
      title: 'Travellers experiencing local culture',
      vibe: 'Cultural trip'
    },
    {
      url: '/optimized/hero-wildlife.webp',
      title: 'Travellers spotting wildlife',
      vibe: 'Wildlife trip'
    }
  ], []);
  const heroVideoUrl = import.meta.env.VITE_HERO_VIDEO_URL;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextIndex = (currentBgIndex + 1) % heroBackgrounds.length;

      if (loadedBackgrounds.has(nextIndex)) {
        setCurrentBgIndex(nextIndex);
        setIsTextVisible(false);
        window.setTimeout(() => setIsTextVisible(true), 300);
        return;
      }

      const image = new Image();
      const revealNextBackground = () => {
        setLoadedBackgrounds((loaded) => new Set(loaded).add(nextIndex));
        setCurrentBgIndex(nextIndex);
        setIsTextVisible(false);
        window.setTimeout(() => setIsTextVisible(true), 300);
      };
      image.onload = revealNextBackground;
      image.onerror = revealNextBackground;
      image.src = heroBackgrounds[nextIndex].url;
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [currentBgIndex, heroBackgrounds, loadedBackgrounds]);

  return (
    <> {/* This fragment is necessary to return multiple elements */}
      <section ref={heroRef} className="hero-section bg-gray-950 max-lg:min-h-[44svh] max-lg:items-start max-lg:overflow-visible max-lg:pb-10 max-lg:pt-14 lg:justify-start">
        {/* New Users Ticker */}

        {/* Dynamic Background Slideshow */}
        <div className="absolute inset-0 overflow-hidden max-lg:!inset-0 lg:left-1/2">
          {(!heroVideoUrl || isVideoUnavailable || reduceMotion) && heroBackgrounds.map((bg, index) => (
            <div
              key={index}
              className={`absolute inset-0 transition-all duration-1000 ${
                index === currentBgIndex
                  ? 'opacity-100 scale-100'
                  : 'opacity-0 scale-105'
              }`}
            >
              <img
                src={loadedBackgrounds.has(index) ? bg.url : undefined}
                alt={`${bg.title} - ${bg.vibe}`}
                className="w-full h-full object-cover"
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                decoding="async"
              />
            </div>
          ))}
          {heroVideoUrl && !isVideoUnavailable && !reduceMotion && (
            <video
              className="absolute inset-0 h-full w-full object-cover"
              src={heroVideoUrl}
              poster={heroBackgrounds[0].url}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
              onError={() => {
                console.error('The configured homepage hero video could not be loaded.');
                setIsVideoUnavailable(true);
              }}
            />
          )}

          {/* Premium cinematic overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/60 lg:bg-gradient-to-l lg:from-transparent lg:via-black/25 lg:to-gray-950" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/10 lg:from-transparent lg:via-transparent lg:to-black/10" />
          <div className="hero-color-wash absolute inset-0" aria-hidden="true" />

          {/* Background Indicator Dots */}
          <div className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 space-x-2 transform max-sm:hidden lg:left-[80%]">
            {heroBackgrounds.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setLoadedBackgrounds((loaded) => new Set(loaded).add(index));
                  setCurrentBgIndex(index);
                }}
                aria-label={`View ${heroBackgrounds[index].title} background`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full"
                aria-current={index === currentBgIndex ? 'true' : undefined}
              >
                <span className={`block h-2 w-2 rounded-full bg-white/50 transition-transform duration-300 ${
                  index === currentBgIndex
                    ? 'scale-x-[4] bg-white'
                    : 'hover:bg-white/80'
                }`} />
              </button>
            ))}
          </div>
        </div>

        <div className="hero-content lg:mx-auto lg:max-w-7xl lg:px-8 lg:text-left">
            <div className="relative z-10 mx-auto max-w-4xl animate-fade-in text-center text-white lg:ml-0 lg:mr-auto lg:w-3/5 lg:max-w-none lg:text-left">
              <h1
                className={`hero-headline mb-3 text-[32px] font-display font-extrabold leading-[1.08] tracking-tight text-white transition-opacity duration-300 sm:text-5xl md:text-6xl lg:mb-5 lg:text-7xl ${
                  isTextVisible ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {headlineWords.map((word, wordIndex) => {
                  return (
                    <span
                      key={`${currentBgIndex}-${wordIndex}`}
                      className="hero-headline__word"
                    >
                      {word}
                    </span>
                  );
                })}
              </h1>
              {/* Floating glass search card */}
              <div className="mx-auto max-w-2xl lg:mx-0">
                <div className="flex flex-row items-center justify-center gap-2 lg:justify-start">
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('top-rated-adventures')?.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth' });
                    }}
                    className="flex min-h-11 w-fit items-center justify-center rounded-xl border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:bg-white/20 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 sm:min-h-12"
                  >
                    Explore trips
                  </button>
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event('triggerSignup'))}
                    className="flex min-h-11 w-fit items-center justify-center rounded-xl border border-white/30 bg-white px-5 text-sm font-semibold text-gray-900 shadow-sm transition-all duration-200 hover:bg-white/90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 sm:min-h-12"
                  >
                    Sign up
                  </button>
                </div>
                  <a
                    href="/tomorrowland/"
                    className="mx-auto mt-2 inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 transition-colors hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 lg:mx-0"
                  >
                    Planning Tomorrowland travel?
                  </a>
                  <div className="mx-auto mt-1 flex max-w-2xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-2 text-[10px] font-semibold text-white/90 sm:text-xs lg:mx-0 lg:justify-start lg:px-0">
                    <a
                      href="#reviews"
                      aria-label="Read our 4.7 out of 5 customer reviews"
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
                      <span>4.7/5 customer rating</span>
                    </a>
                    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 backdrop-blur-sm">
                      <CalendarDays className="h-3.5 w-3.5 text-teal-200" aria-hidden="true" />
                      <span>13 years being festive</span>
                    </span>
                    <a
                      href="#traveler-stories"
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Camera className="h-3.5 w-3.5 text-teal-200" aria-hidden="true" />
                      <span>Real traveler stories</span>
                    </a>
                  </div>
              </div>
            </div>
        </div>
      </section>

      <div className="relative z-30 mx-auto -mt-12 mb-8 w-full max-w-2xl px-4 lg:-mt-32 lg:max-w-7xl lg:px-8">
        <div className="overflow-visible rounded-2xl border border-white/30 bg-white/95 shadow-xl backdrop-blur-xl lg:w-3/5">
          <SearchBar trips={trips} tripsLoading={tripsLoading} onSearch={searchTrips} className="" navigateOnFilter={true} compactOnMobile />
        </div>
      </div>
    </>
  );
});

Hero.displayName = 'Hero';

export default Hero;
