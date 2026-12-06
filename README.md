# ClueScape – prototípus / prototype

Nyomozós játék valódi utcaképeken (Mapillary), magyarul és angolul. Első eset: *Halász Antik*.
A detective game on real street-level imagery (Mapillary), in Hungarian and English. First case: *Halász Antiques*.

- Futtatás / Run: any static server, e.g. `python3 -m http.server`, then open `index.html`.
- Mapillary token: `js/config.js` (public client token). Without it the game runs in an offline sketch view.
- Placement helper: add `?edit` to the URL, click on the scene to get clue offsets for `js/case.js`.
- Esetadatok / case data: `js/case.js`, kihallgatás / interrogation: `js/dialogue.js`.

Utcaképek / imagery © Mapillary contributors, CC BY-SA 4.0. Map © OpenStreetMap contributors.
All characters, the shop and the café are fictional.
