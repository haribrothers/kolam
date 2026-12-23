---
"@kolamui/registry": minor
"@kolamui/schema": minor
---

Registries can ship templates: whole apps with pages for Next.js (App Router) and for Vite with React Router. An item of kind `template` lists what both frameworks share in `files`, and each framework's own files in `variants.next` and `variants.vite`, with the new targets `app`, `pages` and `routes`. `planItemFiles` puts them in the right folders for the project and refuses React Router's framework mode; `templateRoutes` returns a template's route objects. A template's `content` files, such as posts in MDX, go to `content/` at the top of the project, and `templateVitePlugins` and `addVitePlugins` add the Vite plugins that read them to `vite.config.ts`.
