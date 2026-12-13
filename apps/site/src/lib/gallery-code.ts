import { type GalleryFile, galleryCodePath } from "./gallery";

const loaded = new Map<string, Promise<GalleryFile[]>>();

/**
 * A gallery example's files as `kolam add` installs them, fetched once per visit. A failed fetch
 * is forgotten, so the next attempt tries again.
 */
export function loadGalleryCode(name: string): Promise<GalleryFile[]> {
  let files = loaded.get(name);
  if (!files) {
    files = fetch(galleryCodePath(name)).then(async (response) => {
      if (!response.ok) throw new Error(`Couldn't load the code for ${name}.`);
      return ((await response.json()) as { files: GalleryFile[] }).files;
    });
    files.catch(() => loaded.delete(name));
    loaded.set(name, files);
  }
  return files;
}

/** An example's own file, the one Copy code copies. */
export async function loadMainCode(name: string): Promise<string> {
  return (await loadGalleryCode(name))[0]?.code ?? "";
}
