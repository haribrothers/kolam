import { z } from "../zod.ts";
import type { Sandbox } from "./sandbox.ts";

/**
 * The sandbox saved in this browser, in IndexedDB (database `kolam-playground`, one record). It
 * never leaves the browser. A record that doesn't read back as a sandbox counts as none.
 */

const databaseName = "kolam-playground";
const storeName = "sandboxes";
const recordKey = "current";

const savedSandbox = z.object({
  primitives: z.enum(["base-ui", "radix"]),
  theme: z.string().regex(/^[a-z0-9-]+$/),
  items: z.array(z.string().regex(/^[a-z0-9-]+$/)).max(200),
  files: z.record(z.string().max(200), z.string()),
});

/** Reads a stored value back into a sandbox, or null when it isn't one. */
export function parseSavedSandbox(value: unknown): Sandbox | null {
  const parsed = savedSandbox.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = action(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function loadSavedSandbox(): Promise<Sandbox | null> {
  return parseSavedSandbox(await run("readonly", (store) => store.get(recordKey)));
}

export async function saveSandbox(sandbox: Sandbox): Promise<void> {
  const { primitives, theme, items, files } = sandbox;
  await run("readwrite", (store) => store.put({ primitives, theme, items, files }, recordKey));
}

export async function deleteSavedSandbox(): Promise<void> {
  await run("readwrite", (store) => store.delete(recordKey));
}
