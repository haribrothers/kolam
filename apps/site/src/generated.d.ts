// The data files the site build writes into .generated/ before Next.js runs. Declared here so the
// site type-checks before a build has written them; once they exist, their own types apply.
declare module "@generated/*.json" {
  const value: unknown;
  export default value;
}
