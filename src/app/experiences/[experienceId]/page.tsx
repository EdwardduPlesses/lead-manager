import { LeadApp } from "@/components/lead-app";

/** Whop member app path: matches dashboard “Experience path” `/experiences/[experienceId]`. */
export default function ExperienceLeadManagerPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <LeadApp />
    </div>
  );
}
