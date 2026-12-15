// Shared shapes for both public tools. Each tool passes one SiteConfig to <Shell>.

export type ToolId = 'xray' | 'stringer';

export type FeatureIcon = 'globe' | 'layers' | 'spark' | 'doc' | 'gauge' | 'bookmark' | 'copy' | 'slider' | 'lock';

export interface LandingConfig {
  appName: string;
  /** mark: the words in the title to highlight. */
  hero: { eyebrow: string; title: string; sub: string; mark?: string };
  /** Three short facts under the headline: [value, label]. */
  stats?: [value: string, label: string][];
  howTitle: string;
  howSub?: string;
  steps: [title: string, text: string][];
  featTitle: string;
  featSub?: string;
  features: [icon: FeatureIcon, title: string, text: string][];
  ctaTitle: string;
  ctaText: string;
  other?: { name: string; url: string };
  by: string;
  byUrl: string;
}

export interface SiteConfig {
  self: ToolId;
  /** Public URL of each tool, used by the nav and the palette. */
  links: Record<ToolId, string>;
  landing: LandingConfig;
}

/** One row in the ⌘K palette. */
export interface Command {
  group: string;
  label: string;
  run: () => void;
}
