export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-balance font-semibold text-4xl tracking-tight">Kolam starter</h1>
      <p className="text-lg text-neutral-700 dark:text-neutral-300">
        This app is set up with React, Tailwind CSS and TypeScript, ready for Kolam components.
      </p>
      <p>
        <a
          href="https://github.com/haribrothers/kolam"
          className="font-medium underline underline-offset-4 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-current focus-visible:outline-offset-4"
        >
          Kolam on GitHub
        </a>
      </p>
    </main>
  );
}
