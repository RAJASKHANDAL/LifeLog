import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="LIFELOG is a personal time and goal tracker. This page explains what it stores about you, why, and how to remove it."
    >
      <section>
        <h2>What we store</h2>
        <ul>
          <li>
            <strong>From your Google account</strong>, when you sign in: your name, your email address and a Google account
            identifier. LIFELOG asks Google only for these basic profile details. It cannot see your Gmail, Drive, contacts
            or anything else in your Google account.
          </li>
          <li>
            <strong>What you write in LIFELOG</strong>: the activities you record (a name, a start time and an end time),
            your goals, their descriptions, milestones and progress, and your settings such as time format and the first day
            of the week.
          </li>
        </ul>
      </section>

      <section>
        <h2>Why we store it</h2>
        <p>
          Only to run LIFELOG for you: to sign you in, keep your records in sync across your devices and build your reports.
          We do not sell your data, show you ads, or share your records with anyone. Your records are visible only to your
          own account.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          LIFELOG sets only the cookies needed to keep you signed in and protect the sign-in process. It uses no advertising
          or tracking cookies.
        </p>
      </section>

      <section>
        <h2>Where it is kept</h2>
        <p>
          Your data is stored in a PostgreSQL database run by Neon, and the website is hosted by Vercel. Both are located in
          the United States and process data only on LIFELOG&apos;s behalf. Connections to the site and the database are
          encrypted.
        </p>
      </section>

      <section>
        <h2>Deleting your data</h2>
        <p>
          You can delete all your activities and goals at any time in <strong>Settings → Clear all records &amp; goals</strong>.
          To delete your account itself, including your name and email, write to the address below and it will be removed. You
          can also remove LIFELOG&apos;s access at any time from your Google account&apos;s security settings.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>LIFELOG is not meant for children under 13, and we do not knowingly store their data.</p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>If this policy changes, the new version will be posted on this page with a new date.</p>
      </section>
    </LegalPage>
  );
}
