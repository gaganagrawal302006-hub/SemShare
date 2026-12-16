import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, FileUp, Globe2, ShieldCheck, ThumbsUp } from "lucide-react";

import { AccountPage } from "@/components/account-page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/guide")({
  head: () => ({
    meta: [
      { title: "How to use SemShare" },
      { name: "description", content: "A quick guide to finding, uploading and sharing study resources on SemShare." },
    ],
  }),
  component: GuidePage,
});

const steps = [
  {
    icon: Globe2,
    title: "Find study material",
    description: "Open Browse, search by title or subject, and narrow results by university, college, branch, semester or resource type. Open a resource to check its details before downloading.",
  },
  {
    icon: FileUp,
    title: "Upload your material",
    description: "Choose a PDF or a YouTube link, add a clear title and select the academic details the material belongs to. These details are independent of your own current semester, so seniors can share material for junior semesters.",
  },
  {
    icon: ShieldCheck,
    title: "Review your draft, then publish",
    description: "Every new upload is saved as a Draft first. A draft is private to you. Open it from your Dashboard, check the file and academic details, then choose Publish when it is ready. Publishing makes it visible to other signed-in students in Browse.",
  },
  {
    icon: ThumbsUp,
    title: "Help contributors",
    description: "Mark a resource helpful when it genuinely helps you. You can vote once per resource and cannot vote for your own upload. Helpful participation supports contributor recognition.",
  },
];

function GuidePage() {
  return (
    <AccountPage
      eyebrow="Help centre"
      title="How to use SemShare"
      description="A quick walkthrough. You can return here whenever you need help."
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <BookOpen className="size-5 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">The simple workflow</h2>
          </div>
          <ol className="mt-4 space-y-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="flex gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{index + 1}. {step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground">Draft, published and unpublished</h2>
          <div className="mt-3 space-y-3 text-sm">
            <div><p className="font-medium text-foreground">Draft</p><p className="text-muted-foreground">Saved for you to review. Only you can see it; it does not appear in Browse.</p></div>
            <div><p className="font-medium text-foreground">Published</p><p className="text-muted-foreground">Visible to other signed-in students in the library. They can open it, download it and mark it helpful.</p></div>
            <div><p className="font-medium text-foreground">Unpublished</p><p className="text-muted-foreground">Hidden from Browse again, but kept in your account. You can publish it later.</p></div>
          </div>
          <p className="mt-4 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
            Before publishing, make sure the material is relevant, correctly labelled and appropriate to share. Do not upload private information, another person's personal data, or material you do not have permission to distribute.
          </p>
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-foreground">Your Dashboard</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Use your Dashboard to review your uploads and their status, open a resource, publish or unpublish it, and delete material you no longer want to share. Deleting is permanent and asks for confirmation.</p>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button asChild><Link to="/upload"><FileUp className="size-4" /> Upload a resource</Link></Button>
          <Button asChild variant="outline"><Link to="/dashboard">Open Dashboard</Link></Button>
          <Button asChild variant="ghost"><Link to="/browse">Browse resources</Link></Button>
        </div>
      </div>
    </AccountPage>
  );
}
