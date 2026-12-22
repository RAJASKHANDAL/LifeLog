import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of service" };

export default function Terms() {
  return (
    <LegalPage title="Terms of service" intro="By signing in to LIFELOG, you agree to these terms.">
      <section>
        <h2>The service</h2>
        <p>
          LIFELOG lets you record how you spend your time, write your own goals and see reports built from your records. It is
          free to use and provided as it is, without guarantees that it will always be available or free of errors.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <p>
          You sign in with your Google account and are responsible for keeping it secure. LIFELOG is meant for personal use.
          Attempts to access other accounts or to disrupt the service aren&apos;t allowed and may lead to the account being
          suspended.
        </p>
      </section>

      <section>
        <h2>Your data</h2>
        <p>
          What you record belongs to you. You can export it from Settings at any time and delete it whenever you like. How
          it is handled is described in the <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>

      <section>
        <h2>Not professional advice</h2>
        <p>
          LIFELOG&apos;s reports describe what you recorded. They are not medical, psychological, financial or career advice.
        </p>
      </section>

      <section>
        <h2>Changes and ending</h2>
        <p>
          LIFELOG may change, or these terms may be updated; the new version will be posted here with a new date. You can stop
          using LIFELOG at any time, and an account may be suspended if it is used to harm the service or other people.
        </p>
      </section>

      <section>
        <h2>Liability</h2>
        <p>
          As far as the law allows, LIFELOG is not liable for indirect losses or for data lost through causes outside its
          control. Keeping your own export is a good habit.
        </p>
      </section>
    </LegalPage>
  );
}
