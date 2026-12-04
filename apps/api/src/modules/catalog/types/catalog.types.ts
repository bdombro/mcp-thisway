import type { CatalogConnectorView, CatalogSectionView, GoogleService } from "@toolway/shared";

/** Static catalog entry metadata before installation state is projected. */
export type CatalogEntry = Omit<
  CatalogConnectorView,
  "installed" | "sourceName" | "status" | "tokenUrl" | "featured"
> & {
  /** Provider token management or creation page URL. */
  tokenUrl?: string;
  /** Whether the connector is highlighted in the catalog overview. */
  featured?: boolean;
  /** Google service identifier for built-in Google connectors. */
  googleService?: GoogleService;
};

/** Catalog section grouping related connectors. */
export interface CatalogSection extends Omit<CatalogSectionView, "items"> {
  /** Connectors belonging to this section. */
  items: CatalogEntry[];
}

/** Optional overrides passed when installing a catalog connector. */
export interface CatalogInstallOptions {
  /** Personal access token supplied at install time. */
  token?: string;
  /** Selected Google services when installing a Google connector. */
  services?: GoogleService[];
  /** Custom source name overriding the catalog default. */
  name?: string;
}
