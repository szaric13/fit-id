# FIT ID — Backlog

Small tasks that can be done now, most useful first. The phases are in [ROADMAP.md](ROADMAP.md). Remove a task when it is
done, and add one when real use or a check shows a problem.

## Next

1. **Live mirror, crossed arms.** With long sleeves, skin of the forearm can show for a moment when the arms cross
   quickly in front of the chest.
2. **Live mirror, raised arm.** An arm high above the head is not always recognized completely.
3. **Keyboard focus when the control disappears.** Focus still falls back to the top of the page after "Find my size",
   after removing an item from the wishlist, the size history or the measurements, and after starting the camera. Move it
   to the result or to the nearest heading. The main pages were checked at 320 px, at 200 % zoom and with the Tab key.
4. **Smart Size, unusual bodies.** Add tests for measurements at the ends of the allowed ranges and for incomplete size
   tables, and check that the explanations still make sense.
5. **Speed.** Measure loading of the landing page, Explore and the live mirror, and fix the slowest part.
6. **Error states.** Check what each page shows when the database does not answer, and that a retry works.
7. **CSV import.** Try files with common mistakes, and make each error message say how to fix the row.
8. **Dependencies.** Review security notices and update what is safe. `@mediapipe/tasks-vision` stays at 0.10.35, see
   [LIVE_MIRROR.md](LIVE_MIRROR.md).

## Needs the owner

- First real brand (Phase 7): permission and a product feed.
- Legal review of the terms and the privacy policy.
- Mobile app (Phase 8): start only when the owner says so.
- Paid services, changes to the live database, and deployments.
