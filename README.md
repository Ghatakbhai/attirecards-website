# attirecards.com: ATTIRE Cards website

The website for Cricket League Legends, and the pages behind the QR codes printed on the box.

| Address | Opens |
|---|---|
| https://attirecards.com | Home page |
| https://attirecards.com/rules | Rulebook, **QR code 1 on the box** |
| https://attirecards.com/score | Score tracker, **QR code 2 on the box** |

**Never rename or delete** the folders `rules` and `score` or the files `CNAME` and `.nojekyll`: the printed QR codes and the domain depend on them.

- The checkout link goes into `buy.js`. While it is empty, Buy shows "Orders open soon".
- The files in `a/` are built and compressed. Do not edit them here; change the source package and build again.
- The score tracker and rulebook live in `play/` (plain files, no build needed to read them). `rules/index.html` and `score/index.html` are made by `node build.mjs <version>` from the source package: raise the version number at every change. The same `play`, `rules` and `score` folders are used on app.attirecards.com.
