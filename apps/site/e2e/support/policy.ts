/** The policy a page carries, in the tag before its first script. */
export const pagePolicy = (html: string) =>
  /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(
    html.slice(0, html.indexOf("<script")),
  )?.[1] ?? "";
