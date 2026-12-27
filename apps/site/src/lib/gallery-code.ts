import { type BlockCode, type GalleryFile, galleryCodePath } from "./gallery";

const loaded = new Map<string, Promise<BlockCode>>();

/**
 * A block's files as `kolam add` installs them, fetched once per visit. A failed fetch is
 * forgotten, so the next attempt tries again.
 */
export function loadBlockCode(name: string): Promise<BlockCode> {
  let code = loaded.get(name);
  if (!code) {
    code = fetch(galleryCodePath(name)).then(async (response) => {
      if (!response.ok) throw new Error(`Couldn't load the code for ${name}.`);
      return (await response.json()) as BlockCode;
    });
    code.catch(() => loaded.delete(name));
    loaded.set(name, code);
  }
  return code;
}

/** A gallery example's files. */
export async function loadGalleryCode(name: string): Promise<GalleryFile[]> {
  return (await loadBlockCode(name)).files;
}

/** An example's own file, the one Copy code copies. */
export async function loadMainCode(name: string): Promise<string> {
  return (await loadGalleryCode(name))[0]?.code ?? "";
}
