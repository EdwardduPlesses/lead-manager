import { LeadDetailClient } from "@/components/lead-detail-client";

export default async function ExperienceLeadDetailPage({
  params,
}: {
  params: Promise<{ experienceId: string; id: string }>;
}) {
  const { id } = await params;
  return <LeadDetailClient leadId={id} />;
}
