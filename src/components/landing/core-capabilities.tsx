import { FileText, AudioLines, ShieldAlert } from "lucide-react";

const CAPABILITIES = [
  {
    icon: FileText,
    title: "Grounded in FDA labels",
    body: "Answers cite verbatim excerpts from the official drug label.",
  },
  {
    icon: AudioLines,
    title: "Voice and text, same source",
    body: "Talk or type — both use the same FDA-grounded agent.",
  },
  {
    icon: ShieldAlert,
    title: "Knows when to escalate",
    body: "Flags personal dosing, emergency symptoms, and pregnancy-specific risk for clinician review.",
  },
];

export function CoreCapabilities() {
  return (
    <section className="mx-auto max-w-4xl border-t border-border/40 px-6 py-8">
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
        {CAPABILITIES.map(({ icon: Icon, title, body }, i) => (
          <div
            key={title}
            className={
              i > 0 ? "flex items-start gap-4 border-border/40 pt-6 sm:border-l sm:pt-0 sm:pl-8" : "flex items-start gap-4"
            }
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10">
              <Icon className="size-[15px] text-primary" />
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-medium text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
