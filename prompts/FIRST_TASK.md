# FIRST TASK — Initialize the FIT ID web foundation

Paste the following instruction into Claude Code after opening the project folder.

---

You are starting work on FIT ID. First read `CLAUDE.md` and the product/architecture/roadmap documents it references.

## Goal

Initialize a clean, maintainable, responsive Next.js web application foundation for FIT ID. Implement only Phase 0 from `docs/ROADMAP.md`.

## Before changing anything

1. Inspect the current directory, available files, Git status, and installed Node/npm versions.
2. Tell me in Serbian what you found.
3. If this folder is empty, propose the exact project initialization command and explain its key choices.
4. If the folder already contains files or an existing app, do not overwrite them. Inspect and propose a safe plan first.
5. Do not install dependencies or run destructive commands without explaining them. Ask for approval before any command that could overwrite files.

## Scope to implement after approval

- Create a standard Next.js App Router project using TypeScript and Tailwind CSS.
- Use the current stable defaults unless there is a concrete compatibility reason not to.
- Create a clean premium fashion-tech visual direction based on `docs/assets/fit-id-visual-reference.png`.
- Create a responsive landing page for FIT ID with:
  - brand logo/wordmark;
  - tagline: "Your body. Your fit. Your wardrobe.";
  - short explanation of the product;
  - primary CTA: "Create your Fit ID";
  - secondary CTA: "Explore how it works";
  - a concise three-step explanation: Create profile → Explore products → Find your fit;
  - sections explaining Smart Size, Virtual Try-On, and Digital Wardrobe;
  - a preview area for Explore Brands, but clearly mark brands as examples/coming soon until real integrations exist;
  - footer links/placeholders for Terms, Privacy and Contact.
- Make it responsive for mobile, tablet and desktop.
- Use reusable components and design tokens, not one huge page component.
- Add meaningful alt text and accessible interactive controls.
- Add loading/error/empty states only where the implemented functionality needs them; do not create fake backend behaviour.
- Keep landing page CTAs non-deceptive: authentication is not implemented in this task, so either route them to clearly labelled placeholder pages or present them as disabled/coming soon. Do not pretend signup works.
- Add/adjust README setup instructions.

## Explicitly out of scope

Do not implement yet:
- Supabase connection or authentication;
- database migrations;
- body measurement forms;
- real retailer connectors or scraping;
- Smart Size algorithm;
- Virtual Try-On AI;
- payment, merchant portal or admin panel;
- mobile app.

## Quality gate

- Run the app locally if possible.
- Run lint and type checks / production build using the scripts available in the generated project.
- Fix issues caused by your changes.
- Report exact commands and actual results; never claim a check passed if you did not run it.

## Final response in Serbian

Summarize:
1. what you created;
2. important files and folders;
3. commands to run the app;
4. tests/checks and their actual results;
5. design/technical decisions;
6. what I should inspect manually;
7. the recommended next task (do not start it automatically).

Keep the change limited to Phase 0. Wait for my approval before moving to Phase 1.
