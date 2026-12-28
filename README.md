# pi-hide-token-totals

Hides the four token totals in [pi](https://pi.dev)'s footer. The rest stays pi's own footer.

```
before  ↑432 ↓147k R21M W501k CH99.5% $11.247 (sub) 28.7%/1.0M (auto)    claude-opus-5-6 • high
after   CH99.5% $11.247 (sub) 28.7%/1.0M (auto)                          claude-opus-5-6 • high
```

| Hidden | Total for the session |
|---|---|
| `↑432` | Input tokens sent without the cache |
| `↓147k` | Output tokens |
| `R21M` | Input tokens read from the prompt cache |
| `W501k` | Input tokens written to the prompt cache |

`/session` still shows the token counts.

## Install

```sh
pi install npm:pi-hide-token-totals
```

Then run `/reload` in open sessions. Requires **pi 1.10.0 or newer**.

## Good to know

- **pi keeps drawing the footer.** The extension only cuts the four totals out of the finished line, so changes to pi's footer in later versions show up by themselves.
- **It relies on how pi draws that line.** If a pi update writes the totals differently, they show again. If the footer can no longer be hooked, pi starts normally and shows an error.
- **With an extension that replaces the footer** (`ctx.ui.setFooter()`), it has no effect.
- **After uninstalling, restart pi.** `/reload` alone doesn't bring the totals back.

Why it works this way: [docs/decisions.md](docs/decisions.md).

## Develop

```sh
npm install
npm run check   # types
npm test        # needs tmux; also runs real pi with a clean profile, no login
```

A change users notice gets an entry under `Unreleased` in [CHANGELOG.md](CHANGELOG.md), in the same change.

## Releasing

1. Move the `Unreleased` entries in `CHANGELOG.md` under the new version, and set the same version with `npm version <version> --no-git-tag-version`.
2. Merge that to `main`, then tag it: `git tag v<version> && git push origin v<version>`.

GitHub Actions then runs the tests, publishes to npm with provenance and creates the GitHub Release.
