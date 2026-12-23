#!/usr/bin/env node
// Answers and closes every pull request opened on a starter mirror, with a link to the repository
// the starters are made in. The mirrors hold only the starter's own files, so this runs here.
//
// Usage: GITHUB_TOKEN=… node scripts/templates/answer-pull-requests.mjs <owner/main> <owner/mirror>…
// The token needs to read and write pull requests on the mirrors, and nothing else.

import path from "node:path";
import { fileURLToPath } from "node:url";

const api = "https://api.github.com";

/** What the author of a pull request on a mirror reads. */
export const answer = (main) =>
  [
    "Thank you for this. This repository is a read-only copy of a Kolam starter: every release replaces its files, so a change merged here would be lost.",
    "",
    `The starter is made in https://github.com/${main}, in the \`templates/\` folder. Please open your pull request there: https://github.com/${main}/pulls`,
  ].join("\n");

/**
 * Comments on each open pull request of the mirrors, then closes it. A pull request that fails
 * doesn't keep the others waiting; the failures are thrown together at the end.
 *
 * @returns {Promise<string[]>} the addresses of the pull requests it closed.
 */
export async function answerPullRequests({ main, mirrors, token, request = fetch }) {
  const call = async (method, url, body) => {
    const response = await request(`${api}${url}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`${method} ${url} answered ${response.status}`);
    return response.json();
  };
  const closed = [];
  const failed = [];
  for (const mirror of mirrors) {
    try {
      // Up to 100 at once; the next run takes any that are left.
      const open = await call("GET", `/repos/${mirror}/pulls?state=open&per_page=100`);
      for (const { number, html_url: url } of open) {
        try {
          await call("POST", `/repos/${mirror}/issues/${number}/comments`, { body: answer(main) });
          await call("PATCH", `/repos/${mirror}/pulls/${number}`, { state: "closed" });
          closed.push(url);
        } catch (error) {
          failed.push(error);
        }
      }
    } catch (error) {
      failed.push(error);
    }
  }
  if (failed.length > 0) throw new AggregateError(failed, failed.map(String).join("\n"));
  return closed;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  const [main, ...mirrors] = process.argv.slice(2);
  const token = process.env.GITHUB_TOKEN;
  if (!main || mirrors.length === 0 || !token) {
    console.error(
      "usage: GITHUB_TOKEN=… node scripts/templates/answer-pull-requests.mjs <owner/main> <owner/mirror>…",
    );
    process.exit(1);
  }
  try {
    const closed = await answerPullRequests({ main, mirrors, token });
    console.log(closed.length > 0 ? `closed\n${closed.join("\n")}` : "No open pull requests.");
  } catch (error) {
    console.error(`answer-pull-requests: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}
