import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

export const metadata: Metadata = {
  title: "Privacy policy | ZenChat",
  description: "What ZenChat stores, why, and how to have it removed.",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-9">
    <h2 className="text-lg font-semibold">{title}</h2>
    <div className="mt-2 space-y-3 leading-7 text-[var(--muted)]">{children}</div>
  </section>;
}

export default function PrivacyPage() {
  return <main className="mx-auto min-h-screen max-w-2xl px-6 py-14">
    <Link href="/login" className="inline-flex items-center gap-2 text-xl font-bold" aria-label="Back to ZenChat"><Logo size={36} />ZenChat</Link>
    <h1 className="mt-8 text-3xl font-bold tracking-tight">Privacy policy</h1>
    <p className="mt-3 text-sm text-[var(--muted)]">Last updated 22 December 2026</p>
    <p className="mt-6 leading-7">ZenChat is a student project for sending messages in real time. This page explains what it stores and why.</p>

    <Section title="What we store">
      <ul className="list-disc space-y-2 pl-5">
        <li>Your email address and display name, so you can sign in and others can find you. Signed-in users can see your profile.</li>
        <li>The messages and images you send, when they were sent, and whether they were read.</li>
        <li>A protected form of your sign-in code, which expires after five minutes.</li>
        <li>A sign-in cookie in your browser that keeps you logged in.</li>
      </ul>
      <p>Messages are not end-to-end encrypted. Please do not use ZenChat for sensitive information.</p>
    </Section>

    <Section title="How we use it">
      <p>Only to run ZenChat. We do not sell your information or show advertising.</p>
    </Section>

    <Section title="Google account access">
      <p>ZenChat uses the Gmail API with its own Gmail account, only to send sign-in codes. It does not ask users to connect a Google account, and it does not read anyone&apos;s mailbox.</p>
    </Section>

    <Section title="Services that process data">
      <p>Vercel and Render host the app, Neon stores accounts and messages, Cloudinary stores images, Upstash holds sign-in codes, CloudAMQP queues sign-in emails, and Google delivers them.</p>
    </Section>

    <Section title="Removing your data">
      <p>Account data and messages are kept until they are removed. To ask for removal, open a request on the <a className="text-button" href="https://github.com/ompatil-711/ZenChat/issues">ZenChat project page</a>. Requests there are public, so leave out your email address and we will arrange a private way to confirm your account.</p>
    </Section>
  </main>;
}
