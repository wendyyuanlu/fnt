export const version: '1.0.0';

export interface Screenshot {
  file: string;
  alt: string;
  capturedAt?: string;
  sourceSha256?: string;
  width?: number;
  height?: number;
  [metadata: string]: unknown;
}
export type Visual = (Screenshot | {
  before?: Screenshot;
  after?: Screenshot;
  beforeLabel?: string;
  afterLabel?: string;
}) & { caption?: string };
export interface TimelineEntry {
  id: string;
  title: string;
  panel?: string;
  tab?: string;
  scopeLabel?: string;
  occurredAt: string | null;
  timeBasis: string;
  recordedAt?: string;
  provenance?: string;
  stage: string;
  changes: string[];
  visualChange: boolean;
  gaps?: string[];
  visualGap?: string;
  visuals?: Visual[];
  links?: { label: string; url: string }[];
  components?: { file: string; caption: string }[];
  [metadata: string]: unknown;
}
export interface Timeline {
  context: string;
  entries: TimelineEntry[];
  [metadata: string]: unknown;
}
export interface Preferences {
  version: 1;
  visualOnly: boolean;
  showEffects: boolean;
  fields: Record<string, unknown>;
  [metadata: string]: unknown;
}
export interface ReaderState {
  anchor?: string;
  offset?: number;
  scrollTop: number;
  atEnd: boolean;
  hash?: string;
}
export interface TimelineState {
  reader: ReaderState;
  preferences: Preferences;
  draftFields: Record<string, string | boolean>;
  openDetails?: string[];
}
export interface TimelineOptions {
  title?: string;
  sourceUrl: string;
  preferencesKey: string;
  imageUrl: (image: Screenshot) => string;
  imageSize?: (image: Screenshot) => { width: number; height: number } | undefined;
  icon?: (name: 'close' | 'previous' | 'next') => string;
  captureEvidenceNote?: string;
  renderComponent?: (component: { file: string; caption: string }) => HTMLElement;
  refreshMs?: number;
  initialState?: Partial<TimelineState>;
}
export interface TimelineController {
  ready: Promise<boolean>;
  isReady(): boolean;
  needsRefresh(): boolean;
  refresh(): Promise<boolean>;
  captureState(): TimelineState;
  destroy(): void;
}
export function mountTimeline(root: HTMLElement, options: TimelineOptions): TimelineController;

export interface DeviceOptions {
  mobileUrl: string;
  desktopUrl: string;
  mobileTitle?: string;
  desktopTitle?: string;
  defaultWidth?: number;
  icon?: (name: 'phone' | 'settings') => string;
  configureFrame?: (frame: HTMLIFrameElement, touch: boolean) => void;
  disposeFrame?: () => void;
}
export interface DeviceController {
  frame: HTMLIFrameElement;
  layout(): void;
  destroy(): void;
}
export function mountDevicePreview(root: HTMLElement, options: DeviceOptions): DeviceController;
