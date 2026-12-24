import type { Lang } from '../i18n';

/** На час A/B-тесту новий дизайн живе за цією адресою. Після перемоги поставте '' і приберіть старі сторінки */
export const NEW_PREFIX = '/new';

/** "/new/ru/price/" → "/ru/price/" */
export const oldPath = (pathname: string) => {
  // Під час збірки адреса приходить без скісної риски в кінці
  const p = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return p.startsWith(`${NEW_PREFIX}/`) ? p.slice(NEW_PREFIX.length) : p;
};
export const langOf = (pathname: string): Lang => {
  const first = oldPath(pathname).split('/')[1];
  return first === 'ru' || first === 'en' ? first : 'uk';
};
/** Шлях без мови: "/ru/price/" → "/price/" */
export const basePath = (pathname: string) => oldPath(pathname).replace(/^\/(ru|en)(?=\/)/, '');
export const localPath = (lang: Lang, base: string) => `${lang === 'uk' ? '' : `/${lang}`}${base}`;

/** Внутрішні посилання нового дизайну ведуть одразу на нові сторінки, без зайвого переходу */
export const toNewLinks = (html: string) =>
  html.replace(/href="(\/(?!\/|new\/|assets\/)[^"#?]*)([#?][^"]*)?"/g, (whole, path: string, tail = '') =>
    /\.\w+$/.test(path) ? whole : `href="${NEW_PREFIX}${path.endsWith('/') ? path : `${path}/`}${tail}"`,
  );
