import { placeOf, track } from './analytics';

const PROXY_URL = 'https://tg-proxy-master.tim21102025.workers.dev';
const MAX_FILES = 10;

const texts = {
  uk: {
    from: 'від', uah: 'грн', min: 'Мінімальне замовлення', today: 'сьогодні', tomorrow: 'завтра', at: 'о', after: 'після',
    open: 'Зараз працюємо, до', openShort: 'Працюємо до', closed: 'Зараз зачинено, відкриємось', closedShort: 'Відкриємось',
    soon: 'Зателефонуємо протягом 15\u00a0хвилин', call: 'Зателефонуємо',
  },
  ru: {
    from: 'от', uah: 'грн', min: 'Минимальный заказ', today: 'сегодня', tomorrow: 'завтра', at: 'в', after: 'после',
    open: 'Сейчас работаем, до', openShort: 'Работаем до', closed: 'Сейчас закрыто, откроемся', closedShort: 'Откроемся',
    soon: 'Позвоним в течение 15\u00a0минут', call: 'Позвоним',
  },
  en: {
    from: 'from', uah: 'UAH', min: 'Minimum order', today: 'today', tomorrow: 'tomorrow', at: 'at', after: 'after',
    open: 'Open now, until', openShort: 'Open until', closed: 'Closed now, open', closedShort: 'Open',
    soon: 'We will call within 15\u00a0minutes', call: 'We will call',
  },
};
const say = texts[document.documentElement.lang as keyof typeof texts] ?? texts.uk;

/* Сторінки зібрані заздалегідь, тож рік у підвалі оновлюємо в браузері */
for (const year of document.querySelectorAll('[data-year]')) year.textContent = String(new Date().getFullYear());

/* Меню */
const menu = document.querySelector<HTMLDialogElement>('#menu');
document.querySelector('[data-menu-open]')?.addEventListener('click', () => menu?.showModal());
menu?.addEventListener('click', (e) => {
  const target = e.target as Element;
  if (target === menu || target.closest('a, [data-menu-close]')) menu.close();
});

/* Випадні списки: закриваємо по кліку поза ними та по Escape */
const drops = [...document.querySelectorAll<HTMLDetailsElement>('details[data-drop]')];
document.addEventListener('click', (e) => {
  for (const d of drops) if (!d.contains(e.target as Node) || (e.target as Element).closest('[data-drop] a')) d.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  for (const d of drops) {
    if (!d.open) continue;
    d.open = false;
    d.querySelector('summary')?.focus();
  }
});

/* Тема: якщо вибір збігся із системним, знову слідуємо за системою */
const systemDark = matchMedia('(prefers-color-scheme: dark)');
for (const btn of document.querySelectorAll('[data-theme-toggle]')) {
  btn.addEventListener('click', () => {
    const root = document.documentElement;
    const isDark = root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches;
    const next = isDark ? 'light' : 'dark';
    const followsSystem = (next === 'dark') === systemDark.matches;
    const apply = () => {
      if (followsSystem) delete root.dataset.theme;
      else root.dataset.theme = next;
    };
    try {
      if (followsSystem) localStorage.removeItem('theme');
      else localStorage.setItem('theme', next);
    } catch {
      // Сховище недоступне: тема діятиме до перезавантаження
    }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !calm) document.startViewTransition(apply);
    else apply();
    track('theme_change', { theme: next });
  });
}

/* Калькулятор: чекбокси керують розрахунком і малюнком, позначки на вікні лише перемикають їх */
const picker = document.querySelector<HTMLElement>('[data-picker]');
if (picker) {
  const min = Number(picker.dataset.min);
  const boxes = [...picker.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  const total = picker.querySelector<HTMLElement>('[data-total]')!;
  const hint = picker.querySelector<HTMLElement>('[data-hint]')!;
  const hintText = hint.textContent;
  const quick = document.querySelector<HTMLElement>('[data-quick-lead]');
  const quickText = quick?.textContent ?? '';
  const mark = (id: string) => picker.querySelector<HTMLElement>(`[data-mark="${id}"]`);

  const update = () => {
    const chosen = boxes.filter((b) => b.checked);
    const raw = chosen.reduce((sum, b) => sum + Number(b.dataset.price), 0);
    const money = `${say.from} ${Math.max(min, raw)} ${say.uah}`;
    total.textContent = money;
    picker.dataset.sum = String(chosen.length ? Math.max(min, raw) : 0);
    hint.textContent = chosen.length && raw < min ? `${say.min} ${min} ${say.uah}` : hintText;
    if (quick) quick.textContent = chosen.length ? `${quickText} · ${Math.max(min, raw)} ${say.uah}` : quickText;
    for (const b of boxes) {
      picker.classList.toggle(`has-${b.value}`, b.checked);
      mark(b.value)?.classList.toggle('on', b.checked);
    }
    const summary = chosen.length ? `${chosen.map((b) => b.dataset.work).join(', ')}: ${money}` : '';
    for (const input of document.querySelectorAll<HTMLInputElement>('[name="estimate"]')) input.value = summary;
    for (const chip of document.querySelectorAll<HTMLElement>('[data-estimate]')) {
      chip.hidden = !summary;
      chip.querySelector('[data-estimate-text]')!.textContent = summary;
    }
  };

  for (const box of boxes) {
    const row = box.closest('label')!;
    const dot = mark(box.value);
    box.addEventListener('change', () => {
      update();
      track('window_problem_select', { problem: box.value, state: box.checked ? 'on' : 'off', estimate: Number(picker.dataset.sum) });
    });
    dot?.addEventListener('click', () => box.click());
    for (const [from, to] of [[row, dot], [dot, row]]) {
      from?.addEventListener('pointerenter', () => to?.classList.add('hot'));
      from?.addEventListener('pointerleave', () => to?.classList.remove('hot'));
    }
  }
  // Браузер міг відновити вибір після повернення на сторінку
  update();
}

/* Порівняння «до і після» */
for (const range of document.querySelectorAll<HTMLInputElement>('[data-compare] input')) {
  range.addEventListener('change', () => track('compare_slide', { project: range.parentElement!.dataset.compare! }), { once: true });
  range.addEventListener('input', () => range.parentElement!.style.setProperty('--p', `${range.value}%`));
}

/* Фото на весь екран */
const zoom = document.querySelector<HTMLDialogElement>('#zoom');
for (const btn of document.querySelectorAll<HTMLElement>('[data-zoom]')) {
  btn.addEventListener('click', () => {
    const img = zoom!.querySelector('img')!;
    img.width = Number(btn.dataset.w);
    img.height = Number(btn.dataset.h);
    img.src = btn.dataset.zoom!;
    img.alt = btn.querySelector('img')!.alt;
    zoom!.showModal();
    track('photo_zoom', { photo: img.alt });
  });
}
zoom?.addEventListener('click', () => zoom.close());

/* Прайс: фото послуги поруч зі списком */
const stage = document.querySelectorAll<HTMLElement>('[data-stage] img');
const serviceRows = document.querySelectorAll<HTMLElement>('[data-service]');
serviceRows.forEach((row, i) => {
  const show = () => {
    stage.forEach((img, n) => img.classList.toggle('on', n === i));
    serviceRows.forEach((r) => r.classList.toggle('on', r === row));
  };
  row.addEventListener('pointerenter', show);
  row.addEventListener('focusin', show);
});

/* Блог: фільтр за темою. Посилання виду /blog/?category=… відкривають одразу потрібну */
const filter = document.querySelector<HTMLElement>('[data-blog-filter]');
if (filter) {
  const buttons = [...filter.querySelectorAll('button')];
  const pick = (button: HTMLButtonElement) => {
    const topic = button.dataset.category!;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    document.querySelectorAll<HTMLElement>('[data-blog-grid] > li').forEach((card) => (card.hidden = Boolean(topic) && card.dataset.category !== topic));
  };
  buttons.forEach((b) => b.addEventListener('click', () => pick(b)));
  const asked = new URLSearchParams(location.search).get('category')?.toLowerCase();
  const match = asked && buttons.find((b) => b.dataset.category!.toLowerCase() === asked);
  if (match) pick(match);
}

/* Зміст сторінки підсвічує розділ, який зараз читають */
const spies = [...document.querySelectorAll<HTMLAnchorElement>('[data-spy]')];
if (spies.length) {
  const targets = spies.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let current = -1;
  const spy = () => {
    const next = Math.max(0, targets.findLastIndex((el) => el && el.getBoundingClientRect().top < 180));
    if (next === current) return;
    spies[current]?.removeAttribute('aria-current');
    current = next;
    spies[current].setAttribute('aria-current', 'true');
    // На телефоні розділи стоять у рядку: поточний прокручуємо в поле зору
    const row = spies[current].closest<HTMLElement>('.side');
    if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: spies[current].offsetLeft - 20 });
  };
  addEventListener('scroll', spy, { passive: true });
  spy();
}

/* Графік: показуємо, чи працюємо зараз за київським часом, і чесно обіцяємо час дзвінка */
const kyiv = () => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kiev', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')), time: Number(get('hour')) + Number(get('minute')) / 60 };
};
const hoursOf = (day: number) => (day === 0 || day === 6 ? [10, 17] : [9, 19]);
const showStatus = () => {
  const { day, time } = kyiv();
  const [from, to] = hoursOf(day);
  const isOpen = time >= from && time < to;
  const early = time < from;
  const next = `${early ? say.today : say.tomorrow} ${say.at} ${String(early ? from : hoursOf((day + 1) % 7)[0]).padStart(2, '0')}:00`;
  const set = (selector: string, text: string) => document.querySelectorAll(selector).forEach((el) => (el.textContent = text));
  set('[data-status]', isOpen ? `${say.open} ${to}:00` : `${say.closed} ${next}`);
  set('[data-status-short]', isOpen ? `${say.openShort} ${to}:00` : `${say.closedShort} ${next}`);
  set('[data-callback-time]', isOpen ? say.soon : `${say.call} ${early ? say.today : say.tomorrow} ${say.after} ${next.slice(-5)}`);
  document.querySelectorAll('.status').forEach((el) => el.classList.toggle('open', isOpen));
};
showStatus();
setInterval(showStatus, 60_000);

/* Кнопки виклику відкривають форму одразу, без прокрутки через усю сторінку */
const leadDialog = document.querySelector<HTMLDialogElement>('#lead-dialog');
let ctaSource = '';
document.addEventListener('click', (e) => {
  const cta = (e.target as Element).closest('a[href="#get-started"]');
  if (!cta || !leadDialog || (e as MouseEvent).ctrlKey || (e as MouseEvent).metaKey) return;
  e.preventDefault();
  const names: Record<string, string> = { header: 'шапка', mobile_bar: 'нижня панель', dock: 'закріплена кнопка', menu: 'меню', process: 'етапи роботи', features: 'проблеми', hero: 'калькулятор', top: 'верх сторінки', band: 'блок посеред сторінки', prices: 'ціни' };
  ctaSource = names[placeOf(cta)] ?? placeOf(cta);
  menu?.close();
  leadDialog.showModal();
  leadDialog.querySelector<HTMLInputElement>('[name="phone"]')?.focus({ preventScroll: true });
});
leadDialog?.addEventListener('click', (e) => {
  if (e.target === leadDialog || (e.target as Element).closest('[data-close]')) leadDialog.close();
});

/* Закріплена кнопка зникає там, де вже видно форму, і не перекриває її */
const dock = document.querySelector<HTMLElement>('[data-dock]');
const leadSection = document.querySelector('#get-started');
if (dock && leadSection) {
  new IntersectionObserver(([entry]) => dock.classList.toggle('away', entry.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(leadSection);
  const onScroll = () => {
    dock.classList.toggle('past', scrollY > 500);
    dock.classList.toggle('far', scrollY > 1200);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  dock.querySelector('[data-to-top]')!.addEventListener('click', () => scrollTo({ top: 0 }));
}

/* Форма заявки */
const toLocalPhone = (value: string) => value.replace(/\D/g, '').replace(/^38(?=0\d{9}$)/, '');

for (const form of document.querySelectorAll<HTMLFormElement>('[data-lead-form]')) {
  const field = <T extends Element>(selector: string) => form.querySelector<T>(selector)!;
  const phone = field<HTMLInputElement>('[name="phone"]');
  const fileInput = field<HTMLInputElement>('[type="file"]');
  const list = field<HTMLElement>('[data-files]');
  const button = field<HTMLButtonElement>('[type="submit"]');
  const error = field<HTMLElement>('[data-error]');
  const done = form.parentElement!.querySelector<HTMLElement>('[data-done]')!;
  const formId = form.closest('dialog') ? 'lead-dialog' : 'get-started';
  let files: File[] = [];

  const name = field<HTMLInputElement>('[name="name"]');
  const checks: [HTMLInputElement, () => boolean][] = [
    [phone, () => /^0\d{9}$/.test(toLocalPhone(phone.value))],
  ];
  phone.addEventListener('input', () => phone.toggleAttribute('data-valid', checks[0][1]()));
  const showState = (control: HTMLInputElement, valid: boolean) => {
    control.setAttribute('aria-invalid', String(!valid));
    form.querySelector<HTMLElement>(`#${control.id}-error`)!.hidden = valid;
  };
  for (const [control, valid] of checks) {
    // Помилку показуємо після виходу з поля, а прибираємо одразу, щойно виправлено
    control.addEventListener('blur', () => control.value && showState(control, valid()));
    control.addEventListener('input', () => {
      if (control.getAttribute('aria-invalid') === 'true' && valid()) showState(control, true);
    });
  }

  const renderFiles = () => {
    list.replaceChildren(
      ...files.map((file) => {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = `${file.name} ×`;
        remove.setAttribute('aria-label', `${form.dataset.removeFile} ${file.name}`);
        remove.addEventListener('click', () => {
          files = files.filter((f) => f !== file);
          renderFiles();
        });
        return remove;
      }),
    );
  };
  fileInput.addEventListener('change', () => {
    files = [...files, ...(fileInput.files ?? [])].slice(0, MAX_FILES);
    fileInput.value = '';
    renderFiles();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    if (data.get('hp_field') || button.getAttribute('aria-busy') === 'true') return;
    const wrong = checks.filter(([control, valid]) => {
      const ok = valid();
      showState(control, ok);
      return !ok;
    });
    if (wrong.length) {
      for (const [control] of wrong) track('lead_form_error', { form: formId, field: control.name });
      wrong[0][0].focus();
      return;
    }

    const lead = {
      name: name.value.trim() || 'Не вказано',
      phone: toLocalPhone(phone.value),
      message:
        [
          data.get('estimate') && `Розрахунок на сайті: ${data.get('estimate')}`,
          String(data.get('message')).trim(),
          `Дизайн сайту: НОВИЙ\nЗвідки: ${location.pathname.replace(/^\/new/, '')}, ${form.closest('dialog') ? ctaSource : 'форма на сторінці'}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
    };
    button.setAttribute('aria-busy', 'true');
    error.hidden = true;

    try {
      let request: RequestInit;
      if (files.length) {
        const body = new FormData();
        for (const file of files) body.append('files', file);
        for (const [key, value] of Object.entries(lead)) body.append(key, value);
        body.append('is_album', 'true');
        request = { method: 'POST', body };
      } else {
        request = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...lead, is_album: 'false' }),
        };
      }
      const result = await (await fetch(PROXY_URL, request)).json();
      if (!result.ok) throw new Error(result.description || 'Server error');

      track('contact_form_submit', { form_location: location.pathname });
      track('generate_lead', { form_location: location.pathname, form: formId, cta: ctaSource, estimate: Number(picker?.dataset.sum ?? 0), files: files.length });
      form.reset();
      phone.removeAttribute('data-valid');
      files = [];
      renderFiles();
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch (err) {
      console.error('Lead form:', err);
      track('lead_send_error', { form: formId });
      error.hidden = false;
    } finally {
      button.removeAttribute('aria-busy');
    }
  });
}

/* GA4: кліки по телефонах, пошті та месенджерах */
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (!link) return;
  const { href } = link;
  const page_path = location.pathname;
  if (href.startsWith('tel:')) track('phone_click', { phone_number: href.slice(4), page_path });
  else if (href.startsWith('mailto:')) track('email_click', { email: href.slice(7), page_path });
  else {
    const messenger = href.startsWith('viber:') ? 'viber' : href.includes('//t.me/') ? 'telegram' : href.includes('//wa.me/') ? 'whatsapp' : '';
    if (messenger) track('messenger_click', { messenger_type: messenger, page_path });
  }
});

export {};
