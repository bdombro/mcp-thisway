import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/display/skeleton";
import { useT } from "@/lib/i18n";
import { versionQuery } from "@/modules/system/api/system.api";
import { SettingsRow } from "./settings-row";
import { SettingsSection } from "./settings-section";

export function AboutSection() {
  const { data: version } = useQuery(versionQuery);
  const t = useT();

  return (
    <SettingsSection icon={InformationCircleIcon} title={t("settings.about.title")}>
      <SettingsRow label={t("settings.about.version")}>
        {version ? (
          <span className="text-[13px] text-muted-foreground tabular-nums">Toolway v{version.current}</span>
        ) : (
          <Skeleton className="h-4 w-24" />
        )}
      </SettingsRow>
      <SettingsRow label={t("settings.about.openSource")} description={t("settings.about.starDescription")}>
        <a
          href="https://github.com/bdombro/toolway"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[13px] text-primary hover:underline"
        >
          {t("settings.about.star")}
        </a>
      </SettingsRow>
    </SettingsSection>
  );
}
