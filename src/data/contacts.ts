export const phones = [
  { href: 'tel:+380660575202', label: '066 057-52-02', operator: 'Vodafone' },
  { href: 'tel:+380989478772', label: '098 947-87-72', operator: 'Kyivstar' },
  { href: 'tel:+380633664769', label: '063 366-47-69', operator: 'Lifecell' },
];

export const messengers = [
  { href: 'viber://chat?number=%2B380988249039', label: 'Viber' },
  { href: 'https://t.me/+380988249039', label: 'Telegram' },
  { href: 'https://wa.me/380988249039', label: 'WhatsApp' },
];

export const email = 'uws.kyiv@gmail.com';

export const openingHours = [
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '09:00',
    closes: '19:00',
  },
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Saturday', 'Sunday'],
    opens: '10:00',
    closes: '17:00',
  },
];
