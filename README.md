# BTC Race 24H — Donchian Breakout Bot

A make.fun bars-replay bot for the BTC 24h race. It trades one symbol (BTC)
with a 120-bar Donchian channel breakout: go long with full equity when the
close breaks above the highest high of the previous 120 bars, and exit the
whole position when the close breaks below the lowest low of the previous
120 bars. One order per bar at most, no trading during warm-up, fully
deterministic (no clock, environment, network or randomness).

Run locally against the kit:

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/this-repo --driver process --json
```
