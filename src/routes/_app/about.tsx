import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/about")({
  head: () => ({ meta: [{ title: "About SemShare" }, { name: "description", content: "How SemShare helps college students find, share and recognise useful study material." }] }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">About</p>
      <h1 className="mt-3 font-display text-3xl text-foreground sm:text-4xl">Study material that is easier to find and share.</h1>
      <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground">
        SemShare is a student-focused study-material library organised around university, college, course,
        branch, admission batch, semester and subject.
      </p>
      <section className="mt-10 grid gap-5 sm:grid-cols-2">
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold text-foreground">Find relevant resources</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Browse notes, previous-year question papers, assignments, practical material and learning links. Filter the library by academic context to find material relevant to your programme.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold text-foreground">Contribute to your peers</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Signed-in students can upload or share resources, manage their contributions and mark material as helpful. Contributors are responsible for sharing content they have the right to distribute.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold text-foreground">Fair contributor recognition</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Every valid helpful vote contributes to overall recognition. College-specific rewards count only votes from currently verified students in the same college, branch and semester cohort.</p>
        </article>
        <article className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold text-foreground">Student privacy</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">SemShare keeps account services behind sign-in. College verification documents are stored privately and are only available to authorised reviewers during review.</p>
        </article>
      </section>
      <section className="mt-10 rounded-xl border bg-muted/30 p-5">
        <h2 className="font-semibold text-foreground">Independent student project</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">SemShare is independent and is not the official website of RGPV, APSU, AKS University or any college listed in its academic catalogue. Institution names identify academic affiliations and do not imply endorsement.</p>
      </section>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/browse" search={{ q: "", type: "all", sort: "recent", page: 1 }} className="text-sm font-medium text-primary underline-offset-4 hover:underline">Browse the library</Link>
        <Link to="/privacy" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Read the Privacy Policy</Link>
      </div>
    </main>
  );
}
