export interface VersionView {
  /** Running version. */
  current: string;
  /** Latest release version, if known. */
  latest: string | null;
  /** Release notes for the latest version. */
  notes: string | null;
  /** Page for the latest release. */
  releaseUrl: string | null;
  /** Whether the latest release is newer than the running version. */
  updateAvailable: boolean;
}
