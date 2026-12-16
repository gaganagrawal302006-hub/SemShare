import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy — SemShare" }, { name: "description", content: "How SemShare handles account, academic, resource, voting and student-verification data." }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Legal information</p>
      <h1 className="mt-3 font-display text-3xl text-foreground sm:text-4xl">SemShare Privacy Policy</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: 16 December 2026</p>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-base font-semibold text-foreground">1. Data SemShare handles</h2>
          <p className="mt-2">When you create and use an account, SemShare processes the email address and authentication data held by Supabase Auth, your display name and optional avatar, and the academic details you choose to save (university, college, course, branch, admission batch and semester).</p>
          <p className="mt-2">When you contribute material, SemShare stores resource descriptions, academic tags, links and/or uploaded files. When you mark a resource helpful, the platform stores the account and resource identifiers needed to enforce one vote per student per resource and calculate aggregate recognition.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">2. College verification</h2>
          <p className="mt-2">For college-email verification, SemShare checks whether the email domain is approved for the college selected in your profile. The verification database stores a one-way SHA-256 digest of the college email rather than the raw address. A temporary Supabase Auth identity is used to confirm mailbox control and is intended to be removed after successful verification. Mailbox control confirms access to that address; it is not a guarantee that the institution has independently confirmed current enrolment.</p>
          <p className="mt-2">If you submit a student ID card, admission letter, current fee receipt or bonafide certificate, the document is stored in a private storage bucket. It is not displayed in public profiles or resource pages. Only authorised SemShare verification administrators can open a time-limited private link for review. After a decision, SemShare removes the uploaded document from storage and retains only the review status and limited audit metadata.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">3. How the data is used</h2>
          <p className="mt-2">SemShare uses this information to authenticate accounts, maintain profiles, organise and deliver study material, prevent duplicate votes, review student verification submissions, calculate overall helpful-vote totals and calculate college reward participation for verified students in the same college, branch and semester cohort.</p>
          <p className="mt-2">An unverified student's vote still contributes to the overall count. It does not contribute to college-specific reward participation. College reward calculations require both the contributor and the voter to have a current verified college identity.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">4. What other students can see</h2>
          <p className="mt-2">Signed-in students may see published resources, contributor display names and aggregate vote totals. The platform does not display college email addresses, private verification documents or individual voter identities on resource pages. Account and resource operations are intended to require an authenticated SemShare session.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">5. Service providers and storage</h2>
          <p className="mt-2">SemShare uses Supabase for authentication, database and file storage, and Vercel to host the web application. These providers process information to provide their services under their own terms and privacy notices. SemShare does not put service-role credentials in the browser application.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">6. Retention and account choices</h2>
          <p className="mt-2">Account, profile, resource, vote and verification-status records are retained while needed to operate the service, maintain contribution history, prevent abuse and calculate recognition. Verification documents are removed after an administrator's decision; if automatic removal fails, an administrator must complete the cleanup. Removing your college verification does not necessarily remove your SemShare account or contributions.</p>
          <p className="mt-2">Do not upload documents containing information that is not needed to establish student status. You may obscure unrelated identification numbers and personal details before submission, provided the name, institution and validity details needed for review remain readable.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">7. Security and limitations</h2>
          <p className="mt-2">SemShare uses authenticated access, database row-level security and private document storage. No internet service can guarantee absolute security. Do not share your password, one-time codes or account session with anyone. If you believe an account or document has been accessed improperly, stop using the affected session and contact the SemShare project administrator through the channel from which you received this service.</p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">8. Policy updates</h2>
          <p className="mt-2">This policy may change as SemShare adds features or changes its data practices. The latest version will be published on this page with an updated date. Continued use after a policy update means you have had the opportunity to review the revised information.</p>
        </section>
      </div>
    </main>
  );
}
