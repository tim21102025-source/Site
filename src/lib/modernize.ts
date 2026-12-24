/**
 * Перетворює готову стару сторінку на блоки нового дизайну.
 * Навіщо: на час A/B-тесту тексти й ціни мають одне джерело, тож правка старої сторінки одразу змінює обидві версії.
 */
import sharp from 'sharp';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { toString } from 'hast-util-to-string';
import { h as hs, type Child, type Properties } from 'hastscript';
import type { Element, ElementContent, Root } from 'hast';
import { glyphSvg, type GlyphName } from './glyphs';
import { sceneSvg } from './scenes';
import { homeOf, type ServiceKey } from '../data/home';
import { words } from '../data/words';
import type { Lang } from '../i18n';

type Node = ElementContent;
/** Обгортка над hastscript: перший вкладений вузол інакше сприймається як атрибути й губиться */
const h = (name: string, ...rest: (Child | Properties | undefined)[]): Element => {
  const [first] = rest;
  const props = first && typeof first === 'object' && !Array.isArray(first) && !('children' in first || 'value' in first) ? (rest.shift() as Properties) : {};
  return hs(name, props, ...(rest as Child[]));
};
export interface PagePart { id?: string; nodes: Node[] }
export interface ModernPage {
  title: string;
  description: string;
  noindex: boolean;
  schemas: unknown[];
  h1: string;
  lead: string;
  photo?: { src: string; alt: string };
  parts: PagePart[];
}

/** Bootstrap-піктограма → фірмова */
const icons: Record<string, GlyphName> = {
  tools: 'repair', 'wrench-adjustable': 'repair', hammer: 'install', window: 'install', 'window-plus': 'install', 'window-split': 'pane', 'window-x': 'glass',
  layers: 'pane', building: 'balcony', 'house-door': 'balcony', 'grid-3x3': 'net', 'grid-3x3-gap': 'net', 'door-closed': 'closer', 'box-arrow-up-right': 'pane',
  moisture: 'seal', 'aspect-ratio': 'ruler', rulers: 'ruler', 'gear-wide-connected': 'handle', gear: 'handle', 'droplet-half': 'drops', droplet: 'drops', water: 'drops',
  'thermometer-half': 'thermo', 'thermometer-snow': 'thermo', snow: 'snow', sun: 'sun', 'shield-check': 'shield', 'shield-exclamation': 'shield', 'shield-shaded': 'shield', award: 'shield',
  'patch-check': 'contract', 'patch-check-fill': 'discount', 'file-earmark-text': 'contract', 'file-earmark-check': 'contract', 'info-square': 'book', 'list-check': 'contract', 'clipboard2-check': 'contract',
  calculator: 'calc', 'cash-stack': 'pay', wallet2: 'pay', 'credit-card-2-back': 'pay', 'telephone-inbound-fill': 'call', 'telephone-outbound': 'call', headset: 'people', people: 'pane', 'people-fill': 'people', 'emoji-smile': 'people',
  'journal-richtext': 'calendar', truck: 'truck', speedometer: 'truck', clock: 'clock', 'clock-history': 'clock', 'calendar-check': 'calendar', 'calendar-check-fill': 'calendar', 'chat-text': 'chat', 'chat-dots': 'chat',
  search: 'search', 'lightning-charge': 'bolt', trash3: 'bin', 'house-gear': 'visit', 'house-heart-fill': 'visit', 'gift-fill': 'gift', 'box-seam': 'box', briefcase: 'tools', stars: 'window', 'check-all': 'shield', 'check2-all': 'search', envelope: 'mail',
};

const isEl = (n: { type: string }): n is Element => n.type === 'element';
const cls = (n: Element) => (n.properties.className as string[] | undefined) ?? [];
const has = (n: Element, ...names: string[]) => names.some((name) => cls(n).includes(name));
const style = (n: Element) => String(n.properties.style ?? '');
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
const textOf = (n: Element | Root) => clean(toString(n));
const kids = (n: Element | Root) => n.children.filter((c) => c.type === 'element') as Element[];
const find = (n: Element | Root, test: (e: Element) => boolean): Element | undefined => {
  for (const c of kids(n)) {
    if (test(c)) return c;
    const deep = find(c, test);
    if (deep) return deep;
  }
  return undefined;
};
const findAll = (n: Element | Root, test: (e: Element) => boolean): Element[] => kids(n).flatMap((c) => [...(test(c) ? [c] : []), ...findAll(c, test)]);
const tag = (name: string) => (e: Element) => e.tagName === name;
const isHeading = (e: Element) => /^h[1-6]$/.test(e.tagName);
const glyph = (name: GlyphName, size = 44): Node => ({ type: 'raw', value: glyphSvg(name, size) }) as unknown as Node;
const svg = (path: string): Node =>
  ({ type: 'raw', value: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>` }) as unknown as Node;
const check = () => svg('M20 6 9 17l-5-5');
const arrow = () => svg('M5 12h14M13 6l6 6-6 6');
const phoneIcon = () => svg('M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384');

const iconName = (e: Element) => cls(e).find((c) => c.startsWith('bi-'))?.slice(3) ?? '';
const glyphFor = (n: Element): GlyphName | undefined => {
  const i = find(n, (e) => e.tagName === 'i' && iconName(e) in icons);
  return i && icons[iconName(i)];
};
const background = (n: Element) => /background-image:\s*url\(['"]?([^'")]+)/.exec(style(n))?.[1];
const webp = (src: string) => src.replace(/\.(jpe?g|png)$/, '.webp');

/** Розміри потрібні, щоб сторінка не стрибала, поки фото вантажиться */
const sizes = new Map<string, Promise<{ width: number; height: number }>>();
export const sizeOf = (src: string) => {
  if (!sizes.has(src)) sizes.set(src, sharp(`public${src}`).metadata().then(({ width, height }) => ({ width, height })));
  return sizes.get(src)!;
};
const picture = async (src: string, alt: string, props = {}) =>
  h('img', { src: webp(src), alt, ...(await sizeOf(webp(src))), loading: 'lazy', decoding: 'async', ...props });

const STEP = /^(?:(?:Крок|Шаг|Step)\s*)?\d+\.\s*/;

export async function modernize(html: string, lang: Lang, key: string): Promise<ModernPage> {
  const doc = fromHtml(html);
  const main = find(doc, tag('main'))!;
  const w = words[lang];
  const services = homeOf(lang).services;
  const page: ModernPage = {
    title: textOf(find(doc, tag('title'))!),
    description: String(find(doc, (e) => e.properties.name === 'description')?.properties.content ?? ''),
    noindex: Boolean(find(doc, (e) => e.properties.name === 'robots')),
    schemas: findAll(doc, (e) => e.properties.type === 'application/ld+json').map((e) => JSON.parse(toString(e))),
    h1: '',
    lead: '',
    parts: [],
  };
  let leadNext = false;
  let scene = 0;

  const isContact = (href: string) => /\/contact\/?$/.test(href);
  const inline = (nodes: Node[]): Node[] =>
    nodes.flatMap((n): Node[] => {
      if (n.type === 'text') return n.value.trim() || n.value.includes(' ') ? [{ type: 'text', value: n.value.replace(/\s+/g, ' ') }] : [];
      if (!isEl(n) || n.tagName === 'i') return [];
      const inner = inline(n.children);
      if (n.tagName === 'a') {
        const href = String(n.properties.href ?? '');
        if (!href) return inner;
        return [h('a', { href: isContact(href) ? '#get-started' : href }, ...inner)];
      }
      if (n.tagName === 'br') return [h('br')];
      if (n.tagName === 'strong' || n.tagName === 'b') return [h('b', { className: has(n, 'd-block') ? ['line'] : undefined }, ...inner)];
      if (n.tagName === 'em') return [h('em', ...inner)];
      return [...inner, { type: 'text', value: ' ' }];
    });
  const para = (n: Element, props = {}) => (textOf(n) ? [h('p', props, ...inline(n.children))] : []);

  const button = (a: Element): Node => {
    const href = String(a.properties.href);
    if (href.startsWith('tel:')) return h('a', { className: ['btn', 'btn-line'], href }, phoneIcon(), textOf(a));
    return isContact(href)
      ? h('a', { className: ['btn', 'btn-main'], href: '#get-started' }, textOf(a))
      : h('a', { className: ['btn', 'btn-line'], href }, textOf(a));
  };

  const list = (ul: Element): Node => {
    const checks = Boolean(find(ul, (e) => e.tagName === 'i' && iconName(e).includes('check')));
    return h(
      ul.tagName,
      { className: [checks ? 'checks' : 'dots'] },
      ...kids(ul).map((li) => h('li', ...(checks ? [check(), h('span', ...inline(li.children))] : inline(li.children)))),
    );
  };

  const priceTable = (table: Element): Node =>
    h('dl', { className: ['price-list'] }, ...findAll(table, tag('tr')).filter((r) => find(r, tag('td'))).map((r) => {
      const [name, price] = kids(r);
      return h('div', h('dt', ...inline(name.children)), h('dd', { className: ['num'] }, `${w.from} `, h('b', textOf(price))));
    }));

  const question = (item: Element): Node =>
    h('details', { className: ['qa', 'plain'] },
      h('summary', h('span', textOf(find(item, tag('button'))!)), h('i', { className: ['latch'], ariaHidden: 'true' })),
      h('div', { className: ['answer'] }, h('p', ...inline(find(item, (e) => has(e, 'accordion-body'))!.children))),
    );

  const review = (slide: Element): Node => {
    const name = textOf(find(slide, tag('h3'))!);
    return h('li', h('blockquote', lang === 'en' ? `“${textOf(find(slide, tag('p'))!)}”` : `«${textOf(find(slide, tag('p'))!)}»`),
      h('p', { className: ['who'] }, h('i', name[0]), h('span', h('b', name), h('small', textOf(find(slide, tag('h4'))!)))));
  };

  const band = (box: Element): Node => {
    const title = find(box, isHeading)!;
    const about = find(box, (e) => e.tagName === 'p');
    const actions = findAll(box, (e) => e.tagName === 'a').map(button);
    return h('div', { className: ['band'] },
      glyph(glyphFor(box) ?? 'call', 56),
      h('div', h('h3', textOf(title)), ...(about ? para(about) : [])),
      h('div', { className: ['band-go'] }, ...actions),
    );
  };

  const tile = async (box: Element): Promise<Node> => {
    const counter = find(box, (e) => 'dataPurecounterEnd' in e.properties);
    if (counter) {
      const value = Number(counter.properties.dataPurecounterEnd).toLocaleString('uk-UA');
      return h('li', { className: ['tile', 'stat'] }, glyph(glyphFor(box) ?? 'shield'), h('b', value), ...para(find(box, tag('p'))!));
    }
    const heading = find(box, (e) => isHeading(e) || has(e, 'card-header'))!;
    const title = textOf(heading);
    if (has(box, 'service-card')) {
      const href = String(find(box, tag('a'))!.properties.href);
      const service = services.find((s) => href.includes(s.key))!;
      const img = find(box, tag('img'))!;
      return h('li', { className: ['svc'] }, h('a', { href },
        await picture(String(img.properties.src), String(img.properties.alt)),
        h('span', { className: ['svc-in'] }, glyph(service.icon, 40), h('h2', title), ...para(find(box, tag('p'))!, { className: undefined }), h('span', { className: ['svc-price', 'num'] }, service.price, arrow())),
      ));
    }
    const rest: Node[] = [];
    const walk = async (n: Element) => {
      for (const c of kids(n)) {
        if (c === heading || c.tagName === 'i' || c.tagName === 'hr') continue;
        if (['p', 'ul', 'ol', 'small'].includes(c.tagName)) rest.push(...(c.tagName === 'p' || c.tagName === 'small' ? para(c) : [list(c)]));
        else if (find(c, (e) => e === heading || ['p', 'ul', 'small'].includes(e.tagName))) await walk(c);
        else rest.push(...para(c, { className: ['badge'] }));
      }
    };
    await walk(box);
    const step = STEP.test(title) || Boolean(find(box, (e) => /bi-\d-circle/.test(cls(e).join(' '))));
    const picture_ = glyphFor(box);
    return h('li', { className: [step ? 'flow-step' : 'tile'] }, ...(step || !picture_ ? [] : [glyph(picture_)]), h('h3', title.replace(STEP, '')), ...rest);
  };

  const isTile = (n: Element) =>
    has(n, 'card', 'info-card', 'service-card', 'stats-item') || (has(n, 'icon-box') && Boolean(find(n, isHeading)));

  const member = async (n: Element): Promise<Node> => {
    const img = find(n, tag('img'))!;
    return h('li', { className: ['person'] },
      await picture(String(img.properties.src), String(img.properties.alt)),
      h('h3', textOf(find(n, tag('h4'))!)), h('small', textOf(find(n, tag('span'))!)), ...para(find(n, tag('p'))!));
  };

  /** Послідовні картки збираємо в сітку, заголовок зі вступом у шапку розділу */
  const group = (nodes: Node[]): Node[] => {
    const out: Node[] = [];
    for (const n of nodes) {
      const c = isEl(n) ? cls(n) : [];
      const last = out.at(-1);
      const kind = n.type === 'element' && n.tagName === 'li' ? (c.includes('flow-step') ? 'flow' : c.includes('stat') ? 'stats' : c.includes('svc') ? 'svcs' : c.includes('person') ? 'people' : 'tiles') : '';
      const isButton = isEl(n) && c.includes('btn');
      if (kind) {
        if (last && isEl(last) && has(last, kind)) last.children.push(n);
        else out.push(h(kind === 'flow' ? 'ol' : 'ul', { className: [kind] }, n));
      } else if (isButton) {
        if (last && isEl(last) && has(last, 'actions')) last.children.push(n);
        else out.push(h('div', { className: ['actions'] }, n));
      } else if (isEl(n) && n.tagName === 'p' && last && isEl(last) && last.tagName === 'h2') {
        out[out.length - 1] = h('div', { className: ['section-head'] }, last, n);
      } else out.push(n);
    }
    for (const n of out) if (isEl(n) && has(n, 'tiles')) cls(n).push(`n${n.children.length % 3 === 0 ? 3 : n.children.length % 4 === 0 ? 4 : 2}`);
    return out;
  };

  /* Порядок важливий: вступ під h1 шукаємо послідовно */
  const inOrder = async (nodes: Node[]) => {
    const out: Node[] = [];
    for (const n of nodes) out.push(...(await block(n)));
    return out;
  };

  const split = async (row: Element, media: Element): Promise<Node[]> => {
    const src = background(media)!;
    const rest = group(await inOrder(kids(row).filter((c) => c !== media)));
    // Якщо фото стоїть поруч із вступом, воно йде у верх сторінки
    if (!page.photo && !page.parts.length && key === 'vidnovlennya') {
      page.photo = { src: webp(src), alt: '' };
      return rest;
    }
    // Кроки єВідновлення: замість картинки кожен крок має власну намальовану сцену
    const steps = rest.find((n): n is Element => isEl(n) && has(n, 'flow'));
    if (steps && key === 'vidnovlennya') {
      for (const li of kids(steps)) li.children.unshift({ type: 'raw', value: sceneSvg(scene++) } as unknown as Node);
      return [h('div', { className: ['route'] }, ...rest)];
    }
    const first = kids(row)[0] === media;
    return [h('div', { className: ['split', first ? 'photo-first' : 'photo-last'] }, await picture(src, ''), h('div', ...rest))];
  };

  async function block(n: Node): Promise<Node[]> {
    if (n.type === 'text') return n.value.trim() ? [h('p', clean(n.value))] : [];
    if (!isEl(n)) return [];
    if (n.tagName === 'h1') {
      page.h1 = textOf(n);
      leadNext = true;
      return [];
    }
    if (n.tagName === 'p' && leadNext) {
      page.lead = textOf(n);
      leadNext = false;
      return [];
    }
    if (has(n, 'page-header-mini', 'services-list', 'nav-panel', 'swiper-pagination') || ['script', 'style', 'hr', 'form', 'i', 'video'].includes(n.tagName)) return [];
    if (['h2', 'h3', 'h4', 'h5'].includes(n.tagName)) leadNext = false;
    if (/linear-gradient\(135deg/.test(style(n)) || has(n, 'cta-service-box')) return [band(n)];
    if (has(n, 'swiper')) return [h('ul', { className: ['quotes'] }, ...findAll(n, (e) => has(e, 'swiper-slide')).map(review))];
    if (has(n, 'accordion-item')) return [question(n)];
    if (/^cat-/.test(String(n.properties.id))) {
      const title = find(n, tag('h2'))!;
      return [h('section', { id: n.properties.id, className: ['faq-group'] }, h('h2', glyph(glyphFor(title) ?? 'chat', 40), textOf(title)), ...findAll(n, (e) => has(e, 'accordion-item')).map(question))];
    }
    if (has(n, 'pricing-item')) {
      const title = find(n, tag('h2'))!;
      return [h('section', { className: ['price-group'] }, h('h2', glyph(glyphFor(title) ?? 'repair', 40), textOf(title)), priceTable(find(n, tag('table'))!))];
    }
    if (has(n, 'member')) return [await member(n)];
    if (isTile(n)) return [await tile(n)];
    if (has(n, 'alert', 'info-box') || (has(n, 'bg-light') && has(n, 'p-4'))) {
      const title = find(n, (e) => isHeading(e) || has(e, 'd-block'));
      const body = find(n, tag('p'))!;
      return [h('div', { className: ['callout'] }, glyph('contract'), h('div', ...(title ? [h('b', { className: ['line'] }, textOf(title))] : []), ...para(body)))];
    }
    if (has(n, 'row')) {
      const clip = kids(n).find((c) => has(c, 'about-img') && find(c, tag('video')));
      if (clip) {
        const poster = String(find(clip, tag('video'))!.properties.poster);
        const film = h('video', { controls: true, muted: true, loop: true, playsInline: true, preload: 'none', poster, ariaLabel: w.page.play, ...(await sizeOf(poster)) },
          h('source', { src: String(find(clip, tag('source'))!.properties.src), type: 'video/webm' }));
        const rest = group(await inOrder(kids(n).filter((c) => c !== clip)));
        return [h('div', { className: ['split', 'photo-last'] }, film, h('div', ...rest))];
      }
      const media = kids(n).find((c) => background(c) || (kids(c).length === 1 && background(kids(c)[0])));
      if (media) {
        const src = background(media) ?? background(kids(media)[0]);
        media.properties.style = `background-image: url(${src})`;
        return split(n, media);
      }
    }
    if (n.tagName === 'picture' || n.tagName === 'img') {
      const img = n.tagName === 'img' ? n : find(n, tag('img'))!;
      page.photo ??= { src: webp(String(img.properties.src)), alt: String(img.properties.alt) };
      return [];
    }
    if (n.tagName === 'table') return [priceTable(n)];
    if (n.tagName === 'ul' || n.tagName === 'ol') return textOf(n) ? [list(n)] : [];
    if (n.tagName === 'h2') return [h('h2', textOf(n))];
    if (isHeading(n)) return [h('h3', textOf(n))];
    if (n.tagName === 'p') return para(n);
    if (n.tagName === 'a') return has(n, 'btn', 'btn-service-main') ? [button(n)] : [h('p', ...inline([n]))];
    if (!kids(n).some((c) => !['i', 'strong', 'b', 'span', 'br', 'a'].includes(c.tagName)) && textOf(n) && !find(n, (e) => has(e, 'btn'))) return para(n, { className: ['note'] });
    return inOrder(n.children);
  }

  const sections = findAll(main, (e) => e.tagName === 'section').filter(
    // Літня акція завершилася 31 серпня 2026 року: у новому дизайні її не показуємо
    (s) => !(key === 'aktsiya' && (s.properties.id === 'hero-offer' || has(s, 'bg-dark'))),
  );
  for (const s of sections) {
    const nodes = group(await inOrder(s.children));
    if (nodes.length) page.parts.push({ id: s.properties.id ? String(s.properties.id) : undefined, nodes });
  }
  // Останній заклик повторює форму, що стоїть одразу під ним
  const last = page.parts.at(-1);
  if (last) {
    last.nodes = last.nodes.filter((n, i) => !(isEl(n) && has(n, 'band') && i === last.nodes.length - 1));
    if (!last.nodes.length) page.parts.pop();
  }
  return page;
}

export const render = (nodes: Node[]) => toHtml(nodes, { allowDangerousHtml: true });
export const priceGroups = (page: ModernPage) =>
  page.parts.flatMap((p) => p.nodes).filter((n): n is Element => isEl(n) && has(n, 'price-group'));
export const groupTitle = (n: Element) => textOf(find(n, tag('h2'))!);
export const isGroup = (n: Node, name: string) => isEl(n) && has(n, name);
/** Порядок груп на сторінці /price */
export const priceOrder: ServiceKey[] = ['install', 'repair', 'balkony', 'moskitki', 'glass', 'dovodyachi'];
