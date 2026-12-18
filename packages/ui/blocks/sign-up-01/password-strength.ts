/** The four rules a password is rated by, and what to add to meet each one. */
export const passwordRules = [
  { id: "length", test: (text: string) => text.length >= 12, add: "more characters, 12 in all" },
  {
    id: "case",
    test: (text: string) => /\p{Ll}/u.test(text) && /\p{Lu}/u.test(text),
    add: "upper and lower case letters",
  },
  { id: "number", test: (text: string) => /\p{N}/u.test(text), add: "a number" },
  { id: "symbol", test: (text: string) => /[^\p{L}\p{N}\s]/u.test(text), add: "a symbol" },
] as const;

export type PasswordRule = (typeof passwordRules)[number]["id"];

/** The rules a password meets. */
export function rulesMet(password: string): PasswordRule[] {
  return passwordRules.filter((rule) => rule.test(password)).map((rule) => rule.id);
}

const labels = ["", "Weak password", "Fair password", "Good password", "Strong password"];

/** How strong a password is that meets this many rules. Nothing until it meets one. */
export function strengthLabel(met: number): string {
  return labels[met] ?? "";
}
