/* Спільна аналітика GA4 для старих і нових сторінок. Особисті дані з форм сюди не потрапляють */
declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    abTest?: { variant: string; counted: boolean; firstView: boolean };
  }
}

type Params = Record<string, string | number>;
export const track = (event: string, params: Params = {}) =>
  window.gtag?.('event', event, { ...(window.abTest && { design_variant: window.abTest.variant }), ...params });

export const placeOf = (el: Element) =>
  el.closest('dialog, .modal')?.id ||
  (el.closest('.dock') ? 'dock' : '') ||
  (el.closest('.hero') ? 'hero' : '') ||
  el.closest('section[id], section')?.id ||
  (el.closest('header') ? 'header' : el.closest('footer') ? 'footer' : el.closest('.quick') ? 'mobile_bar' : 'page');
const textOf = (el: Element) =>
  (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);

if (window.abTest?.counted && window.abTest.firstView) track('ab_exposure', { experiment: 'design_2026' });

/* Кожен клік по кнопках, посиланнях і розгорнутих питаннях. Телефони, пошта й месенджери мають власні події */
document.addEventListener(
  'click',
  (e) => {
    const el = (e.target as Element).closest('a, button, summary, [role="button"], [role="tab"], [data-bs-toggle]');
    if (!el || el.closest('[data-files]')) return;
    const href = el.getAttribute('href') ?? '';
    if (/^(tel|mailto|viber):|\/\/(t|wa)\.me\//.test(href)) return;
    const place = placeOf(el);
    track('ui_click', { label: textOf(el), section: place, target: href || el.tagName.toLowerCase() });
    if (/#(get-started|contactModal)$/.test(href) || el.getAttribute('data-bs-target') === '#contactModal')
      track('cta_click', { label: textOf(el), section: place });
  },
  { capture: true },
);

/* Які блоки людина справді побачила */
const seen = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      track('section_view', { section: target.id });
    }
  },
  { rootMargin: '-45% 0px -45% 0px' },
);
document.querySelectorAll('section[id]').forEach((s) => seen.observe(s));

/* Глибина прокрутки. GA4 сам фіксує лише 90% */
const marks = [25, 50, 75, 100];
const onScroll = () => {
  const left = document.documentElement.scrollHeight - innerHeight;
  while (marks.length && left > 0 && (scrollY / left) * 100 >= marks[0] - 0.5) track('scroll_depth', { percent: marks.shift()! });
  if (!marks.length) removeEventListener('scroll', onScroll);
};
addEventListener('scroll', onScroll, { passive: true });

/* Воронка форми: почав заповнювати → помилка в полі → надіслав (generate_lead) */
const started = new WeakSet<HTMLFormElement>();
const formName = (form: HTMLFormElement) => form.id || placeOf(form);
document.addEventListener('focusin', (e) => {
  const form = (e.target as Element).closest('form');
  if (!form || started.has(form) || !(e.target as Element).matches('input, textarea')) return;
  if (form.contains(document.querySelector('[data-picker]'))) return;
  started.add(form);
  track('lead_form_start', { form: formName(form) });
});
document.addEventListener(
  'invalid',
  (e) => {
    const field = e.target as HTMLInputElement;
    if (field.form) track('lead_form_error', { form: formName(field.form), field: field.name });
  },
  { capture: true },
);

/* Швидкість у реальних людей: LCP, CLS і найдовша реакція на дію */
const vitals = { lcp: 0, cls: 0, inp: 0 };
const watch = (type: string, read: (entry: PerformanceEntry) => void, extra = {}) => {
  try {
    new PerformanceObserver((list) => list.getEntries().forEach(read)).observe({ type, buffered: true, ...extra });
  } catch {
    // Браузер не підтримує цей показник
  }
};
watch('largest-contentful-paint', (e) => (vitals.lcp = e.startTime));
watch('layout-shift', (e) => {
  const shift = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
  if (!shift.hadRecentInput) vitals.cls += shift.value;
});
watch('event', (e) => (vitals.inp = Math.max(vitals.inp, e.duration)), { durationThreshold: 40 });
const openedAt = performance.now();
let reported = false;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' || reported) return;
  reported = true;
  track('page_quality', {
    lcp_ms: Math.round(vitals.lcp),
    cls_x1000: Math.round(vitals.cls * 1000),
    slowest_input_ms: Math.round(vitals.inp),
    seconds_on_page: Math.round((performance.now() - openedAt) / 1000),
  });
});

let errors = 0;
addEventListener('error', (e) => {
  if (e.message && errors++ < 3) track('js_error', { message: e.message.slice(0, 90), line: e.lineno });
});
