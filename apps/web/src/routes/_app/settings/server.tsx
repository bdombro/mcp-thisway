import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/ui/display/page-header";
import { useT } from "@/lib/i18n";
import { McpEndpointSection } from "@/modules/settings/components/mcp-endpoint-section";
import { ServerOverviewSection } from "@/modules/settings/components/server-overview-section";

export const Route = createFileRoute("/_app/settings/server")({
  component: ServerSettingsPage,
});

function ServerSettingsPage() {
  const t = useT();

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title={t("settings.pages.server.title")} description={t("settings.pages.server.description")} />
      <ServerOverviewSection />
      <McpEndpointSection />
    </section>
  );
}
