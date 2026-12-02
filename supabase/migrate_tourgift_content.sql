-- MARTA tour gift page copy, edited from Website copy in the dashboard.
-- Safe to re-run: existing edits are left as they are.

insert into public.site_content (key, value, section, label, field_type, sort_order)
values
  ('tourgift.seo_title', 'Free tour gift — New Creation Living', 'Landing pages', 'Google title', 'text', 920),
  (
    'tourgift.seo_description',
    'Tour New Creation Living and leave with a $20 MARTA card, a $20 Gift Card for Gas, or a package kit with a tire inflator, car charger, and phone mount.',
    'Landing pages',
    'Google description',
    'textarea',
    921
  ),
  ('tourgift.kicker', 'Free tour gift', 'Landing pages', 'Small line above the headline', 'text', 922),
  (
    'tourgift.headline',
    E'We''ll *pay you*\nto tour our homes',
    'Landing pages',
    'Headline. One line per row. *asterisks* stand out.',
    'textarea',
    923
  ),
  (
    'tourgift.who',
    'New Creation Living provides sober living homes for men in recovery from substance abuse.',
    'Landing pages',
    'Who the homes are for',
    'textarea',
    924
  ),
  (
    'tourgift.lead',
    'Come see the house. Leave with a $20 MARTA card, a $20 Gift Card for Gas, or a package kit.',
    'Landing pages',
    'Line under that',
    'textarea',
    925
  ),
  ('tourgift.pick', 'Pick one', 'Landing pages', 'Label above the gift list', 'text', 926),
  (
    'tourgift.gifts',
    E'$20 MARTA card\n$20 Gift Card for Gas\nPackage kit with tire inflator, car charger, and phone mount',
    'Landing pages',
    'Gifts (one per line)',
    'list',
    927
  ),
  ('tourgift.stamp', 'Free', 'Landing pages', 'Stamp on the ticket', 'text', 928),
  ('tourgift.stamp_note', 'Yours when you tour', 'Landing pages', 'Line next to the stamp', 'text', 929),
  ('tourgift.cta', 'Claim my tour gift', 'Landing pages', 'Button', 'text', 930),
  (
    'tourgift.aside',
    'No lease. No deposit. You are only coming to look.',
    'Landing pages',
    'Line under the button',
    'text',
    931
  ),
  (
    'tourgift.steps',
    E'Request a tour\nRequest a tour. It takes less than a minute.\n\nTour Scheduling\nOnce approved, we will call/email with tour date and time.\n\nLeave\nLeave with a $20 MARTA card, a $20 Gift Card for Gas, or a package kit.',
    'Landing pages',
    'Steps. First line is the title, the next line is the description. A blank line starts the next step.',
    'textarea',
    932
  ),
  (
    'tourgift.includes',
    E'Furnished Room with Personalized Access\nWater, Gas & Electricity\nWifi & Laundry Included\nHigh-End Finishes & High Standard of Living\nSober & Drug-Free Environment\nAccess to Public Transportation\nCommunity Support\nEmployment Assistance\nBenefits Navigation\nCommunity Connections\nOn-Site Management and More!',
    'Landing pages',
    'What the home includes (one per line)',
    'list',
    933
  ),
  (
    'tourgift.fine_print',
    'One gift per person who completes a tour. Call (404) 731-2371.',
    'Landing pages',
    'Fine print. A phone number in this line stays tappable.',
    'textarea',
    934
  )
on conflict (key) do nothing;
