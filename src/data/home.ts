import type { ImageMetadata } from 'astro';
import install from '../assets/home/service-install.jpg';
import repair from '../assets/home/service-repair.jpg';
import balkony from '../assets/home/service-balkony.jpg';
import glass from '../assets/home/service-glass.jpg';
import moskitki from '../assets/home/service-moskitki.jpg';
import dovodyachi from '../assets/home/service-dovodyachi.jpg';

import type { Lang } from '../i18n';
import type { GlyphName } from '../lib/glyphs';
import { prices as p, sample } from './prices';

/* Усе, що не залежить від мови: ціни, фото, піктограми, порядок */
const spotBase = [
  { id: 'seal', price: Math.round(p.seal * sample.sealMeters), x: 88.5, y: 52 },
  { id: 'sash', price: p.adjust, x: 72, y: 9.5 },
  { id: 'handle', price: p.handle, x: 52.6, y: 47 },
  { id: 'glass', price: Math.round(p.glass * sample.glassArea), x: 30, y: 38 },
  { id: 'sill', price: Math.round(p.sill * sample.sillMeters), x: 30, y: 88.5 },
] satisfies { id: GlyphName; price: number; x: number; y: number }[];

export const serviceBase: { key: ServiceKey; icon: GlyphName; price: number; unit: '' | 'm2'; image: ImageMetadata }[] = [
  { key: 'install', icon: 'install', price: p.install, unit: 'm2', image: install },
  { key: 'repair', icon: 'repair', price: p.adjust, unit: '', image: repair },
  { key: 'balkony', icon: 'balcony', price: p.balcony, unit: 'm2', image: balkony },
  { key: 'glass', icon: 'pane', price: p.glass, unit: 'm2', image: glass },
  { key: 'moskitki', icon: 'net', price: p.net, unit: '', image: moskitki },
  { key: 'dovodyachi', icon: 'closer', price: p.closer, unit: '', image: dovodyachi },
];
export type ServiceKey = 'install' | 'repair' | 'balkony' | 'glass' | 'moskitki' | 'dovodyachi';

const problemIcons: [GlyphName, number, 'm' | 'm2' | ''][] = [['seal', p.seal, 'm'], ['handle', p.handle, ''], ['drops', p.glass, 'm2'], ['sash', p.adjust, '']];
const promiseIcons: GlyphName[] = ['call', 'visit', 'tools', 'shield'];
const stepIcons: GlyphName[] = ['call', 'visit', 'contract', 'pay'];

const units = {
  uk: { '': 'грн', m: 'грн/м', m2: 'грн/м²', from: 'від' },
  ru: { '': 'грн', m: 'грн/м', m2: 'грн/м²', from: 'от' },
  en: { '': 'UAH', m: 'UAH/m', m2: 'UAH/m²', from: 'from' },
};

interface Texts {
  title: string;
  description: string;
  h1: string;
  intro: string;
  spots: [label: string, work: string][];
  problemsTitle: string;
  problemsAsk: [before: string, link: string, after: string];
  problems: [name: string, text: string][];
  servicesTitle: string;
  services: Record<ServiceKey, [title: string, text: string, alt: string]>;
  offers: [title: string, text: string][];
  promises: [big: string, small: string, text: string][];
  worksTitle: string;
  worksText: string;
  works: [title: string, text: string][];
  flatAlt: [before: string, after: string];
  stepsTitle: string;
  stepsText: string;
  steps: [title: string, time: string, text: string][];
  brands: [string, string];
  reviewsTitle: string;
  reviews: [name: string, who: string, text: string][];
}

const uk: Texts = {
  title: 'Встановлення та ремонт вікон у Києві — UWS',
  description: 'Встановлення металопластикових вікон, дверей і балконів у Києві. Ремонт, регулювання, заміна фурнітури та склопакетів. Гарантія до 5 років.',
  h1: 'Встановлення та ремонт вікон у Києві',
  intro: 'Позначте, що зламалося, і одразу побачите орієнтовну ціну.',
  spots: [['Дме з вікна', 'Новий ущільнювач'], ['Не зачиняється', 'Регулювання стулки'], ['Зламалася ручка', 'Нова ручка'], ['Тріснуло скло', 'Новий склопакет'], ['Старе підвіконня', 'Лише монтаж']],
  problemsTitle: 'Часті проблеми з вікнами',
  problemsAsk: ['Не знайшли свою? ', 'Зателефонуйте', ', майстер підкаже.'],
  problems: [
    ['Дме з вікна', 'Знаходимо всі місця продування, міняємо ущільнювач на сертифікований EPDM і налаштовуємо зимовий притиск. Вікно знову стає герметичним.'],
    ['Скрипить або прокручується ручка', 'Відновлюємо механізм без заміни вікна. Якщо деталь зношена, ставимо MACO, Roto, GU або Siegenia. Чистка та змащування у подарунок.'],
    ['Вікна «плачуть»', 'Прибираємо причину вологи: міняємо холодний склопакет на енергозберігаючий або встановлюємо приточний клапан Air-Box.'],
    ['Вікно зависло у двох положеннях', 'Не закривайте його силою. Майстер приїде протягом 1–2 годин, відкриє вікно без пошкодження профілю та скла й усуне причину.'],
  ],
  servicesTitle: 'Послуги та ціни',
  services: {
    install: ['Встановлення вікон та дверей', 'Монтаж енергоефективних систем за стандартами ДСТУ.', 'Монтаж вікон у приватному будинку'],
    repair: ['Ремонт вікон та дверей', 'Усуваємо протяги, міняємо фурнітуру, регулюємо стулки.', 'Майстер регулює фурнітуру вікна'],
    balkony: ['Балкони та лоджії', 'Скління, утеплення та внутрішнє оздоблення.', 'Скління балконів багатоповерхового будинку'],
    glass: ['Заміна склопакетів', 'Замість розбитих або холодних ставимо енергозберігаючі.', 'Майстер перевіряє встановлене вікно'],
    moskitki: ['Москітні сітки', 'Рамкові, дверні та «Антикішка» за вашими розмірами.', 'Готові рамкові москітні сітки'],
    dovodyachi: ['Доводчики для дверей', 'Підбір і монтаж на пластикові та металеві двері.', 'Доводчик на вхідних дверях'],
  },
  offers: [
    ['Приймаємо єВідновлення', 'Готуємо документи й приймаємо оплату карткою програми'],
    ['Сітки в подарунок', 'На всі вікна, якщо замовляєте від 3 вікон «під ключ»'],
    ['Знижка 10–15%', 'Пенсіонерам, багатодітним сім’ям і військовим ЗСУ за посвідченням'],
  ],
  promises: [
    ['15 хв', 'до дзвінка майстра', 'За фото чи відео назвемо орієнтовну ціну.'],
    ['0 грн', 'за виїзд при договорі', 'Вартість записуємо в кошторис до початку робіт.'],
    ['90%', 'ремонтів за один візит', 'Запчастини беремо з власного складу.'],
    ['До 5 років', 'гарантія', 'На роботи та встановлені комплектуючі.'],
  ],
  worksTitle: 'До і після',
  worksText: 'Фото з наших об’єктів. Потягніть повзунок, щоб порівняти.',
  works: [
    ['Скління балкона', 'Відкритий балкон закрили панорамною конструкцією з дверима.'],
    ['Скляні перегородки в офісі', 'Двері та перегородки розділили робочий простір.'],
    ['Нове вікно у квартирі', 'Від розібраного прорізу до готових укосів і підвіконня.'],
  ],
  flatAlt: ['Порожній віконний проріз у квартирі', 'Нове тристулкове вікно в тому самому прорізі'],
  stepsTitle: 'Ціна відома до початку робіт',
  stepsText: 'Від заявки до підписаного акта чотири кроки.',
  steps: [
    ['Заявка', '15 хвилин', 'Телефонуємо, радимо рішення та погоджуємо зручний час.'],
    ['Виїзд майстра', '1–2 години або наступний день', 'Діагностика, замір і точний кошторис на місці.'],
    ['Договір', 'До початку робіт', 'Фіксуємо ціну, терміни та гарантійні зобов’язання.'],
    ['Робота й оплата', 'Після виконання або поетапно', 'Ви перевіряєте результат, підписуємо акт. Гарантія до 5 років.'],
  ],
  brands: ['Профіль', 'Фурнітура'],
  reviewsTitle: 'Відгуки клієнтів',
  reviews: [
    ['Анна', 'Власниця квартири в Києві', 'Майстер приїхав вчасно, швидко діагностував причину протягу та замінив ущільнювач. У квартирі одразу стало тепліше.'],
    ['Марина', 'Власниця приватного будинку', 'Потрібне було регулювання всіх вікон у будинку після зими. Роботу виконали акуратно, без пилу та бруду. Вікна закриваються як нові.'],
    ['Олена', 'Офіс у центрі Києва', 'Зламалася фурнітура на балконних дверях, майстер замінив її на посилену MACO. Тепер немає проблем із закриванням.'],
    ['Віталій', 'Власник гаража', 'Звертався для заміни розбитого склопакета. Зробили все за один день. Швидко, професійно, з гарантією.'],
  ],
};

const ru: Texts = {
  title: 'UWS — Установка и Ремонт Окон Киев | Регулировка Пластиковых Окон',
  description: 'Установка металлопластиковых окон, дверей, балконов в Киеве. Ремонт, регулировка, замена фурнитуры, уплотнителя, стеклопакетов. Гарантия до 5 лет.',
  h1: 'Установка и ремонт окон в Киеве',
  intro: 'Отметьте, что сломалось, и сразу увидите ориентировочную цену.',
  spots: [['Дует из окна', 'Новый уплотнитель'], ['Не закрывается', 'Регулировка створки'], ['Сломалась ручка', 'Новая ручка'], ['Треснуло стекло', 'Новый стеклопакет'], ['Старый подоконник', 'Только монтаж']],
  problemsTitle: 'Частые проблемы с окнами',
  problemsAsk: ['Не нашли свою? ', 'Позвоните', ', мастер подскажет.'],
  problems: [
    ['Дует из окна', 'Находим все места продувания, меняем уплотнитель на сертифицированный EPDM и настраиваем зимний прижим. Окно снова становится герметичным.'],
    ['Скрипит или прокручивается ручка', 'Восстанавливаем механизм без замены окна. Если деталь изношена, ставим MACO, Roto, GU или Siegenia. Чистка и смазка в подарок.'],
    ['Окна «плачут»', 'Убираем причину влаги: меняем холодный стеклопакет на энергосберегающий или ставим приточный клапан Air-Box.'],
    ['Окно зависло в двух положениях', 'Не закрывайте его силой. Мастер приедет в течение 1–2 часов, откроет окно без повреждения профиля и стекла и устранит причину.'],
  ],
  servicesTitle: 'Услуги и цены',
  services: {
    install: ['Установка окон и дверей', 'Монтаж энергоэффективных систем по стандартам ДСТУ.', 'Монтаж окон в частном доме'],
    repair: ['Ремонт окон и дверей', 'Устраняем сквозняки, меняем фурнитуру, регулируем створки.', 'Мастер регулирует фурнитуру окна'],
    balkony: ['Балконы и лоджии', 'Остекление, утепление и внутренняя отделка.', 'Остекление балконов многоэтажного дома'],
    glass: ['Замена стеклопакетов', 'Вместо разбитых или холодных ставим энергосберегающие.', 'Мастер проверяет установленное окно'],
    moskitki: ['Москитные сетки', 'Рамочные, дверные и «Антикошка» по вашим размерам.', 'Готовые рамочные москитные сетки'],
    dovodyachi: ['Доводчики для дверей', 'Подбор и монтаж на пластиковые и металлические двери.', 'Доводчик на входной двери'],
  },
  offers: [
    ['Принимаем єВідновлення', 'Готовим документы и принимаем оплату картой программы'],
    ['Сетки в подарок', 'На все окна, если заказываете от 3 окон «под ключ»'],
    ['Скидка 10–15%', 'Пенсионерам, многодетным семьям и военным ВСУ по удостоверению'],
  ],
  promises: [
    ['15 мин', 'до звонка мастера', 'По фото или видео назовём ориентировочную цену.'],
    ['0 грн', 'за выезд при договоре', 'Стоимость записываем в смету до начала работ.'],
    ['90%', 'ремонтов за один визит', 'Запчасти берём с собственного склада.'],
    ['До 5 лет', 'гарантия', 'На работы и установленные комплектующие.'],
  ],
  worksTitle: 'До и после',
  worksText: 'Фото с наших объектов. Потяните ползунок, чтобы сравнить.',
  works: [
    ['Остекление балкона', 'Открытый балкон закрыли панорамной конструкцией с дверью.'],
    ['Стеклянные перегородки в офисе', 'Двери и перегородки разделили рабочее пространство.'],
    ['Новое окно в квартире', 'От разобранного проёма до готовых откосов и подоконника.'],
  ],
  flatAlt: ['Пустой оконный проём в квартире', 'Новое трёхстворчатое окно в том же проёме'],
  stepsTitle: 'Цена известна до начала работ',
  stepsText: 'От заявки до подписанного акта четыре шага.',
  steps: [
    ['Заявка', '15 минут', 'Звоним, советуем решение и согласовываем удобное время.'],
    ['Выезд мастера', '1–2 часа или следующий день', 'Диагностика, замер и точная смета на месте.'],
    ['Договор', 'До начала работ', 'Фиксируем цену, сроки и гарантийные обязательства.'],
    ['Работа и оплата', 'После выполнения или поэтапно', 'Вы проверяете результат, подписываем акт. Гарантия до 5 лет.'],
  ],
  brands: ['Профиль', 'Фурнитура'],
  reviewsTitle: 'Отзывы клиентов',
  reviews: [
    ['Анна', 'Владелица квартиры в Киеве', 'Мастер приехал вовремя, быстро нашёл причину сквозняка и заменил уплотнитель. В квартире сразу стало теплее.'],
    ['Марина', 'Владелица частного дома', 'Нужна была регулировка всех окон в доме после зимы. Работу выполнили аккуратно, без пыли и грязи. Окна закрываются как новые.'],
    ['Елена', 'Офис в центре Киева', 'Сломалась фурнитура на балконной двери, мастер заменил её на усиленную MACO. Теперь нет проблем с закрыванием.'],
    ['Виталий', 'Владелец гаража', 'Обращался для замены разбитого стеклопакета. Сделали всё за один день. Быстро, профессионально, с гарантией.'],
  ],
};

const en: Texts = {
  title: 'UWS — Window Installation & Repair Kyiv | uPVC Window Adjustment',
  description: 'uPVC window, door and balcony installation in Kyiv. Repair, adjustment, hardware and seal replacement, glass unit replacement. Warranty up to 5 years.',
  h1: 'Window installation and repair in Kyiv',
  intro: 'Mark what is broken and see an approximate price.',
  spots: [['Draughty window', 'New seal'], ['Does not close', 'Sash adjustment'], ['Broken handle', 'New handle'], ['Cracked glass', 'New glass unit'], ['Old window sill', 'Fitting only']],
  problemsTitle: 'Common window problems',
  problemsAsk: ['Not on the list? ', 'Call us', ' and a technician will help.'],
  problems: [
    ['Draughty window', 'We find every leak, replace the seal with certified EPDM and set the winter pressure. The window becomes airtight again.'],
    ['Handle creaks or spins', 'We restore the mechanism without replacing the window. Worn parts are replaced with MACO, Roto, GU or Siegenia. Cleaning and lubrication are free.'],
    ['Condensation on the glass', 'We remove the cause: replace a cold glass unit with an energy-saving one or fit an Air-Box ventilation valve.'],
    ['Sash stuck in two positions', 'Do not force it shut. A technician arrives within 1–2 hours, opens the window without damaging the frame or glass and fixes the cause.'],
  ],
  servicesTitle: 'Services and prices',
  services: {
    install: ['Window and door installation', 'Energy-efficient systems fitted to DSTU standards.', 'Window installation in a private house'],
    repair: ['Window and door repair', 'We stop draughts, replace hardware and adjust sashes.', 'Technician adjusting window hardware'],
    balkony: ['Balconies and loggias', 'Glazing, insulation and interior finishing.', 'Glazed balconies of an apartment block'],
    glass: ['Glass unit replacement', 'Energy-saving units instead of broken or cold ones.', 'Technician checking an installed window'],
    moskitki: ['Mosquito nets', 'Frame, door and anti-cat nets made to your size.', 'Finished mosquito net frames'],
    dovodyachi: ['Door closers', 'Selection and fitting for uPVC and metal doors.', 'Door closer on an entrance door'],
  },
  offers: [
    ['yeVidnovlennya accepted', 'We prepare the documents and accept the programme card'],
    ['Free mosquito nets', 'For every window when you order 3 or more turnkey windows'],
    ['10–15% discount', 'For pensioners, large families and the Armed Forces with an ID'],
  ],
  promises: [
    ['15 min', 'until a technician calls', 'We estimate the price from a photo or video.'],
    ['0 UAH', 'for the visit with a contract', 'The price goes into the estimate before work starts.'],
    ['90%', 'of repairs in one visit', 'Parts come from our own stock.'],
    ['Up to 5 years', 'warranty', 'On the work and installed parts.'],
  ],
  worksTitle: 'Before and after',
  worksText: 'Photos from our projects. Drag the slider to compare.',
  works: [
    ['Balcony glazing', 'An open balcony closed with a panoramic structure and a door.'],
    ['Glass partitions in an office', 'Doors and partitions divided the workspace.'],
    ['New window in a flat', 'From a bare opening to finished reveals and a sill.'],
  ],
  flatAlt: ['Empty window opening in a flat', 'New three-sash window in the same opening'],
  stepsTitle: 'You know the price before work starts',
  stepsText: 'Four steps from request to signed certificate.',
  steps: [
    ['Request', '15 minutes', 'We call, suggest a solution and agree on a time.'],
    ['Technician visit', '1–2 hours or the next day', 'Inspection, measurements and an exact estimate on site.'],
    ['Contract', 'Before work starts', 'We fix the price, dates and warranty terms.'],
    ['Work and payment', 'After completion or in stages', 'You check the result and we sign the certificate. Warranty up to 5 years.'],
  ],
  brands: ['Profiles', 'Hardware'],
  reviewsTitle: 'Client reviews',
  reviews: [
    ['Anna', 'Apartment owner in Kyiv', 'The technician came on time, quickly found the cause of the draught and replaced the seal. The flat got warmer straight away.'],
    ['Marina', 'Private house owner', 'All the windows in the house needed adjusting after winter. The work was neat, with no dust or dirt. The windows close like new.'],
    ['Olena', 'Office in central Kyiv', 'The hardware on the balcony door broke, and the technician replaced it with reinforced MACO. No more trouble closing it.'],
    ['Vitaliy', 'Garage owner', 'I needed a broken glass unit replaced. Everything was done in one day. Fast, professional and with a warranty.'],
  ],
};

export const homeOf = (lang: Lang) => {
  const t = { uk, ru, en }[lang];
  const u = units[lang];
  const money = (sum: number, unit: '' | 'm' | 'm2' = '') => `${u.from} ${sum} ${u[unit]}`;
  const prefix = lang === 'uk' ? '' : `/${lang}`;
  return {
    ...t,
    minOrder: p.minOrder,
    from: money,
    uah: u[''],
    prefix,
    spots: spotBase.map((s, i) => ({ ...s, label: t.spots[i][0], work: t.spots[i][1] })),
    problems: t.problems.map(([name, text], i) => ({ name, text, icon: problemIcons[i][0], price: money(problemIcons[i][1], problemIcons[i][2]) })),
    services: serviceBase.map((s) => ({
      ...s,
      title: t.services[s.key][0],
      text: t.services[s.key][1],
      alt: t.services[s.key][2],
      price: money(s.price, s.unit),
      href: `${prefix}/service-details-${s.key}/`,
    })),
    promises: t.promises.map(([big, small, text], i) => ({ icon: promiseIcons[i], big, small, text })),
    /** Порядок роботи зі сторінки /conditions */
    steps: t.steps.map(([title, time, text], i) => ({ icon: stepIcons[i], title, time, text })),
    brands: [
      [t.brands[0], ['REHAU', 'Salamander', 'WDS']],
      [t.brands[1], ['MACO', 'Roto', 'GU', 'Siegenia']],
    ] as [string, string[]][],
  };
};
