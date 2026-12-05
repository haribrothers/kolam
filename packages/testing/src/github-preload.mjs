// Loaded with `node --import` in end-to-end tests: sends the CLI's requests to GitHub's API and
// raw file host to a local fake instead, so tests never reach the network.
const { KOLAM_TEST_GITHUB: target } = process.env;

if (target) {
  const original = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const local = url
      .replace(/^https:\/\/api\.github\.com/, `${target}/api`)
      .replace(/^https:\/\/raw\.githubusercontent\.com/, `${target}/raw`);
    return original(local, init);
  };
}
