import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { loadSiteContent } from "@/lib/site-content-server";

export const metadata: Metadata = {
  title: "Privacy Policy — New Creation Living",
  description:
    "How New Creation Living collects, uses, and protects information from housing applications, referrals, benefits screenings, and tour requests.",
  alternates: { canonical: "/privacy" },
};

export const revalidate = 30;

const CONTACT_EMAIL = "support@newcreationliving.org";
const CONTACT_PHONE = "(404) 731-2371";

export default async function PrivacyPage() {
  const content = await loadSiteContent();
  const tagline = content["brand.tagline"] || "From Benefits to Belonging";

  return (
    <LegalPage title="Privacy Policy" tagline={tagline} updated="December 9, 2026">
      <p>
        New Creation Living provides structured, all-inclusive housing for independent
        adults on fixed government income in Metro Atlanta and Middle Georgia. We also
        help people understand and apply for benefits they may qualify for. This policy
        explains what we collect when you use{" "}
        <a href="https://www.newcreationliving.org">newcreationliving.org</a>, why we
        collect it, and how we handle it.
      </p>
      <p>
        We are a structured independent living provider, not a licensed personal care
        home or a medical provider. We still treat housing, benefits, and health-related
        answers as sensitive and limit who on our team can see them.
      </p>

      <h2>Information we collect</h2>
      <p>You choose what to send us. Typical submissions include:</p>
      <ul>
        <li>
          <strong>Residency applications.</strong> Name, phone, email, date of birth,
          gender, benefit type and monthly amount, living situation, most recent
          address and a contact there, whether others would live with you, emergency
          contact, how you heard about us, and an optional promo code if you have one
          from an event or flyer. We also ask what mental diagnosis you have, what
          medical diagnosis you have, about mobility issues, medications, criminal
          history, whether you are on probation and how many years remain, one thing
          you want to change in the next 6 months, your plan for your first 7 days,
          whether you will set goals and check in through the house app, and substance
          use. A blank answer, “none,” or “N/A” means there is
          no diagnosis. If you name a mental diagnosis and a therapist or doctor, we
          ask for that person’s name, phone number, and address. If your benefit is
          SSI, SSDI, or Social Security, we ask whether
          you have Medicare or Medicaid. We use these answers to see whether
          independent, roommate-style housing is a fit.
        </li>
        <li>
          <strong>Referrals.</strong> The same kinds of details about the person being
          referred, including address, mental diagnosis, medical diagnosis, probation,
          the 6-month change, the first 7 days, willingness to set goals in the app, and therapist or doctor
          contact when that applies, plus the referrer’s name, role, organization, and
          contact information (for example a social worker, discharge planner, VA staff
          member, or family member). A promo code is optional.
        </li>
        <li>
          <strong>Benefits screening.</strong> Contact information, which benefit you
          are asking about (SSI, SSDI, VA, Social Security), prior applications, work
          and military history, disability, income, and assets. We use this to evaluate
          a path to approval and may share it with the attorneys who help on those
          cases.
        </li>
        <li>
          <strong>Tour requests and move-in scheduling.</strong> Name, phone, email,
          preferred visit date, and similar details needed to show a home or confirm a
          move-in.
        </li>
        <li>
          <strong>Free guides.</strong> An email address, so we can send the daily
          plan, housing comparison, and fixed-income cost guide. We may also send an
          occasional note about housing. We do not sell that address.
        </li>
      </ul>
      <p>
        If you reach us through an advertisement (for example Facebook or Google), that
        platform may also send us the name, phone number, or other details you entered
        on the ad.
      </p>
      <p>
        The website also collects ordinary technical data: pages visited, approximate
        location from IP address, device and browser type, and whether a form was
        submitted. Advertising and analytics tools (Google Tag Manager, Google Ads,
        Meta Pixel, and GroundTruth) help us know which ads and pages led someone to apply, refer, ask
        about benefits, or schedule a tour. Those companies may set cookies or similar
        identifiers on your device. They do not receive the application itself, the
        promo code, health answers, addresses, or therapist contact.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>Review applications and referrals and follow up by phone, email, or text</li>
        <li>Confirm benefit eligibility and run a standard background check</li>
        <li>Match someone to an available room and schedule tours or move-in</li>
        <li>Help with SSI, SSDI, VA, or Social Security screening and applications</li>
        <li>
          Operate the homes after move-in, including a short set of safety flags drawn
          from the application (medication storage, NA/AA, substance history, and
          mental health history)
        </li>
        <li>See which event or flyer a promo code came from</li>
        <li>Measure and improve our website and advertising</li>
        <li>Keep records we are required or reasonably need to keep</li>
      </ul>
      <p>
        We do not sell your information. We do not use application answers to build
        public marketing lists.
      </p>

      <h2>Who can see it</h2>
      <p>We share information only as needed to place someone or help with benefits:</p>
      <ul>
        <li>
          New Creation Living owners and administrators, who can see the full housing
          file in the staff dashboard and house app
        </li>
        <li>
          The house manager assigned to that resident, who can see that resident’s
          file and safety flags. A manager does not see residents assigned to someone
          else
        </li>
        <li>
          Other residents, who can see their own house activity, points, and public
          house events. They cannot see another person’s application, therapist or
          doctor contact, safety flags, tours, or staff schedules
        </li>
        <li>
          Benefits attorneys and related professionals when you ask us for help applying
          for government benefits
        </li>
        <li>
          Service providers that host this website, store form submissions, and send
          email or text messages on our behalf
        </li>
        <li>
          An AI provider (OpenAI), only for messages a resident sends to the Thrive
          money coach, as described below
        </li>
        <li>
          Advertising platforms (Google and Meta) for page views and conversion
          measurement. They receive the fact that a form was submitted, not the answers
        </li>
        <li>A court, regulator, or other party if the law requires it</li>
      </ul>
      <p>
        Referrers should only send information they are allowed to share. If you refer
        someone else, you are responsible for having a basis to give us their details.
      </p>

      <h2>Sensitive answers</h2>
      <p>
        Housing and benefits forms ask about health, disability, medications, income,
        criminal history, and substance use because those facts affect whether
        independent roommate-style housing is appropriate and whether someone may
        qualify for benefits. A government benefit often already reflects a
        work-limiting condition. If someone names a mental diagnosis and a therapist
        or doctor, we keep that provider’s name, phone, and address in the same file
        so staff can coordinate care around the home. We also keep a medical diagnosis
        when one is given, and the most recent address and a contact there.
      </p>
      <p>
        After someone moves in, we copy a short set of safety flags onto the house
        roster: Meetings, for a drug or alcohol history, and Mandate residents to
        keep mental health medicine in the cabinet, for a mental diagnosis or when
        someone cannot manage medicine on their own. Those flags are visible to the owner, administrators, and the
        assigned house manager. The owner can also add a custom tag and assign it to
        residents. Those tags are visible to the same staff group. They are not shown to other residents. The therapist’s
        name, phone, and address stay on the intake file for that same staff group.
      </p>
      <p>
        Staff email includes the submission so the team can review it. Text messages
        and phone alerts to staff include the person’s name and that a form arrived.
        They do not include health answers, addresses, or therapist contact. The
        confirmation sent back to the applicant does not repeat those answers. Promo
        codes are used only to tell which event or flyer someone came from. We do not
        sell them, and we do not send them to advertising platforms.
      </p>
      <p>
        These answers are not used as a public marketing score. The public website
        cannot read submitted applications back. A new submission stays pending until
        a staff member accepts it.
      </p>

      <h2>The NCL house app</h2>
      <p>
        The NCL app on the Apple App Store and Google Play is for people who live in a New Creation
        Living home and for the staff who run it. It is the same housing file as this
        website, not a separate product. Residents and house managers sign in with a
        4-digit PIN. The owner uses a house code. Administrators use the same email
        and password as the staff dashboard.
      </p>
      <p>The app stores and shows:</p>
      <ul>
        <li>Name, phone, email, date of birth, and gender from the housing file</li>
        <li>A profile photo, if you choose one from your photo library</li>
        <li>
          Health and housing answers already on an application, including mental
          diagnosis, medical diagnosis, medications, substance history, and criminal
          history, and probation, for the owner, administrators, and the assigned house manager
        </li>
        <li>Safety tags and custom tags drawn from those answers</li>
        <li>Points, notes, complaints, anonymous help requests, house announcements, and staff messages</li>
        <li>
          Community posts and comments, which other residents can see, plus a sobriety
          date and substance name if a resident chooses to track sobriety
        </li>
        <li>
          Workout: current weight, goal weight, daily calories, and a weekly weight.
          Only that resident sees these. The calorie number is a house starting point,
          not medical advice.
        </li>
        <li>
          Offers: one personal share link per resident, and a record of when the 25%
          off coupon was redeemed. The owner is notified when it is redeemed.
        </li>
        <li>
          Daily notes (a check-in, encouragement, a Bible verse, or a short quote) are
          scheduled on the phone. They are not stored on our servers.
        </li>
        <li>
          A push token from Apple or Google if you allow notifications, so the app can alert
          staff about a new form or a house announcement. The token is stored in our
          database (Supabase) and sent through Expo’s push service. It is not used
          for advertising.
        </li>
      </ul>
      <p>
        Login PINs are stored as a one-way hash. Staff who create a PIN see it only
        while they are typing it. The app does not keep a list of PINs on the home
        screen. The app does not use advertising trackers.
      </p>
      <h2>NCL Thrive money plans</h2>
      <p>
        NCL Thrive is a savings tool in the house app. It helps a resident set a money
        goal, such as a car, a home, or better credit, and save toward it each week.
        Thrive is available to residents in the house app. When a resident uses it, the app stores:
      </p>
      <ul>
        <li>
          Answers to the Thrive money questions: how and how often they are paid, take-home
          pay, how steady it is, benefits received and amounts, whether they have checking
          or savings and the balances, monthly bills, money sent to others, and a target date
        </li>
        <li>
          Answers for the goal they pick, which can include debts (type, balance, rate,
          minimum payment, and whether it is behind or in collections), a credit score
          range and credit report questions, rent and moving plans, home buying plans, and
          car details such as price range, trade-in, and insurance
        </li>
        <li>Their reminder choice and whether they want a weekly check-in with staff</li>
        <li>Their goals, target amounts, target dates, payday, and weekly savings amount</li>
        <li>Which weeks they saved, the steps and calendar tasks they added, and how many friends they plan to refer</li>
      </ul>
      <p>
        Every Thrive question can be skipped with &quot;I don&apos;t know&quot; or
        &quot;I&apos;d rather not say&quot;. Thrive never asks for and does not collect
        Social Security numbers, bank or card account numbers, PINs, passwords, or
        logins to banks, lenders, or credit bureaus. Do not type them into any answer or
        into the coach.
      </p>
      <p>
        The resident sees the full plan. At the end of the money questions, the resident
        chooses whether NCL staff can see their answers. If they say no, the owner,
        administrators, and the assigned house manager see only whether the resident is on
        track, behind, or has no plan. If they say yes, the owner and administrators can
        also see the answers, the reminder choice, and the check-in request so they can
        help. House managers still see only the on-track status. The resident can change
        this choice at any time by updating their answers. Thrive amounts are never sent to
        advertising platforms.
      </p>
      <p>
        Thrive includes an AI money coach. When a resident writes to the coach, the
        message, the recent conversation, and a short computed summary of their Thrive plan
        (income, money left over each month, the monthly goal amount, rent, each
        goal&apos;s target, and any warning flags, such as a payday loan or a debt in
        collections) are sent through our website host (Vercel) to an AI provider (OpenAI)
        to write a reply. The raw answers are not sent. The coach only discusses NCL-related
        money planning. We do not save the chat after the conversation ends, and the
        coach cannot save a goal or task unless the resident taps to add it. Do not type
        health details, account numbers, or passwords into the coach. Coach replies are
        general guidance, not financial, legal, or tax advice.
      </p>
      <p>
        Thrive can link to a bank or card company so a resident can apply on that
        company&apos;s website. NCL may earn a referral from that link. The application
        and any decision happen on the other company&apos;s site, not in the house app.
      </p>

      <p>
        You can close your own house login inside the app under Delete my login.
        That turns off the PIN immediately. Applications, move-in history, and other
        records we need to operate the home or meet a legal duty stay in the file.
        Email us if you want those reviewed for deletion.
      </p>
      <p>
        Complaints, announcements, staff messages, and Community posts and comments
        can be reported in the app. Staff can remove a complaint or a Community post
        and can block someone from posting. Write to{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or call{" "}
        <a href="tel:+14047312371">{CONTACT_PHONE}</a> about a privacy or content
        concern.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep inquiries, applications, referrals, and resident-related records for as
        long as we need them to follow up, operate housing, handle a later return, or
        meet recordkeeping and legal duties. When someone moves out, we keep that
        history and remove their house login so the old PIN no longer works. You can
        ask us to correct or delete information we no longer need to keep.
      </p>

      <h2>Your choices</h2>
      <p>
        You can apply, refer, or request a tour without creating an account. You can
        decline optional fields. You can ask us for a copy of what we have, to correct
        it, or to delete it where we are not required to retain it. Browser settings
        can block some cookies; blocking advertising cookies may not stop the site from
        working, but it can make our ads less accurate.
      </p>
      <p>
        This site is for adults seeking housing or helping an adult do so. It is not
        directed at children under 18.
      </p>

      <h2>How to reach us</h2>
      <p>
        Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or call{" "}
        <a href="tel:+14047312371">{CONTACT_PHONE}</a>. Put “Privacy request” in the
        subject line if you are asking about your information.
      </p>
      <p>
        We may update this policy when our practices change. The date at the top is the
        current version. For housing programs and locations, return to the{" "}
        <Link href="/">main site</Link>.
      </p>
    </LegalPage>
  );
}
