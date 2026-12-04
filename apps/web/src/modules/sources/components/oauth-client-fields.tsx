import { callbackPathSchema, callbackUrl, DEFAULT_OAUTH_CALLBACK_PATH, effectiveCallbackPath } from "@toolway/shared";
import { useState } from "react";
import { Button } from "@/components/ui/action/button";
import { Field } from "@/components/ui/form/field";
import { Input } from "@/components/ui/form/input";
import { Textarea } from "@/components/ui/form/textarea";
import { useT } from "@/lib/i18n";
import type { SourceDraft } from "@/modules/sources/schemas/source-draft.schema";

interface OAuthClientFieldsProps {
  /** Current source configuration. */
  draft: SourceDraft;
  /** Updates the source configuration. */
  onChange: (draft: SourceDraft) => void;
}

export function OAuthClientFields({ draft, onChange }: OAuthClientFieldsProps) {
  const t = useT();
  const [open, setOpen] = useState(Boolean(draft.oauthClientId || draft.callbackPath));

  if (!open) {
    return (
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setOpen(true)}>
        {t("sources.fields.addOAuthClient")}
      </Button>
    );
  }

  const path = effectiveCallbackPath(draft.callbackPath);
  const validPath = callbackPathSchema.safeParse(path).success;
  const redirectUrl = validPath ? callbackUrl(window.location.origin, path) : null;

  return (
    <div className="flex flex-col gap-3">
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
      <Field label={t("sources.fields.callbackPath")} hint={t("sources.fields.callbackPathHint")}>
        <Input
          value={draft.callbackPath ?? ""}
          onChange={(event) => onChange({ ...draft, callbackPath: event.target.value })}
          placeholder={DEFAULT_OAUTH_CALLBACK_PATH}
          autoComplete="off"
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        {redirectUrl ? (
          <>
            {t("sources.fields.callbackPathPreview")} <code className="break-all font-mono">{redirectUrl}</code>
          </>
        ) : (
          t("sources.fields.callbackPathInvalid")
        )}
      </p>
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
