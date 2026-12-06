-- Application form wording, edited from Website copy.
-- Safe to re-run. Existing edits are left as they are.

insert into public.site_content (key, value, section, label, field_type, sort_order)
values
  ('apply.ack', 'New Creation Living provides housing for sober living adults.', 'Application form', 'About you — Acknowledgement before the name', 'textarea', 2100),
  ('apply.verify', 'We have systems to verify all information. Applicants who enter inaccurate or false information will automatically be denied and blocked.', 'Application form', 'About you — Accuracy notice', 'textarea', 2101),
  ('apply.first_name', 'First name', 'Application form', 'About you — First name', 'text', 2102),
  ('apply.last_name', 'Last name', 'Application form', 'About you — Last name', 'text', 2103),
  ('apply.phone', 'Phone number', 'Application form', 'About you — Phone', 'text', 2104),
  ('apply.email', 'Email address', 'Application form', 'About you — Email', 'text', 2105),
  ('apply.dob', 'Date of birth', 'Application form', 'About you — Date of birth', 'text', 2106),
  ('apply.gender', 'Gender', 'Application form', 'About you — Gender', 'text', 2107),
  ('apply.male_only', 'We are accepting only male applicants.', 'Application form', 'About you — Who can apply', 'text', 2108),
  ('apply.not_fit', 'Unfortunately we aren''t the best fit for you.', 'Application form', 'Not a fit message', 'text', 2109),
  ('apply.how_heard', 'How did you hear about us?', 'Application form', 'How did you hear about us', 'text', 2110),
  ('apply.how_heard_other', 'Please tell us how you heard about us', 'Application form', 'How did you hear about us — other', 'text', 2111),
  ('apply.promo', 'Promo code (optional)', 'Application form', 'Promo code', 'text', 2112),
  ('apply.referral', 'If this is a referral, please state the referring party, phone number, and organization. (Type N/A if none)', 'Application form', 'Referral question', 'textarea', 2113),
  ('apply.situation', 'Please give us a quick explanation of your current situation', 'Application form', 'Current situation', 'textarea', 2114),
  ('apply.income_type', 'Income Type', 'Application form', 'Income type', 'text', 2115),
  ('apply.income_other', 'How are you receiving income?', 'Application form', 'Other income', 'text', 2116),
  ('apply.monthly', 'How much are you receiving from your Income monthly?', 'Application form', 'Monthly income amount', 'textarea', 2117),
  ('apply.pay_days', 'Which days of the month do you get paid?', 'Application form', 'Pay days', 'text', 2118),
  ('apply.pay_days_hint', 'Tap every payday. Pick at least one.', 'Application form', 'Pay days hint', 'text', 2119),
  ('apply.medicare', 'Do you have Medicare or Medicaid?', 'Application form', 'Medicare or Medicaid', 'text', 2120),
  ('apply.work_insurance', 'What work insurance are you receiving?', 'Application form', 'Work insurance', 'text', 2121),
  ('apply.move_timeline', 'How soon are you looking to move into one of our homes?', 'Application form', 'Move-in timeline', 'textarea', 2122),
  ('apply.former_address', 'Most recent address', 'Application form', 'Most recent address', 'text', 2123),
  ('apply.former_contact', 'A contact at that address (name and phone)', 'Application form', 'Contact at that address', 'text', 2124),
  ('apply.household', 'Are you applying for yourself only, or will others be living with you?', 'Application form', 'Who is applying', 'textarea', 2125),
  ('apply.mobility', 'Do you have any mobility issues?', 'Application form', 'Mobility', 'text', 2126),
  ('apply.mental', 'Do you have a mental diagnosis?', 'Application form', 'Mental diagnosis', 'text', 2127),
  ('apply.mental_explain', 'What mental diagnosis do you have? (Please list prescriptions as well)', 'Application form', 'Mental diagnosis detail', 'textarea', 2128),
  ('apply.care_provider', 'Do you have a therapist or doctor?', 'Application form', 'Therapist or doctor', 'text', 2129),
  ('apply.care_name', 'Therapist or doctor name', 'Application form', 'Therapist or doctor name', 'text', 2130),
  ('apply.care_phone', 'Therapist or doctor phone number', 'Application form', 'Therapist or doctor phone', 'text', 2131),
  ('apply.care_address', 'Therapist or doctor address', 'Application form', 'Therapist or doctor address', 'text', 2132),
  ('apply.medications', 'Do you manage medications independently?', 'Application form', 'Medications', 'text', 2133),
  ('apply.prescriptions', 'Do you have any medical prescriptions/diagnosis?', 'Application form', 'Prescriptions', 'text', 2134),
  ('apply.memory', 'Have you ever been diagnosed with memory loss, dementia, Alzheimer’s disease, or another condition that affects your memory or ability to remember things?', 'Application form', 'Memory', 'textarea', 2135),
  ('apply.crime', 'Have you been convicted of a crime within the past 7 years?', 'Application form', 'Conviction', 'text', 2136),
  ('apply.probation', 'Are you on probation?', 'Application form', 'Probation', 'text', 2137),
  ('apply.probation_years', 'If so, how many years remaining?', 'Application form', 'Probation years', 'text', 2138),
  ('apply.substance', 'Have you had a history of drug or alcohol abuse?', 'Application form', 'Substance history', 'text', 2139),
  ('apply.sober_length', 'How long have you been sober?', 'Application form', 'Time sober', 'text', 2140),
  ('apply.drug_free', 'Our home is a drug and alcohol free environment. All residents agree to a drug-free lifestyle as a condition of housing. Are you able to commit to that? Please note that random drug testing is part of the house rules, and you may be subject to it.', 'Application form', 'Drug-free commitment', 'textarea', 2141),
  ('apply.recovery', 'Studies show people who recover with community have a 50% higher chance of staying sober. Who do you know that you may want to do this with?', 'Application form', 'Recovery partner', 'textarea', 2142),
  ('apply.value', 'Do you understand that at just $26.60 a day, New Creation Living provides you a home with more value than any other housing solution/shelter? The average motel is $60 a night, which is $1,800 a month, not including all-inclusive options. Though homeless shelters are resourceful, they cost you safety, stability, and security. It is NOT a home. Are you willing to pay a flat bill $798 a month?', 'Application form', 'Value question', 'textarea', 2143),
  ('apply.home', 'Do you understand that this is a home and not short-term housing?', 'Application form', 'Home, not short-term', 'text', 2144),
  ('apply.roommate_intro', 'Our housing is roommate-style, meaning you will share a room with some other residents. But sharing a room doesn''t mean giving up your privacy.

We take your safety, comfort, and personal space seriously. That''s why we provide:

- Serious Resident Screening to help create a safe, respectful living environment.
- Floor-to-Ceiling Privacy Dividers to give you your own personal space.
- Personal Access Codes so each resident has their own personalized access.
- Common-Area Security Cameras to help protect residents and discourage misconduct.
- An On-Site House Manager to help maintain a safe, respectful home.
- Anonymous Reporting so you can report concerns privately.
- Paid Hotel Stays for additional privacy when you need a break.
- Personal Safes and Nightstands to help you secure and organize your belongings.

At New Creation Living, we believe affordable housing should still offer dignity, privacy, and peace of mind.', 'Application form', 'Roommate explanation', 'textarea', 2145),
  ('apply.roommate', 'Roommate-style housing commitment', 'Application form', 'Roommate commitment label', 'text', 2146),
  ('apply.change', 'What is one thing you want to change in the next 6 months, and what is one step you''ve already taken toward it?', 'Application form', 'Six month change', 'textarea', 2147),
  ('apply.first_week', 'What will you do in your first 7 days at NCL to move toward that goal?', 'Application form', 'First seven days', 'textarea', 2148)
on conflict (key) do nothing;
