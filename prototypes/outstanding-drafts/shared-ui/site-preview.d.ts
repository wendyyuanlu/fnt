import type { DeviceController, DeviceOptions } from './index.js';

export interface SitePreviewOptions extends Pick<DeviceOptions, 'mobileUrl' | 'desktopUrl' | 'mobileTitle' | 'desktopTitle' | 'defaultWidth'> {
  toolbarIcon: NonNullable<DeviceOptions['icon']>;
  status: {
    sourceBuild: string;
    dataMode: string;
    backupStatus: string;
    deploymentStatus: string;
  };
}
export function mountSitePreview(root: HTMLElement, options: SitePreviewOptions): DeviceController;
