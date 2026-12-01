import { useState } from "react";
import { Button } from "@/components/ui/action/button";
import { Field } from "@/components/ui/form/field";
import { Input } from "@/components/ui/form/input";
import { Switch } from "@/components/ui/form/switch";
import { Textarea } from "@/components/ui/form/textarea";
import { useT } from "@/lib/i18n";
import { CLAUDE_COMPAT_CALLBACK_URL, OAUTH_CALLBACK_PATH } from "@/modules/sources/constants/source.constants";
import type { SourceDraft } from "@/modules/sources/schemas/source-draft.schema";

interface OAuthClientFieldsProps {
  draft: SourceDraft;
  onChange: (draft: SourceDraft) => void;
}

export function OAuthClientFields({ draft, onChange }: OAuthClientFieldsProps) {
  const t = useT();
  const [open, setOpen] = useState(Boolean(draft.oauthClientId || draft.claudeCompat));

  if (!open) {
    return (
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setOpen(true)}>
        {t("sources.fields.addOAuthClient")}
      </Button>
    );
  }

  const redirectUrl = draft.claudeCompat
    ? CLAUDE_COMPAT_CALLBACK_URL
    : `${window.location.origin}${OAUTH_CALLBACK_PATH}`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">
        {t("sources.fields.oauthClientHint")} <code className="break-all font-mono">{redirectUrl}</code>
      </p>
      <div className="flex min-h-10 items-center gap-3 rounded-lg bg-muted/50 px-3">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[13px] font-medium">{t("sources.fields.claudeCompat")}</span>
          <span className="text-[12px] text-muted-foreground">{t("sources.fields.claudeCompatHint")}</span>
        </span>
        <Switch
          checked={draft.claudeCompat}
          label={t("sources.fields.claudeCompat")}
          onCheckedChange={(claudeCompat) => onChange({ ...draft, claudeCompat })}
        />
      </div>
      <Field label="Client ID">
        <Input
          value={draft.oauthClientId}
          onChange={(event) => onChange({ ...draft, oauthClientId: event.target.value })}
          autoComplete="off"
        />
      </Field>
      <Field label="Client secret" hint={t("sources.fields.oauthClientSecretHint")}>
        <Input
          type="password"
          value={draft.oauthClientSecret}
          onChange={(event) => onChange({ ...draft, oauthClientSecret: event.target.value })}
          autoComplete="off"
        />
      </Field>
      <Field label="Scopes" hint={t("sources.fields.oauthClientScopesHint")}>
        <Textarea
          value={draft.oauthClientScopes}
          onChange={(event) => onChange({ ...draft, oauthClientScopes: event.target.value })}
          placeholder="https://www.googleapis.com/auth/gmail.readonly"
          className="min-h-16 font-mono text-xs"
        />
      </Field>
    </div>
  );
}
