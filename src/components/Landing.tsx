'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Code,
  Copy,
  Heart,
  Layers,
  MessageCircle,
  Play,
  PlusCircle,
  Quote,
  Send,
  Share2,
  Star,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { ThemeToggle } from './ThemeToggle';
import { LanguageToggle } from './LanguageToggle';
import { EditorPreview, JoinPreview, KeyTile, PodiumPreview, ScreenPreview } from './LandingPreviews';
import { API_BASE_URL, DEMO_SESSION_TITLE, SITE_URL, apiFetch } from '../config';

interface LandingProps {
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

interface Testimonial {
  id: string;
  name: string;
  role: string;
  message: string;
  rating: number;
}

const GITHUB_URL = 'https://github.com/jutionck/livepoll';
const TESTIMONIALS_SHOWN = 6;
const TESTIMONIALS_SHOWN_MOBILE = 3;

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-white';
const primaryColors =
  'bg-slate-900 dark:bg-slate-100 hover:bg-slate-700 dark:hover:bg-slate-300 text-white dark:text-slate-900 transition-colors';
const btnPrimary = `inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg text-sm font-semibold ${primaryColors} ${focusRing}`;
const btnSecondary = `inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white transition-colors disabled:opacity-60 ${focusRing}`;
const container = 'max-w-6xl mx-auto w-full px-4 sm:px-6';
const card = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl';
const secondaryText = 'text-slate-600 dark:text-slate-400';

const LinkedinIcon: React.FC<{ size: number; className?: string }> = ({ size, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.114 20.452H3.558V9h3.556v11.452z" />
  </svg>
);

const SectionHeading: React.FC<{ title: string; subtitle: string; className?: string }> = ({
  title,
  subtitle,
  className = '',
}) => (
  <div className={className}>
    <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h2>
    <p className={`mt-2 text-base ${secondaryText}`}>{subtitle}</p>
  </div>
);

// Heading on the left, content on the right. Stacks on small screens.
const SplitSection: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <section className="border-t border-slate-200 dark:border-slate-800 py-12 lg:py-20">
    <div className={`${container} grid lg:grid-cols-12 gap-8`}>
      <SectionHeading title={title} subtitle={subtitle} className="lg:col-span-4" />
      <div className="lg:col-span-8 min-w-0">{children}</div>
    </div>
  </section>
);

const TestimonialCard: React.FC<{ item: Testimonial; ratingLabel: string; className: string }> = ({
  item,
  ratingLabel,
  className,
}) => (
  <figure className={`${card} p-5 sm:p-6 flex-col ${className}`}>
    <div role="img" aria-label={ratingLabel} className="flex gap-1 mb-4">
      {Array.from({ length: item.rating }).map((_, i) => (
        <Star key={i} size={16} strokeWidth={1.5} className="fill-amber-400 text-amber-400" />
      ))}
    </div>
    <blockquote className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 mb-6">{item.message}</blockquote>
    <figcaption className="mt-auto">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.name}</p>
      {item.role && <p className={`text-xs mt-1 ${secondaryText}`}>{item.role}</p>}
    </figcaption>
  </figure>
);

export const Landing: React.FC<LandingProps> = ({ navigate, theme, toggleTheme }) => {
  const t = useTranslations('landing');
  const tn = useTranslations('nav');
  const locale = useLocale();
  const siteUrl = `${SITE_URL}/${locale}`;
  const numberFormat = new Intl.NumberFormat(locale);

  const [code, setCode] = useState('');
  const [stats, setStats] = useState<{ sessions: number; votes: number } | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [stars, setStars] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [showShareMore, setShowShareMore] = useState(false);
  const [showAllTestimonials, setShowAllTestimonials] = useState(false);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    apiFetch(`${API_BASE_URL}/testimonials`)
      .then((r) => r.json())
      .then((d) => {
        if (d.testimonials) setTestimonials(d.testimonials);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch('https://api.github.com/repos/jutionck/livepoll')
      .then((r) => r.json())
      .then((d) => {
        if (d.stargazers_count !== undefined) setStars(d.stargazers_count);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    apiFetch(`${API_BASE_URL}/stats`)
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch(() => {});
  }, []);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      navigate(`/join/${code.trim().toUpperCase()}`);
    }
  };

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(siteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDemo = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    try {
      const res = await apiFetch(`${API_BASE_URL}/create-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: DEMO_SESSION_TITLE,
          questions: [
            {
              type: 'multiple_choice',
              title: t('demoQuestion'),
              options: t.raw('demoOptions') as string[],
              timer: null,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      // On a computer, show the presenter screen so the visitor can scan it with
      // their own phone. On a phone, go straight to voting.
      const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
      navigate(isDesktop ? `/present/${data.code}` : `/join/${data.code}`);
    } catch {
      alert(t('ctaDemoError'));
    } finally {
      setDemoLoading(false);
    }
  };

  const steps = [
    { title: t('step1Title'), desc: t('step1Desc'), Preview: EditorPreview },
    { title: t('step2Title'), desc: t('step2Desc'), Preview: JoinPreview },
    { title: t('step3Title'), desc: t('step3Desc'), Preview: PodiumPreview },
  ];
  const featureGroups = t.raw('featureGroups') as { title: string; items: { title: string; desc: string }[] }[];
  const compareRows = t.raw('compareRows') as { label: string; we: string; them: string }[];
  const faqItems = t.raw('faqItems') as { q: string; a: string }[];
  const visibleTestimonials = showAllTestimonials ? testimonials : testimonials.slice(0, TESTIMONIALS_SHOWN);

  const shareLinks = [
    {
      label: t('shareTelegram'),
      href: `https://t.me/share/url?url=${encodeURIComponent(siteUrl)}&text=LivePoll`,
      icon: <Send size={16} strokeWidth={1.5} />,
    },
    {
      label: t('shareLinkedin'),
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(siteUrl)}`,
      icon: <LinkedinIcon size={16} />,
    },
    {
      label: t('shareX'),
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent('LivePoll — Real-time interactive polling')}&url=${encodeURIComponent(siteUrl)}`,
      icon: <Share2 size={16} strokeWidth={1.5} />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans selection:bg-slate-200 dark:selection:bg-slate-700">
      {/* Navbar */}
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
        <div className={`${container} h-16 flex items-center justify-between gap-2`}>
          <div className="flex items-center gap-2 min-w-0 text-slate-900 dark:text-white">
            <Layers size={20} className="shrink-0" />
            <span className="text-base font-semibold truncate">{tn('brand')}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`hidden sm:inline-flex items-center gap-2 h-9 px-2 rounded-lg text-sm font-medium tabular-nums ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors ${focusRing}`}
              aria-label={stars !== null ? `GitHub, ${stars} stars` : 'GitHub'}
            >
              <Star size={16} strokeWidth={1.5} />
              GitHub{stars !== null ? ` ${stars}` : ''}
            </a>
            <LanguageToggle />
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
            <button
              onClick={() => navigate('/host/new')}
              className={`inline-flex items-center gap-2 h-9 px-3 sm:px-4 rounded-lg text-sm font-semibold ${primaryColors} ${focusRing}`}
              aria-label={tn('createPoll')}
            >
              <PlusCircle size={16} strokeWidth={1.5} />
              <span className="hidden sm:inline">{tn('createPoll')}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="py-10 sm:py-12 lg:py-20">
        <div className={`${container} grid lg:grid-cols-12 gap-10 lg:gap-12 items-center`}>
          <div className="lg:col-span-5 min-w-0">
            <h1 className="text-4xl xl:text-[44px] font-semibold tracking-tight leading-[1.1] text-balance text-slate-900 dark:text-white">
              {t('headline')}
            </h1>
            <p className={`mt-5 text-base sm:text-lg leading-relaxed ${secondaryText}`}>{t('subheadline')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => navigate('/host/new')} className={btnPrimary}>
                {t('ctaPrimary')}
              </button>
              <button onClick={handleDemo} disabled={demoLoading} className={btnSecondary}>
                <Play size={16} strokeWidth={1.5} />
                {demoLoading ? t('ctaDemoLoading') : t('ctaDemo')}
              </button>
            </div>

            <form onSubmit={handleJoin} className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
              <label htmlFor="join-code" className="block text-sm font-medium text-slate-900 dark:text-white mb-3">
                {t('joinTitle')}
              </label>
              <div className="flex gap-3">
                <input
                  id="join-code"
                  type="text"
                  placeholder={t('joinPlaceholder')}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={8}
                  required
                  className={`flex-1 min-w-0 h-11 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base font-semibold uppercase placeholder:normal-case placeholder:font-normal placeholder:text-slate-500 text-slate-900 dark:text-white ${focusRing}`}
                />
                <button type="submit" className={`${btnSecondary} shrink-0`}>
                  {t('joinButton')}
                  <ArrowRight size={16} strokeWidth={1.5} />
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-7 min-w-0">
            <ScreenPreview />
          </div>
        </div>
      </section>

      {/* Stats */}
      {stats && (stats.sessions > 0 || stats.votes > 0) && (
        <section className="border-t border-slate-200 dark:border-slate-800 py-6">
          <div className={`${container} flex flex-wrap gap-x-8 gap-y-2 text-sm ${secondaryText}`}>
            {[
              { value: stats.sessions, label: t('statsSessions') },
              { value: stats.votes, label: t('statsVotes') },
            ]
              .filter((s) => s.value > 0)
              .map((s) => (
                <p key={s.label}>
                  <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {numberFormat.format(s.value)}
                  </span>{' '}
                  {s.label}
                </p>
              ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section id="how-it-works" className="border-t border-slate-200 dark:border-slate-800 py-12 lg:py-20">
        <div className={container}>
          <SectionHeading title={t('howItWorksTitle')} subtitle={t('howItWorksSubtitle')} className="mb-8 lg:mb-10" />
          <ol className="grid md:grid-cols-3 gap-8 md:gap-6">
            {steps.map(({ title, desc, Preview }, i) => (
              <li key={title} className="min-w-0">
                <Preview />
                <div className="mt-5 flex gap-3">
                  <KeyTile>{i + 1}</KeyTile>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
                    <p className={`mt-1 text-sm leading-relaxed ${secondaryText}`}>{desc}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-12 lg:py-20"
      >
        <div className={container}>
          <SectionHeading title={t('whyTitle')} subtitle={t('whySubtitle')} className="mb-8 lg:mb-10" />
          <div className="grid md:grid-cols-3 gap-8">
            {featureGroups.map((group) => (
              <div key={group.title}>
                <h3 className={`text-sm font-medium pb-4 ${secondaryText}`}>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.title} className="border-t border-slate-200 dark:border-slate-800 py-4">
                      <p className="text-base font-semibold text-slate-900 dark:text-white">{item.title}</p>
                      <p className={`mt-1 text-sm leading-relaxed ${secondaryText}`}>{item.desc}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video demo */}
      <SplitSection title={t('videoTitle')} subtitle={t('videoSubtitle')}>
        <div className="aspect-video rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
          <iframe
            className="w-full h-full"
            src="https://www.youtube.com/embed/4pAcFzw8B6w"
            title={t('videoTitle')}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      </SplitSection>

      {/* Comparison */}
      <SplitSection title={t('compareTitle')} subtitle={t('compareSubtitle')}>
        <div className={`${card} overflow-hidden`}>
          <table className="w-full text-left text-sm table-fixed">
            <thead>
              <tr className={secondaryText}>
                <th scope="col" className="w-[28%] px-4 sm:px-6 py-4 font-medium">
                  {t('compareFeature')}
                </th>
                <th scope="col" className="px-4 sm:px-6 py-4 font-semibold text-slate-900 dark:text-white">
                  {t('compareWe')}
                </th>
                <th scope="col" className="px-4 sm:px-6 py-4 font-medium">
                  {t('compareThem')}
                </th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((row) => (
                <tr key={row.label} className="border-t border-slate-200 dark:border-slate-800 align-top">
                  <th scope="row" className={`px-4 sm:px-6 py-4 font-medium ${secondaryText}`}>
                    {row.label}
                  </th>
                  <td className="px-4 sm:px-6 py-4 font-semibold text-slate-900 dark:text-white">{row.we}</td>
                  <td className={`px-4 sm:px-6 py-4 ${secondaryText}`}>{row.them}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SplitSection>

      {/* FAQ */}
      <SplitSection title={t('faqTitle')} subtitle={t('faqSubtitle')}>
        <div className="border-b border-slate-200 dark:border-slate-800">
          {faqItems.map((item) => (
            <details key={item.q} className="group border-t border-slate-200 dark:border-slate-800">
              <summary
                className={`flex items-center justify-between gap-4 py-4 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden text-base font-medium text-slate-900 dark:text-white ${focusRing}`}
              >
                {item.q}
                <ChevronDown
                  size={18}
                  strokeWidth={1.5}
                  className="text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150 group-open:rotate-180"
                />
              </summary>
              <p className={`pb-5 pr-8 text-sm leading-relaxed ${secondaryText}`}>{item.a}</p>
            </details>
          ))}
        </div>
      </SplitSection>

      {/* Share */}
      <SplitSection title={t('shareTitle')} subtitle={t('shareDesc')}>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`https://wa.me/?text=${encodeURIComponent('LivePoll — ' + siteUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={btnSecondary}
          >
            <MessageCircle size={16} strokeWidth={1.5} />
            {t('shareWhatsapp')}
          </a>
          <button type="button" onClick={handleCopyShareLink} className={btnSecondary}>
            {copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
            {copied ? t('shareCopied') : t('shareCopyLink')}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowShareMore((v) => !v)}
              aria-expanded={showShareMore}
              className={btnSecondary}
            >
              {t('shareMore')}
              <ChevronDown
                size={16}
                strokeWidth={1.5}
                className={`transition-transform duration-150 ${showShareMore ? 'rotate-180' : ''}`}
              />
            </button>

            {showShareMore && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowShareMore(false)} />
                <div className="absolute z-20 top-full mt-2 left-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.06)] p-1 min-w-48 animate-fade-in">
                  {shareLinks.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowShareMore(false)}
                      className="flex items-center gap-2 px-3 h-10 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-900 dark:text-white transition-colors"
                    >
                      {link.icon}
                      {link.label}
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </SplitSection>

      {/* Testimonials */}
      <section className="border-t border-slate-200 dark:border-slate-800 py-12 lg:py-20">
        <div className={container}>
          <SectionHeading title={t('testimonialTitle')} subtitle={t('testimonialSubtitle')} className="mb-8 lg:mb-10" />
          {testimonials.length === 0 ? (
            <div className={`${card} p-10 text-center`}>
              <Quote size={24} strokeWidth={1.5} className="text-slate-400 mx-auto mb-4" />
              <p className={`text-sm ${secondaryText}`}>{t('testimonialPlaceholder')}</p>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleTestimonials.map((item, i) => (
                  <TestimonialCard
                    key={item.id}
                    item={item}
                    ratingLabel={t('testimonialRating', { n: item.rating })}
                    // Phones start with fewer cards so the page stays short
                    className={!showAllTestimonials && i >= TESTIMONIALS_SHOWN_MOBILE ? 'hidden sm:flex' : 'flex'}
                  />
                ))}
              </div>
              {testimonials.length > TESTIMONIALS_SHOWN_MOBILE && (
                <button
                  type="button"
                  onClick={() => setShowAllTestimonials((v) => !v)}
                  aria-expanded={showAllTestimonials}
                  className={`${btnSecondary} mt-6 ${testimonials.length > TESTIMONIALS_SHOWN ? '' : 'sm:hidden'}`}
                >
                  {showAllTestimonials ? t('testimonialLess') : t('testimonialMore', { n: testimonials.length })}
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Closing call to action */}
      <section className="bg-slate-900 border-t border-slate-800 py-12 lg:py-20">
        <div className={`${container} flex flex-col md:flex-row md:items-center justify-between gap-8`}>
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">{t('ctaTitle')}</h2>
            <p className="mt-2 text-base leading-relaxed text-slate-400">{t('ctaDesc')}</p>
          </div>
          <button
            onClick={() => navigate('/host/new')}
            className="inline-flex items-center justify-center self-start md:self-auto h-11 px-5 rounded-lg text-sm font-semibold bg-white hover:bg-slate-200 text-slate-900 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t('ctaButton')}
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8">
        <div className={`${container} flex flex-col gap-6 text-sm`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <Layers size={16} />
              LivePoll
            </div>
            <LanguageToggle />
          </div>
          <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${secondaryText}`}>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <Code size={16} strokeWidth={1.5} />
              {t('footerOpenSource')}
            </a>
            <a
              href="https://saweria.co/jutionck"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <Heart size={16} strokeWidth={1.5} />
              {t('footerSupport')}
            </a>
            <span className="sm:ml-auto">&copy; {new Date().getFullYear()} LivePoll</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
