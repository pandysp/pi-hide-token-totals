# Decisions

## Made by the user (2026-12-28)

| # | Decision | In their words |
|---|---|---|
| U1 | Hide `↑`, `↓`, `R` and `W` | "I don't really care about the first 4." |
| U2 | Release and install it like the other pi extensions | "Let's release it properly like all the other pi extensions I maintain and install it properly" |

## Made by the agent (pi session d9a57d3a, 2026-12-28)

| # | Decision | Why | Alternative |
|---|---|---|---|
| A1 | Edit the line pi's own footer has drawn, by wrapping `FooterComponent.prototype.render` | The user asked for a way to keep getting pi's footer improvements. pi has no setting for this | `ctx.ui.setFooter()`: the supported way, but it replaces the whole footer, so every pi change has to be copied by hand, and extensions have no direct access to the `(auto)` state or the routed model |
| A2 | Its own package, not part of `pi-minimal-tools` | That one is about tool rows and messages; its users would lose the totals or need a setting | Add it there |
| A3 | Show an error in the session if the footer can't be hooked | A throw while loading makes pi exit. That is too much for a cosmetic extension | Throw |
| A4 | No settings | It does one thing; to get the totals back, uninstall it | Choose which values to hide |
| A5 | pi 1.10.0 or newer | The oldest version on the user's own Macs that would run it | Support and test older versions |
