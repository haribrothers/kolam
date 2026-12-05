export default function Home() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-(--space-4) p-(--space-12)">
      <h1 className="text-4xl font-semibold tracking-tight">Kolam</h1>
      <p className="text-(--muted-foreground)">
        An open-source React UI kit you copy into your app, theme and own. Kolam is in private
        alpha; nothing is released yet.
      </p>
      <p>
        <a
          className="underline underline-offset-4 pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:items-center"
          href="https://github.com/haribrothers/kolam"
        >
          Follow along on GitHub
        </a>
      </p>
    </main>
  );
}
