import { afterAll, vi } from "vitest";

// Effects load their drawing code in the background. A file that ends while one is still loading
// fails the run although every test passed, so each file waits for what it started.
afterAll(() => vi.dynamicImportSettled(), 60_000);
