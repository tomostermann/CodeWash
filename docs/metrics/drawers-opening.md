# Opening of the drawers, 24 Nov 2026

Cost of creating the images of a drawer at its first opening (`useWasOpened`) instead of at startup. `dev` (`c6df66f`) against the same code with the deferred images and the local font. Electron 39.8.5, Apple M4 Pro, 120 Hz screen, empty profile, 3.5 s after the page was parsed, each drawer opened for the first time.

Raw values of the two launches made for each case (a one-off probe, not kept in the repository). Too few to conclude with a test: they give an order of magnitude.

| Drawer | Slowdown | Version | Open after (ms) | Longest frame (ms) | Images |
|---|---:|---|---:|---:|---:|
| settings | 1 | `dev` | 447, 296 | 183, 9 | 211 |
| settings | 1 | deferred | 323, 323 | 17, 33 | 211 |
| settings | 4 | `dev` | 329, 328 | 26, 25 | 211 |
| settings | 4 | deferred | 375, 366 | 76, 67 | 211 |
| achievements | 1 | `dev` | 307, 298 | 9, 9 | 7 |
| achievements | 1 | deferred | 309, 304 | 9, 9 | 7 |
| achievements | 4 | `dev` | 308, 312 | 9, 17 | 7 |
| achievements | 4 | deferred | 316, 310 | 16, 10 | 7 |
| cosmetics | 1 | `dev` | 384, 292 | 192, 9 | 4 |
| cosmetics | 1 | deferred | 315, 307 | 9, 9 | 4 |
| cosmetics | 4 | `dev` | 314, 308 | 17, 9 | 4 |
| cosmetics | 4 | deferred | 312, 311 | 17, 17 | 4 |

- Settings, slowed down 4 times: one frame of about 70 ms instead of 25, drawer open about 40 ms later. Accepted: it happens once per session, against 13.8 MB and about 250 ms saved at every startup.
- The other two drawers: no visible difference.
