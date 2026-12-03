export interface SyncTemplateOptions {
  /** The starter template to publish, for example `templates/next-app`. */
  templateDir: string;
  /** A git checkout of the starter's mirror repository. */
  mirrorDir: string;
}

export interface SyncTemplateResult {
  /** Whether `git status` in the mirror shows any change after the sync. */
  changed: boolean;
}

export function syncTemplate(options: SyncTemplateOptions): SyncTemplateResult;
