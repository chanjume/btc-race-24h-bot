// Donchian channel breakout (120-bar) on a single symbol (BTC).
//
// Strategy: enter long with full equity when the latest close breaks above
// the highest high of the previous 120 bars; exit the whole position when
// the latest close breaks below the lowest low of the previous 120 bars.
// Orders decided on bar k fill at bar k+1's open, so the breakout is judged
// against history that excludes the current bar. At most one order per
// reply, no orders during warm-up. Note the fill timing: a breakout signaled
// on bar k is filled at bar k+1's open, so the entry/exit price is the next
// bar's open, not the breakout close. Fully deterministic: no clock,
// environment, network access or randomness.

import { runBars, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const LOOKBACK = 120;
const MAX_SLIPPAGE_BPS = 10_000;

let symbol = '';
const highs: bigint[] = [];
const lows: bigint[] = [];

await runBars({
  onHello(state) {
    symbol = state.hello.symbols[0].symbol;
  },
  onBatch(state) {
    const bar = state.latest.get(symbol);
    if (bar === undefined) return [];

    // History strictly before this bar: the breakout compares this close
    // against the previous LOOKBACK bars only.
    const prevHighs = highs.slice(-LOOKBACK);
    const prevLows = lows.slice(-LOOKBACK);

    // Record this bar (including warm-up bars, which exist to build history)
    // before deciding, so the next batch sees it as history.
    highs.push(BigInt(bar.h));
    lows.push(BigInt(bar.l));

    // While warming up every order would be rejected (warmup): wait for the window.
    if (state.warmingUp) return [];
    if (prevHighs.length < LOOKBACK) return [];

    const close = BigInt(bar.c);
    const position = state.positions.get(symbol);
    const holding = position !== undefined && position.qty > 0n;

    let highest = prevHighs[0];
    for (const h of prevHighs) if (h > highest!) highest = h;
    let lowest = prevLows[0];
    for (const l of prevLows) if (l < lowest!) lowest = l;

    if (!holding && close > highest!) {
      const { fees } = state.hello;
      const room = state.weightRoom(symbol);
      const spend = state.cash < room ? state.cash : room;
      if (spend === 0n || spend < BigInt(fees.min_notional_quote_units)) return [];
      const order: BuyInput = { side: 'buy', symbol, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS };
      return [order];
    }

    if (holding && close < lowest!) {
      const order: SellInput = { side: 'sell', symbol, qty: position.qty, max_slippage_bps: MAX_SLIPPAGE_BPS };
      return [order];
    }

    return [];
  },
});
