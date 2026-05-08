import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';

/* ─────────────────────────── Types ─────────────────────────── */
type ItemStatus = 'pass' | 'warn' | 'fail' | 'unchecked';

interface ChecklistItem {
  id: string;
  label: string;
  status: ItemStatus;
  weight: number;
  recommendation: string;
  codeExample: string;
}

interface Category {
  id: string;
  name: string;
  icon: React.ReactNode;
  items: ChecklistItem[];
}

interface SavedAudit {
  id: string;
  url: string;
  date: string;
  score: number;
  grade: string;
  categories: { name: string; score: number; max: number }[];
}

/* ─────────────────────── Default Data ──────────────────────── */
function createDefaultCategories(): Category[] {
  return [
    {
      id: 'title-meta',
      name: 'Title & Meta',
      icon: <TagIcon />,
      items: [
        { id: 'tm-1', label: 'Title tag exists', status: 'unchecked', weight: 5, recommendation: 'Every page needs a unique <title> tag. Search engines use it as the clickable headline in results.', codeExample: '<title>Your Page Title — Brand Name</title>' },
        { id: 'tm-2', label: 'Title is 50-60 characters', status: 'unchecked', weight: 3, recommendation: 'Titles longer than 60 characters get truncated in search results. Aim for 50-60 characters to display fully.', codeExample: '<title>Best SEO Audit Tool | Free On-Page Checker</title>\n<!-- 49 characters — within optimal range -->' },
        { id: 'tm-3', label: 'Meta description exists', status: 'unchecked', weight: 5, recommendation: 'Meta descriptions appear below the title in search results. Without one, Google auto-generates a snippet that may not represent your page well.', codeExample: '<meta name="description" content="Free on-page SEO audit tool. Check title tags, meta descriptions, headings, and more. Get actionable recommendations." />' },
        { id: 'tm-4', label: 'Meta description is 150-160 characters', status: 'unchecked', weight: 3, recommendation: 'Descriptions over 160 characters get cut off in SERPs. Under 150 may look sparse. Hit the sweet spot for maximum visibility.', codeExample: '<meta name="description" content="Analyze your webpage SEO with our free audit tool. Check 27 critical on-page factors, get a score out of 100, and receive actionable fix recommendations." />' },
        { id: 'tm-5', label: 'Canonical URL is set', status: 'unchecked', weight: 4, recommendation: 'A canonical tag tells search engines which version of a URL is the "official" one, preventing duplicate content issues.', codeExample: '<link rel="canonical" href="https://example.com/page" />' },
        { id: 'tm-6', label: 'No duplicate title tags', status: 'unchecked', weight: 3, recommendation: 'Each page on your site should have a unique title. Duplicate titles confuse search engines about which page to rank.', codeExample: '<!-- Page A -->\n<title>Home — Brand</title>\n\n<!-- Page B -->\n<title>About Us — Brand</title>' },
      ],
    },
    {
      id: 'headings',
      name: 'Headings',
      icon: <HeadingIcon />,
      items: [
        { id: 'h-1', label: 'Single H1 tag on page', status: 'unchecked', weight: 5, recommendation: 'Each page should have exactly one H1 tag. Multiple H1s dilute the primary topic signal for search engines.', codeExample: '<h1>Your Main Page Title</h1>\n<!-- Only one per page -->' },
        { id: 'h-2', label: 'H1 contains target keyword', status: 'unchecked', weight: 4, recommendation: 'Include your primary keyword naturally in the H1. This is one of the strongest on-page ranking signals.', codeExample: '<h1>Free SEO Audit Tool for On-Page Analysis</h1>\n<!-- Target keyword: "SEO Audit Tool" -->' },
        { id: 'h-3', label: 'Proper heading hierarchy (H1 > H2 > H3)', status: 'unchecked', weight: 3, recommendation: 'Headings should follow a logical hierarchy. An H3 should be nested under an H2, which should be under H1. This helps screen readers and crawlers understand content structure.', codeExample: '<h1>Main Topic</h1>\n  <h2>Subtopic A</h2>\n    <h3>Detail under A</h3>\n  <h2>Subtopic B</h2>' },
        { id: 'h-4', label: 'Headings are descriptive', status: 'unchecked', weight: 2, recommendation: 'Avoid vague headings like "More Info" or "Section 2". Descriptive headings improve both SEO and accessibility.', codeExample: '<!-- Bad -->\n<h2>Read More</h2>\n\n<!-- Good -->\n<h2>How to Improve Your Page Speed</h2>' },
        { id: 'h-5', label: 'No skipped heading levels', status: 'unchecked', weight: 2, recommendation: 'Jumping from H1 to H4 (skipping H2 and H3) breaks the document outline. Search engines and assistive technology rely on sequential heading levels.', codeExample: '<!-- Bad: H1 → H4 -->\n<h1>Title</h1>\n<h4>Subsection</h4>\n\n<!-- Good: H1 → H2 → H3 -->\n<h1>Title</h1>\n<h2>Section</h2>\n<h3>Subsection</h3>' },
      ],
    },
    {
      id: 'content',
      name: 'Content',
      icon: <ContentIcon />,
      items: [
        { id: 'c-1', label: 'Target keyword in first 100 words', status: 'unchecked', weight: 4, recommendation: 'Search engines give more weight to keywords that appear early in the content. Place your target keyword within the first 100 words naturally.', codeExample: '<p>This free <strong>SEO audit tool</strong> helps\nyou analyze on-page factors that affect your\nsearch engine rankings...</p>' },
        { id: 'c-2', label: 'Keyword density 1-3%', status: 'unchecked', weight: 3, recommendation: 'Keyword stuffing hurts rankings. Aim for 1-3% density — roughly 1-3 uses per 100 words. Use synonyms and related terms for natural language.', codeExample: '<!-- For a 500-word article targeting "SEO audit" -->\n<!-- Use "SEO audit" 5-15 times naturally -->\n<!-- Also use: "site analysis", "page checker",\n     "search optimization review" -->' },
        { id: 'c-3', label: 'Content length 300+ words', status: 'unchecked', weight: 4, recommendation: 'Pages with thin content (under 300 words) rarely rank well. Longer content signals depth and authority to search engines.', codeExample: '<!-- Minimum: 300 words -->\n<!-- Recommended: 1000-2000+ words for\n     competitive keywords -->\n<!-- Use tools like Word Counter to check -->' },
        { id: 'c-4', label: 'Internal links present', status: 'unchecked', weight: 4, recommendation: 'Internal links help search engines discover and understand your site structure. They also distribute page authority across your site.', codeExample: '<a href="/related-page">Learn more about\non-page SEO</a>\n\n<!-- Link to 2-5 relevant internal pages -->' },
        { id: 'c-5', label: 'External links present', status: 'unchecked', weight: 2, recommendation: 'Linking to authoritative external sources signals trust and provides context for your content.', codeExample: '<a href="https://developers.google.com/search"\n   rel="noopener" target="_blank">\n  Google Search documentation\n</a>' },
        { id: 'c-6', label: 'All images have alt text', status: 'unchecked', weight: 4, recommendation: 'Alt text is critical for accessibility and image SEO. Describe the image content and include keywords where natural.', codeExample: '<!-- Bad -->\n<img src="chart.png" />\n\n<!-- Good -->\n<img src="chart.png"\n     alt="SEO score comparison chart showing\n          improvement over 3 months" />' },
      ],
    },
    {
      id: 'technical',
      name: 'Technical',
      icon: <TechnicalIcon />,
      items: [
        { id: 't-1', label: 'Mobile responsive', status: 'unchecked', weight: 5, recommendation: 'Google uses mobile-first indexing. If your page is not mobile-friendly, it will rank poorly. Use responsive design and test on multiple screen sizes.', codeExample: '<meta name="viewport"\n      content="width=device-width,\n             initial-scale=1" />\n\n/* CSS: Use responsive utilities */\n@media (max-width: 768px) { ... }' },
        { id: 't-2', label: 'Page loads under 3 seconds', status: 'unchecked', weight: 5, recommendation: 'Page speed is a confirmed ranking factor. Pages loading over 3 seconds see significantly higher bounce rates. Optimize images, minimize JS, and use caching.', codeExample: '<!-- Lazy load images -->\n<img loading="lazy" src="photo.jpg"\n     alt="..." />\n\n<!-- Preload critical resources -->\n<link rel="preload" href="font.woff2"\n      as="font" crossorigin />' },
        { id: 't-3', label: 'HTTPS enabled', status: 'unchecked', weight: 5, recommendation: 'HTTPS is a ranking signal. Sites without SSL are marked "Not Secure" in browsers, destroying user trust.', codeExample: '<!-- Redirect HTTP → HTTPS in .htaccess -->\nRewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]' },
        { id: 't-4', label: 'Structured data / schema markup', status: 'unchecked', weight: 3, recommendation: 'Schema.org markup enables rich snippets in search results (stars, FAQs, breadcrumbs). This dramatically improves click-through rates.', codeExample: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebPage",\n  "name": "SEO Audit Tool",\n  "description": "Free on-page SEO checker"\n}\n</script>' },
        { id: 't-5', label: 'sitemap.xml exists', status: 'unchecked', weight: 3, recommendation: 'A sitemap helps search engines find and crawl all your pages. Submit it via Google Search Console for faster indexing.', codeExample: '<!-- /sitemap.xml -->\n<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/...\n  sitemap09">\n  <url>\n    <loc>https://example.com/</loc>\n    <lastmod>2024-01-15</lastmod>\n  </url>\n</urlset>' },
        { id: 't-6', label: 'robots.txt configured', status: 'unchecked', weight: 3, recommendation: 'robots.txt controls which pages search engines can crawl. A misconfigured file can accidentally block your entire site from indexing.', codeExample: '# /robots.txt\nUser-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: https://example.com/sitemap.xml' },
      ],
    },
    {
      id: 'social',
      name: 'Social & Sharing',
      icon: <SocialIcon />,
      items: [
        { id: 's-1', label: 'Open Graph title set', status: 'unchecked', weight: 3, recommendation: 'OG title controls how your page title appears when shared on Facebook, LinkedIn, and other platforms. Without it, platforms guess — often poorly.', codeExample: '<meta property="og:title"\n      content="Free SEO Audit Tool | Aidxn" />' },
        { id: 's-2', label: 'Open Graph description set', status: 'unchecked', weight: 3, recommendation: 'OG description provides the summary text in social share cards. Craft a compelling description to maximize click-through from social platforms.', codeExample: '<meta property="og:description"\n      content="Check 27 on-page SEO factors\n      and get actionable recommendations." />' },
        { id: 's-3', label: 'Open Graph image set', status: 'unchecked', weight: 4, recommendation: 'Posts with images get dramatically more engagement. OG image should be 1200x630px for optimal display across platforms.', codeExample: '<meta property="og:image"\n      content="https://example.com/og-image.png" />\n<meta property="og:image:width"\n      content="1200" />\n<meta property="og:image:height"\n      content="630" />' },
        { id: 's-4', label: 'Twitter card configured', status: 'unchecked', weight: 2, recommendation: 'Twitter cards enrich how your links appear in tweets. Use "summary_large_image" for maximum visual impact.', codeExample: '<meta name="twitter:card"\n      content="summary_large_image" />\n<meta name="twitter:title"\n      content="Free SEO Audit Tool" />\n<meta name="twitter:description"\n      content="Analyze on-page SEO factors" />\n<meta name="twitter:image"\n      content="https://example.com/card.png" />' },
      ],
    },
  ];
}

/* ─────────────────────── Score Logic ───────────────────────── */
function calculateCategoryScore(items: ChecklistItem[]): { score: number; max: number } {
  let score = 0;
  let max = 0;
  for (const item of items) {
    max += item.weight;
    if (item.status === 'pass') score += item.weight;
    else if (item.status === 'warn') score += item.weight * 0.5;
  }
  return { score, max };
}

function calculateOverallScore(categories: Category[]): number {
  let totalScore = 0;
  let totalMax = 0;
  for (const cat of categories) {
    const { score, max } = calculateCategoryScore(cat.items);
    totalScore += score;
    totalMax += max;
  }
  if (totalMax === 0) return 0;
  return Math.round((totalScore / totalMax) * 100);
}

function getGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function getGradeColor(grade: string): string {
  switch (grade) {
    case 'A': return '#22c55e';
    case 'B': return '#84cc16';
    case 'C': return '#eab308';
    case 'D': return '#f97316';
    default:  return '#ef4444';
  }
}

function getStatusColor(status: ItemStatus): string {
  switch (status) {
    case 'pass': return '#22c55e';
    case 'warn': return '#eab308';
    case 'fail': return '#ef4444';
    default:     return '#525252';
  }
}

function getStatusBg(status: ItemStatus): string {
  switch (status) {
    case 'pass': return 'bg-green-500/10 border-green-500/30';
    case 'warn': return 'bg-yellow-500/10 border-yellow-500/30';
    case 'fail': return 'bg-red-500/10 border-red-500/30';
    default:     return 'bg-neutral-800/50 border-neutral-700/50';
  }
}

function getStatusLabel(status: ItemStatus): string {
  switch (status) {
    case 'pass': return 'Pass';
    case 'warn': return 'Warning';
    case 'fail': return 'Fail';
    default:     return 'Unchecked';
  }
}

/* ────────────────────── Icons (inline SVGs) ─────────────────── */
function TagIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6Z" />
    </svg>
  );
}

function HeadingIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 10.5h.375c.621 0 1.125.504 1.125 1.125v2.25c0 .621-.504 1.125-1.125 1.125H21M4.5 10.5H18V15H4.5v-4.5ZM3.75 18h15A2.25 2.25 0 0 0 21 15.75v-6a2.25 2.25 0 0 0-2.25-2.25h-15A2.25 2.25 0 0 0 1.5 9.75v6A2.25 2.25 0 0 0 3.75 18Z" />
    </svg>
  );
}

function ContentIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
  );
}

function TechnicalIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.049.58.025 1.193-.14 1.743" />
    </svg>
  );
}

function SocialIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
    </svg>
  );
}

function ChevronDown({ open }: { open: boolean }) {
  return (
    <svg className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

function StatusIcon({ status }: { status: ItemStatus }) {
  switch (status) {
    case 'pass': return <span className="text-green-400"><CheckIcon /></span>;
    case 'warn': return <span className="text-yellow-400"><WarnIcon /></span>;
    case 'fail': return <span className="text-red-400"><XIcon /></span>;
    default:     return <span className="text-neutral-600"><MinusIcon /></span>;
  }
}

/* ───────────────── Circular Score Gauge ─────────────────────── */
function ScoreGauge({ score, grade }: { score: number; grade: string }) {
  const color = getGradeColor(grade);
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative mx-auto flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 200 200">
        {/* Background track */}
        <circle cx="100" cy="100" r={radius} fill="none" stroke="#262626" strokeWidth="10" />
        {/* Score arc */}
        <circle
          cx="100" cy="100" r={radius} fill="none"
          stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.4s ease' }}
        />
      </svg>
      {/* Center text */}
      <div className="relative flex flex-col items-center">
        <span className="text-5xl font-bold tabular-nums sm:text-6xl" style={{ color }}>{score}</span>
        <span className="mt-0.5 text-lg font-semibold text-neutral-400">/ 100</span>
        <span
          className="mt-2 rounded-full px-4 py-1 text-sm font-bold"
          style={{ backgroundColor: `${color}15`, color, border: `1px solid ${color}40` }}
        >
          Grade {grade}
        </span>
      </div>
    </div>
  );
}

/* ───────────────── Category Score Bar ───────────────────────── */
function CategoryBar({ name, score, max }: { name: string; score: number; max: number }) {
  const pct = max > 0 ? Math.round((score / max) * 100) : 0;
  const grade = getGrade(pct);
  const color = getGradeColor(grade);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-neutral-300">{name}</span>
        <span className="text-xs font-semibold tabular-nums" style={{ color }}>{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-neutral-800">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

/* ───────────────── Status Toggle Buttons ────────────────────── */
function StatusToggle({ status, onChange }: { status: ItemStatus; onChange: (s: ItemStatus) => void }) {
  const statuses: ItemStatus[] = ['pass', 'warn', 'fail', 'unchecked'];
  return (
    <div className="flex gap-1">
      {statuses.map((s) => {
        const active = status === s;
        let btnClass = 'flex h-7 w-7 items-center justify-center rounded-md border text-xs font-medium transition-all duration-150 ';
        if (active) {
          btnClass += getStatusBg(s) + ' ';
        } else {
          btnClass += 'border-transparent bg-neutral-800/30 text-neutral-600 hover:bg-neutral-800 hover:text-neutral-400 ';
        }
        return (
          <button
            key={s}
            onClick={() => onChange(s)}
            className={btnClass}
            title={getStatusLabel(s)}
            aria-label={`Mark as ${getStatusLabel(s)}`}
          >
            <StatusIcon status={s} />
          </button>
        );
      })}
    </div>
  );
}

/* ───────────────── Checklist Item Row ────────────────────────── */
function ChecklistItemRow({
  item,
  onStatusChange,
}: {
  item: ChecklistItem;
  onStatusChange: (status: ItemStatus) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const showRec = item.status === 'fail' || item.status === 'warn';

  return (
    <div className={`rounded-xl border transition-all duration-200 ${getStatusBg(item.status)}`}>
      <div className="flex items-center gap-3 px-4 py-3">
        <StatusIcon status={item.status} />
        <span className={`flex-1 text-sm ${item.status === 'unchecked' ? 'text-neutral-400' : 'text-neutral-200'}`}>
          {item.label}
        </span>
        <StatusToggle status={item.status} onChange={onStatusChange} />
        {showRec && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition hover:bg-white/5 hover:text-neutral-300"
            aria-label="Show recommendation"
          >
            <ChevronDown open={expanded} />
          </button>
        )}
      </div>
      {showRec && expanded && (
        <div className="border-t border-neutral-700/30 px-4 pb-4 pt-3">
          <p className="text-sm leading-relaxed text-neutral-400">{item.recommendation}</p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-black/40 px-4 py-3 text-xs leading-relaxed text-violet-300">
            <code>{item.codeExample}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

/* ───────────────── Category Section ─────────────────────────── */
function CategorySection({
  category,
  onItemStatusChange,
}: {
  category: Category;
  onItemStatusChange: (itemId: string, status: ItemStatus) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const { score, max } = calculateCategoryScore(category.items);
  const pct = max > 0 ? Math.round((score / max) * 100) : 0;
  const passCount = category.items.filter((i) => i.status === 'pass').length;
  const failCount = category.items.filter((i) => i.status === 'fail').length;
  const warnCount = category.items.filter((i) => i.status === 'warn').length;

  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 overflow-hidden">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/[0.02]"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
          {category.icon}
        </span>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-white">{category.name}</span>
            <span className="text-xs text-neutral-500">{category.items.length} items</span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs">
            {passCount > 0 && <span className="text-green-400">{passCount} pass</span>}
            {warnCount > 0 && <span className="text-yellow-400">{warnCount} warn</span>}
            {failCount > 0 && <span className="text-red-400">{failCount} fail</span>}
            <span className="text-neutral-600">{pct}%</span>
          </div>
        </div>
        <ChevronDown open={!collapsed} />
      </button>
      {!collapsed && (
        <div className="flex flex-col gap-2 px-4 pb-4">
          {category.items.map((item) => (
            <ChecklistItemRow
              key={item.id}
              item={item}
              onStatusChange={(s) => onItemStatusChange(item.id, s)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ────────────────── Quick-Set Buttons ────────────────────────── */
function QuickSetBar({
  onSetAll,
}: {
  onSetAll: (status: ItemStatus) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-neutral-500">Quick set all:</span>
      <button onClick={() => onSetAll('pass')} className="rounded-lg border border-green-500/20 bg-green-500/5 px-3 py-1.5 text-xs font-medium text-green-400 transition hover:bg-green-500/10">All Pass</button>
      <button onClick={() => onSetAll('fail')} className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-xs font-medium text-red-400 transition hover:bg-red-500/10">All Fail</button>
      <button onClick={() => onSetAll('unchecked')} className="rounded-lg border border-neutral-700 bg-neutral-800/50 px-3 py-1.5 text-xs font-medium text-neutral-400 transition hover:bg-neutral-800">Reset All</button>
    </div>
  );
}

/* ────────────────── Saved Audits / Compare ───────────────────── */
function SavedAuditsPanel({
  savedAudits,
  onDelete,
  onClose,
}: {
  savedAudits: SavedAudit[];
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  if (savedAudits.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6 text-center">
        <p className="text-sm text-neutral-500">No saved audits yet. Run an audit and save it to compare scores over time.</p>
        <button onClick={onClose} className="mt-4 text-xs text-violet-400 hover:text-violet-300">Close</button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 overflow-hidden">
      <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3">
        <h3 className="text-sm font-semibold text-white">Saved Audits ({savedAudits.length})</h3>
        <button onClick={onClose} className="text-xs text-neutral-500 hover:text-neutral-300">Close</button>
      </div>
      <div className="divide-y divide-neutral-800/60">
        {savedAudits.map((audit) => {
          const color = getGradeColor(audit.grade);
          return (
            <div key={audit.id} className="flex items-center gap-4 px-5 py-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${color}15`, border: `1px solid ${color}40` }}>
                <span className="text-sm font-bold" style={{ color }}>{audit.score}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium text-neutral-200">{audit.url || 'Untitled audit'}</p>
                <p className="text-xs text-neutral-500">{new Date(audit.date).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              <div className="hidden gap-2 sm:flex">
                {audit.categories.map((cat) => {
                  const catPct = cat.max > 0 ? Math.round((cat.score / cat.max) * 100) : 0;
                  const catColor = getGradeColor(getGrade(catPct));
                  return (
                    <div key={cat.name} className="flex flex-col items-center gap-0.5">
                      <span className="text-[10px] text-neutral-600">{cat.name.split(' ')[0]}</span>
                      <span className="text-xs font-semibold tabular-nums" style={{ color: catColor }}>{catPct}%</span>
                    </div>
                  );
                })}
              </div>
              <button onClick={() => onDelete(audit.id)} className="ml-2 flex h-7 w-7 items-center justify-center rounded-md text-neutral-600 transition hover:bg-red-500/10 hover:text-red-400" aria-label="Delete audit">
                <XIcon />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ────────────────── Export Functions ──────────────────────────── */
function generateMarkdownReport(url: string, score: number, grade: string, categories: Category[]): string {
  let md = `# SEO Audit Report\n\n`;
  md += `**URL:** ${url || '(not specified)'}\n`;
  md += `**Date:** ${new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}\n`;
  md += `**Overall Score:** ${score}/100 (Grade ${grade})\n\n`;
  md += `---\n\n`;

  for (const cat of categories) {
    const { score: catScore, max } = calculateCategoryScore(cat.items);
    const pct = max > 0 ? Math.round((catScore / max) * 100) : 0;
    md += `## ${cat.name} — ${pct}%\n\n`;

    for (const item of cat.items) {
      const icon = item.status === 'pass' ? '[PASS]' : item.status === 'warn' ? '[WARN]' : item.status === 'fail' ? '[FAIL]' : '[----]';
      md += `- ${icon} ${item.label}\n`;
      if (item.status === 'fail' || item.status === 'warn') {
        md += `  - ${item.recommendation}\n`;
      }
    }
    md += `\n`;
  }

  md += `---\n\n`;
  md += `*Generated by [SEO Checker — Aidxn Design](https://seo.aidxn.com)*\n`;
  return md;
}

function generateTextReport(url: string, score: number, grade: string, categories: Category[]): string {
  let txt = `SEO AUDIT REPORT\n${'='.repeat(50)}\n\n`;
  txt += `URL:     ${url || '(not specified)'}\n`;
  txt += `Date:    ${new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}\n`;
  txt += `Score:   ${score}/100 (Grade ${grade})\n\n`;
  txt += `${'─'.repeat(50)}\n\n`;

  for (const cat of categories) {
    const { score: catScore, max } = calculateCategoryScore(cat.items);
    const pct = max > 0 ? Math.round((catScore / max) * 100) : 0;
    txt += `${cat.name.toUpperCase()} — ${pct}%\n`;
    txt += `${'-'.repeat(30)}\n`;

    for (const item of cat.items) {
      const icon = item.status === 'pass' ? 'PASS' : item.status === 'warn' ? 'WARN' : item.status === 'fail' ? 'FAIL' : '----';
      txt += `  [${icon}] ${item.label}\n`;
      if (item.status === 'fail' || item.status === 'warn') {
        txt += `         → ${item.recommendation}\n`;
      }
    }
    txt += `\n`;
  }

  txt += `${'─'.repeat(50)}\n`;
  txt += `Generated by SEO Checker — seo.aidxn.com\n`;
  return txt;
}

/* ────────────────── Copy Toast ────────────────────────────────── */
function CopyToast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <div
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-violet-500/30 bg-neutral-900 px-5 py-2.5 text-sm font-medium text-violet-300 shadow-lg shadow-violet-500/10 transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none'
      }`}
    >
      {message}
    </div>
  );
}

/* ══════════════════════ MAIN COMPONENT ══════════════════════════ */
export default function SEOChecker() {
  const [url, setUrl] = useState('');
  const [categories, setCategories] = useState<Category[]>(createDefaultCategories);
  const [savedAudits, setSavedAudits] = useState<SavedAudit[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [toast, setToast] = useState({ message: '', visible: false });
  const [activeTab, setActiveTab] = useState<'checklist' | 'recommendations'>('checklist');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load saved audits from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('seo-checker-audits');
      if (stored) setSavedAudits(JSON.parse(stored));
    } catch {}
  }, []);

  // Persist saved audits
  useEffect(() => {
    try {
      localStorage.setItem('seo-checker-audits', JSON.stringify(savedAudits));
    } catch {}
  }, [savedAudits]);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, visible: true });
    toastTimer.current = setTimeout(() => setToast({ message: '', visible: false }), 2500);
  }, []);

  const score = useMemo(() => calculateOverallScore(categories), [categories]);
  const grade = useMemo(() => getGrade(score), [score]);

  const categoryScores = useMemo(() => {
    return categories.map((cat) => {
      const { score, max } = calculateCategoryScore(cat.items);
      return { name: cat.name, score, max };
    });
  }, [categories]);

  const failedItems = useMemo(() => {
    const items: { category: string; item: ChecklistItem }[] = [];
    for (const cat of categories) {
      for (const item of cat.items) {
        if (item.status === 'fail' || item.status === 'warn') {
          items.push({ category: cat.name, item });
        }
      }
    }
    return items;
  }, [categories]);

  const checkedCount = useMemo(() => {
    let checked = 0;
    let total = 0;
    for (const cat of categories) {
      for (const item of cat.items) {
        total++;
        if (item.status !== 'unchecked') checked++;
      }
    }
    return { checked, total };
  }, [categories]);

  const handleItemStatusChange = useCallback((itemId: string, status: ItemStatus) => {
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        items: cat.items.map((item) =>
          item.id === itemId ? { ...item, status } : item
        ),
      }))
    );
  }, []);

  const handleSetAll = useCallback((status: ItemStatus) => {
    setCategories((prev) =>
      prev.map((cat) => ({
        ...cat,
        items: cat.items.map((item) => ({ ...item, status })),
      }))
    );
  }, []);

  const handleSaveAudit = useCallback(() => {
    const audit: SavedAudit = {
      id: Date.now().toString(),
      url,
      date: new Date().toISOString(),
      score,
      grade,
      categories: categoryScores,
    };
    setSavedAudits((prev) => [audit, ...prev].slice(0, 20)); // Keep max 20
    showToast('Audit saved');
  }, [url, score, grade, categoryScores, showToast]);

  const handleDeleteAudit = useCallback((id: string) => {
    setSavedAudits((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const handleCopyMarkdown = useCallback(() => {
    const md = generateMarkdownReport(url, score, grade, categories);
    navigator.clipboard.writeText(md).then(() => showToast('Markdown report copied to clipboard'));
  }, [url, score, grade, categories, showToast]);

  const handleCopyText = useCallback(() => {
    const txt = generateTextReport(url, score, grade, categories);
    navigator.clipboard.writeText(txt).then(() => showToast('Text report copied to clipboard'));
  }, [url, score, grade, categories, showToast]);

  return (
    <div className="flex flex-col gap-8">
      {/* ─── URL Input ─── */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-5">
        <label htmlFor="page-url" className="mb-2 block text-sm font-medium text-neutral-300">
          Page URL
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-600">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418" />
              </svg>
            </span>
            <input
              id="page-url"
              type="url"
              placeholder="https://example.com/page-to-audit"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-neutral-700 bg-neutral-800/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-neutral-600 transition focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500/50"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSaved(!showSaved)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/50 px-4 py-2.5 text-sm font-medium text-neutral-300 transition hover:border-neutral-600 hover:bg-neutral-800 hover:text-white"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
              </svg>
              Compare
              {savedAudits.length > 0 && (
                <span className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-[10px] font-bold text-violet-400">
                  {savedAudits.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ─── Saved Audits Panel ─── */}
      {showSaved && (
        <SavedAuditsPanel
          savedAudits={savedAudits}
          onDelete={handleDeleteAudit}
          onClose={() => setShowSaved(false)}
        />
      )}

      {/* ─── Score Overview ─── */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        {/* Gauge */}
        <div className="flex flex-col items-center gap-6 rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6 sm:p-8">
          <ScoreGauge score={score} grade={grade} />
          <div className="text-center">
            <p className="text-sm text-neutral-400">
              {checkedCount.checked}/{checkedCount.total} items checked
            </p>
            {checkedCount.checked < checkedCount.total && (
              <p className="mt-1 text-xs text-neutral-600">
                Complete all items for an accurate score
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={handleSaveAudit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-violet-500"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
              </svg>
              Save Audit
            </button>
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/50 px-4 py-2 text-sm font-medium text-neutral-300 transition hover:border-neutral-600 hover:bg-neutral-800 hover:text-white"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9.75a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
              </svg>
              Copy MD
            </button>
            <button
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/50 px-4 py-2 text-sm font-medium text-neutral-300 transition hover:border-neutral-600 hover:bg-neutral-800 hover:text-white"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              Copy Text
            </button>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6 sm:p-8">
          <h2 className="text-base font-semibold text-white">Category Breakdown</h2>
          <div className="flex flex-col gap-4">
            {categoryScores.map((cs) => (
              <CategoryBar key={cs.name} name={cs.name} score={cs.score} max={cs.max} />
            ))}
          </div>
          <div className="mt-auto pt-4">
            <QuickSetBar onSetAll={handleSetAll} />
          </div>
        </div>
      </div>

      {/* ─── Tab Switcher ─── */}
      <div className="flex gap-1 rounded-xl border border-neutral-800 bg-neutral-900/50 p-1">
        <button
          onClick={() => setActiveTab('checklist')}
          className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
            activeTab === 'checklist'
              ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
              : 'text-neutral-500 hover:text-neutral-300 border border-transparent'
          }`}
        >
          Checklist ({checkedCount.checked}/{checkedCount.total})
        </button>
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
            activeTab === 'recommendations'
              ? 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
              : 'text-neutral-500 hover:text-neutral-300 border border-transparent'
          }`}
        >
          Recommendations ({failedItems.length})
        </button>
      </div>

      {/* ─── Checklist Tab ─── */}
      {activeTab === 'checklist' && (
        <div className="flex flex-col gap-4">
          {categories.map((cat) => (
            <CategorySection
              key={cat.id}
              category={cat}
              onItemStatusChange={handleItemStatusChange}
            />
          ))}
        </div>
      )}

      {/* ─── Recommendations Tab ─── */}
      {activeTab === 'recommendations' && (
        <div className="flex flex-col gap-3">
          {failedItems.length === 0 ? (
            <div className="rounded-2xl border border-neutral-800 bg-neutral-900/50 p-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
                <svg className="h-7 w-7 text-green-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              </div>
              <p className="text-base font-medium text-neutral-300">No issues found</p>
              <p className="mt-1 text-sm text-neutral-500">
                {checkedCount.checked === 0
                  ? 'Start checking items in the Checklist tab to see recommendations here.'
                  : 'All checked items are passing. Great work!'}
              </p>
            </div>
          ) : (
            failedItems.map(({ category, item }) => (
              <div key={item.id} className={`rounded-xl border ${getStatusBg(item.status)} p-4`}>
                <div className="flex items-start gap-3">
                  <StatusIcon status={item.status} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-neutral-200">{item.label}</span>
                      <span className="rounded-md bg-neutral-800 px-2 py-0.5 text-[10px] font-medium text-neutral-500">{category}</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-400">{item.recommendation}</p>
                    <pre className="mt-3 overflow-x-auto rounded-lg bg-black/40 px-4 py-3 text-xs leading-relaxed text-violet-300">
                      <code>{item.codeExample}</code>
                    </pre>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── Toast ─── */}
      <CopyToast message={toast.message} visible={toast.visible} />
    </div>
  );
}
