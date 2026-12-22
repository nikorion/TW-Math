# 🧮 TiddlyWiki Math.js Widget

**English** · [Français](README.fr.md)

![Status](https://img.shields.io/badge/status-experimental-orange)

This project is under active development and is not production-ready.  
Expect breaking changes, unstable behavior, and ongoing API adjustments.

## Overview

A lightweight TiddlyWiki widget integrating Math.js for inline expression
evaluation with:

- configurable decimal separator (`point` or `comma`)
- input in EN notation: decimal point, thousands separators (space or EN comma), scientific notation
- configurable numeric precision (float or BigNumber)
- unit-aware output with automatic simplification
- LRU cache for performance
- static expression validation with friendly error messages
- KaTeX rendering by default when plugin is installed; graceful plain-text fallback

## Features

**Math.js engine**

- arithmetic and algebra
- functions: `sin`, `cos`, `sqrt`, `log`, `factorial`, `gcd`, and [all others](https://mathjs.org/docs/reference/functions.html)
- units with auto-simplification and explicit `to` conversion
- complex numbers (`2 + 3i`, `sqrt(-1)` → displayed normally)

**Unicode operators and symbols**

| Symbol | Meaning | Normalised to |
|---|---|---|
| `×` (U+00D7) | multiplication | `*` |
| `·` (U+00B7) | middle dot | `*` |
| `÷` (U+00F7) | division | `/` |
| `−` (U+2212) | minus sign | `-` |
| `–` (U+2013) | en dash | `-` |
| `°` (U+00B0) | degree | ` deg` |
| `√x` | square root | `sqrt(x)` |
| `∛x` | cube root | `cbrt(x)` |
| `π` | pi | `pi` |
| `τ` | tau = 2π | `(2*pi)` |
| `∞` | infinity | `Infinity` |
| `ℯ` (U+212F) | Euler's number | `e` |
| `‐` (U+2010) | hyphen | `-` |
| `x⁰`–`x⁹` | superscript digits (0–9) | `x^0`–`x^9` |
| `½` `¼` `¾` … | vulgar fractions (½ ⅓ ⅔ ¼ ¾ ⅕–⅘ ⅙ ⅚ ⅛–⅞) | `(1/2)` etc. |

**Notation modes**

```
<$math notation="auto">0.00000012</$math>       <!-- switches to scientific -->
<$math notation="fixed" precision="2">3.14</$math>
<$math notation="bin">42</$math>                <!-- 0b101010 -->
<$math notation="hex">255</$math>               <!-- 0xff -->
```

| Value | Behaviour |
|---|---|
| `auto` (default) | decimal; scientific for \|x\| < 1e-3 or \|x\| ≥ 1e4 (ISO 80000-1: > 4 significant figures) |
| `fixed` | always decimal |
| `scientific` | always scientific |
| `engineering` | exponent always multiple of 3 |
| `bin` | binary, prefixed `0b` |
| `oct` | octal, prefixed `0o` |
| `hex` | hexadecimal, prefixed `0x` |

**Decimal separator**

**NNBSP (U+202F, narrow no-break space)** is always used as thousands separator
per ISO 80000-1.  Only the decimal separator changes:

| `decimal` | Decimal | Example |
|---|---|---|
| `point` (default) | `.` | `1 234 567.89` |
| `comma` | `,` | `1 234 567,89` |

Scientific notation exponents use Unicode superscripts: `1.23 × 10⁻⁶` (not `10^-6`).

**Formula rendering**

`show="formula"` and `show="full"` typeset the expression. With `output="katex"` (default),
KaTeX renders it. With `output="text"`, a pretty-printer converts it to readable plain text:

| Input | KaTeX | Plain text |
|---|---|---|
| `sqrt(x^2+1)` | `\sqrt{x^{2}+1}` | `√(x²+1)` |
| `(a+b)/c` | `\frac{a+b}{c}` | `(a+b)/c` |
| `pi * r^2` | `\pi\cdot r^{2}` | `π·r²` |
| `factorial(n)` | `n!` | `n!` |
| `log10(x)` | `\log_{10}\left(x\right)` | `log₁₀(x)` |
| `pi * 1000000` | KaTeX | `π · 1 000 000` |

```
<$math show="formula">(a+b)/c</$math>
<$math show="full" mode="block">sqrt(x^2 + 1)</$math>
<$math output="text" show="formula">pi * r^2</$math>
```

> When `show="formula"`, the expression is not evaluated — `notation`,
> `precision`, `calcPrec`, and `scope` are ignored.

> When the body is a **plain numeric literal** (e.g. `42`, `-3.14`),
> `show="formula"` and `show="full"` automatically degrade to `show="result"`
> (the formula is the value itself — there is nothing distinct to show).

**Performance**

- LRU cache (500 entries) — identical expressions across refresh cycles cost nothing
- targeted cache invalidation when a referenced tiddler changes
- early-exit in render — skips re-render when the expression text is unchanged

**Static validation**

Before any evaluation, unknown identifiers are caught with a Levenshtein "did you mean?" suggestion (e.g. `sqt` → `did you mean "sqrt"?`). Syntax errors from mathjs are reformatted with position context (`Syntax error at position 4, near ")"`). All error messages are delayed 200 ms to suppress flicker while typing.

## Attributes

| Attribute | Values | Default | Description |
|---|---|---|---|
| `output` | `katex` · `text` · `raw` | `katex` | Rendering backend — KaTeX, plain text, or the result without any formatting |
| `show` | `result` · `formula` · `full` | `result` | What to display. `formula`/`full` degrade to `result` when the body is a plain literal. |
| `mode` | `inline` · `block` | `inline` | Display mode. KaTeX: render mode. `output="text"`: centres result in a block `<div>`. |
| `decimal` | `auto` · `point` · `comma` | `auto` | Decimal separator — `auto` (follows the wiki language), `point` (1.5) or `comma` (1,5). Thousands separator is always NNBSP. |
| `notation` | `auto` · `fixed` · `scientific` · `engineering` · `bin` · `oct` · `hex` | `auto` | Numeric output notation |
| `precision` | positive integer | 6 | Display digits — significant digits for `auto`/`scientific`/`engineering`, decimal places after the point for `fixed`; ignored for `bin`/`oct`/`hex` |
| `calcPrec` | `float` · `64` · `128` · `256` | `float` | Arithmetic precision mode — see warning below |
| `scope` | tiddler title or `{a:1, b:2}` | — | Variable scope injected into the expression |
| `silence` | `yes` · `no` | `no` | Suppress expression error display |

**When is `silence="yes"` useful?**

`silence="yes"` suppresses errors that come from the *expression itself*.
Use it when an expression is intentionally incomplete or conditionally invalid:

- The expression depends on a TiddlyWiki variable (`<<myVar>>`) that is not
  yet defined — the widget would show an error until the variable is populated.
- A table where some cells have no value yet, causing their expressions to
  temporarily fail.
- A live-preview context where the expression is typed incrementally and is
  invalid most of the time.

The 200 ms debounce already covers momentary invalidity while typing.
`silence` covers cases where the expression remains invalid even after
stabilizing — and showing nothing is a better experience than a permanent
error message.

## Usage

**Basic**

```
<$math>1 + 2 * 3</$math>
```

**Decimal separator**

```
<$math decimal="comma">1234567.89</$math>
```

**Show modes**

```
<$math show="result">sqrt(2)</$math>
<$math show="formula">sqrt(2)</$math>
<$math show="full" mode="block">sqrt(x^2 + 1)</$math>
```

**Force plain text output**

```
<$math output="text" show="formula">pi * r^2</$math>
```

**Store a result in a field**

`output="raw"` gives the result as computed: decimal point in every language, no thousands separator, no rounding.
A field or a filter operator such as `precision[]` can then read it, which `1.25664 × 10⁵` does not allow.

```
<$wikify name="area" text="<$math output='raw'>pi * {{!!radius}}^2</$math>">
<$button><$action-setfield area=<<area>>/>Store the area</$button>
</$wikify>
```

**Notation**

```
<$math notation="scientific">0.00000012</$math>
<$math notation="engineering" decimal="comma">1234567</$math>
<$math notation="fixed" precision="2">3.14159</$math>
<$math notation="bin">42</$math>
<$math notation="oct">42</$math>
<$math notation="hex">255</$math>
```

For `bin`, `oct`, and `hex`: `decimal` and `precision` are ignored. Non-integer values are truncated silently (`3.7` → `3`). Unit results produce an error — use `number(expr, unit)` to extract the numeric value first.

**Silence errors**

```
<$math silence="yes">bad expression</$math>
```

Renders nothing on error instead of showing an error message.

**Calculation precision**

```
<$math calcPrec="64">1e13 + 1.23456789 - 1e13</$math>
```

See the [precision and performance](#precision-and-performance) section for
when to use each mode.

**Variable scope — `scope` attribute**

**Tiddler mode**

```
<$math scope="MyVars">pi * r^2</$math>
```

`MyVars` is a tiddler with one `name: expression` per line, evaluated in order:

```
r: 5
h: 10
vol: pi * r^2 * h
```

**Inline mode**

```
<$math scope="{r: 3, h: 10}">pi * r^2 * h</$math>
```

Key rules:
- valid mathjs identifiers only: `[a-zA-Z_$][a-zA-Z0-9_$]*`
- `r2` ✓ · `my_var` ✓ · `2r` ✗ · `my-var` ✗
- no quotes on keys: `{a:1}` not `{"a":1}`
- `math.unit(5 cm)` is auto-quoted — write it without inner quotes

**Units**

```
<$math>9.81 m/s^2 * 80 kg</$math>
<$math>460 V * 20 A * 30 days to kWh</$math>
<$math>100 degF to degC</$math>
<$math>5 cm + 2 m to inch</$math>
```

**Scientific notation input**

Standard `5e9`, `1.5e-3`, `2.5e+6` notation is fully supported.

> Do **not** write `5 * e9` — that means 5 times an undefined symbol `e9`.

## LaTeX shortcuts

These macros typeset a formula written by hand, without evaluating it. Unlike `<$math>`, they need the KaTeX plugin (`$:/plugins/tiddlywiki/katex`).

| Macro | Font | Box | Display |
|---|---|---|---|
| `<<tex "…">>` | sans serif | no | in the text |
| `<<formule2 "…">>` | sans serif | yes | in the text |
| `<<formule "…">>` | sans serif | yes | centred, own line |
| `<<kat "…">>` | sans serif | no | in the text, compact |
| `<<kat1 "…">>` | sans serif | yes | in the text, compact |
| `<<kat2 "…">>` | calligraphic | no | in the text |
| `<<kat3 "…">>` | calligraphic | yes | in the text |
| `<<kat4 "…">>` | calligraphic | no | centred, own line |
| `<<kat5 "…">>` | calligraphic | yes | centred, own line |

LaTeX ignores plain spaces. After a digit, these macros keep the space and prevent a line break there: `<<kat "6 000 km">>`.

Three commands also work in every KaTeX formula, `$$…$$` included:

| Command | Result |
|---|---|
| `\e{6}` | × 10 to the power of 6, written with a dot |
| `\p{2}` | power of 2 |
| `\unit{km}` | space, then upright unit |

`\ee`, `\eee`, `\pp` and `\ppp` do the same with 2 or 3 characters without braces: `\ee12` is `\e{12}`.

The `tex` button of the editor wraps the selection in `<<kat "…">>`. It is hidden by default: show it in the control panel, *Appearance > Toolbars > Editor Toolbar*.

## Reserved identifiers

mathjs pre-defines two single-letter constants that cannot be used as variable
names without silently overriding them:

| Identifier | mathjs meaning |
|---|---|
| `e` | Euler's number, 2.718281828… (also `ℯ` U+212F) |
| `i` | imaginary unit, √−1 |

Defining `e` or `i` in the `scope` shadows these constants for the entire
expression.  Use unambiguous names instead: `euler`, `base`, `idx`, `imag`, etc.

## Precision and performance

**Default: float**

By default the widget uses native IEEE 754 `float64` — the standard JavaScript
`Number` type (~16 significant digits).  The formatter defaults to 6 decimal
places (`precision` default), which already suppresses most float artefacts
visible to humans:

| Expression | Raw float | Displayed (12 dec.) |
|---|---|---|
| `0.1 + 0.2` | `0.30000000000000004` | `0.3` ✅ |
| `9.81 * 80` | `784.8000000000001` | `784.8` ✅ |

Use float for the vast majority of expressions.

**When to use BigNumber**

Switch to a BigNumber precision mode only when float produces a **visibly
wrong result** that the default precision cap cannot fix:

| Situation | Example | Float result | BigNumber result |
|---|---|---|---|
| Catastrophic cancellation | `1e13 + 1.23456789 - 1e13` | `1.234375` ❌ | `1.23456789` ✅ |
| Subtraction residual | `0.3 - 0.1 - 0.1 - 0.1` | `-2.78e-17` ❌ | `0` ✅ |
| Integer > MAX_SAFE_INTEGER | `9007199254740993` | `9007199254740992` ❌ | `9007199254740993` ✅ |

**Calculation precision modes**

| `calcPrec` | Engine | Significant digits | Typical cost vs float |
|---|---|---|---|
| `float` (default) | IEEE 754 | ~16 | 1× baseline |
| `64` | BigNumber | 64 | ~3–4× slower |
| `128` | BigNumber | 128 | ~5–6× slower |
| `256` | BigNumber | 256 | ~8–10× slower |

**Display vs internal precision**

`calcPrec` controls internal accuracy. `precision` controls visible digits.
Raising `calcPrec` does **not** produce more visible digits — BigNumber only
reduces rounding errors in intermediate steps.

> **Note on BigNumber digit counts vs bits:**  
> `calcPrec="64"` means 64 *decimal significant digits* (~213 bits), not 64 bits.  
> `calcPrec="128"` is ~425 bits. Do not confuse with IEEE 754 bit widths.

**Display precision defaults**

| Notation | Plugin default | Typical range in practice |
|---|---|---|
| `auto` | 6 sig. digits | — |
| `fixed` | 6 decimal places | 2–4 (general public) · 6–15 (technical) |
| `scientific` | 6 sig. digits | 3–5 (publications) · 6–8 (advanced scientific work) |
| `engineering` | 6 sig. digits | 3–4 (physical components rarely need more) |
| `bin` · `oct` · `hex` | — | `precision` ignored — math.js emits the exact digit count |

**Performance thresholds (benchmarked on V8/Node.js)**

| `calcPrec` | µs/eval (arithmetic) | µs/eval (`sin`/`cos`) | Widgets before jank |
|---|---|---|---|
| `float` | ~13 µs | ~14 µs | >1000 ✅ |
| `64` | ~66 µs | ~925 µs | ~240 (arith.) / ~17 (trig) |
| `128` | ~169 µs | ~1 957 µs | ~94 (arith.) / ~8 (trig) |
| `256` | ~89 µs | ~5 346 µs | ~180 (arith.) / ~3 (trig) |

The LRU cache means these costs apply only on first evaluation per unique
expression per tiddler change.

**Hard limit: trig functions at high precision**

`sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sinh`, `cosh` are computed by
decimal.js internally.  They throw `[DecimalError] Precision limit exceeded` at
precision **≥ 510**.  The widget caps BigNumber options at 256, which is safely
within this limit.

## Installation

**Live demo**: [https://nikorion.github.io/TW-Math/](https://nikorion.github.io/TW-Math/) — try the plugin before installing it.

**From the nikorion plugin library** (TiddlyWiki then offers each new version as an update):

1. On [nikorion.github.io/TW-Plugin-Library](https://nikorion.github.io/TW-Plugin-Library/), drag the **nikorion plugin library** button onto your wiki (once per wiki).
2. Open *Control Panel → Plugins → Get more plugins → Open plugin library*, choose the nikorion tab and install **Math**.

**By hand**: download [`TW-Math-Plugin.json`](https://nikorion.github.io/TW-Math/TW-Math-Plugin.json) and drag it onto your wiki.

Requires TiddlyWiki ≥ 5.2.0.

> KaTeX (`$:/plugins/tiddlywiki/katex`) is optional — the widget falls back to plain text automatically if absent.

## Switching from tiddly-mathjs

Wikis that use the [tiddly-mathjs](https://github.com/mklauber/tiddly-mathjs) plugin by mklauber (`$:/plugins/mklauber/math.js`) can replace it with this one.
Their tiddlers need no changes: a second widget, `<$calc>`, does the same job as the original.

1. Install Math.
2. Disable or delete `$:/plugins/mklauber/math.js`.
3. Save and reload the wiki.

While the old plugin is active, it keeps `<$calc>` and this plugin leaves it alone. `<$math>` works in both cases.

`<$calc>` is there for existing content: it outputs the result as computed, without KaTeX, a decimal comma or the `<$math>` settings.
For new content, use `<$math>`.

**What changes**

The old plugin ships Math.js 2, this one Math.js 15. A few results are written differently:

| Expression | tiddly-mathjs | Math |
|---|---|---|
| `log10(1000)` | `2.9999999999999996` | `3` |
| `5 m / 2 s` | `2.5 m s` | `2.5 m / s` |
| `1000 m` | `1 km` | `1000 m` |
| `fraction(1,3)` | `0.3333333333333333` | `0.(3)` |
| `round(-2.5)` | `-2` | `-3` |

The names `eval`, `eye`, `typeof` and `var`, since renamed in Math.js, still work in `<$calc>`.

> [!WARNING]
> A JavaScript macro that loads `$:/plugins/mklauber/math.js/math.js` stops working without the old plugin, and TiddlyWiki reports an error at startup. Update or delete it before you reload the wiki.

## Links

- GitHub: <https://github.com/nikorion/TW-Math>
- Live demo: <https://nikorion.github.io/TW-Math/>

## Technical notes

- Built on [Math.js](https://mathjs.org/) — float or BigNumber instance depending on `calcPrec`
- Uses TiddlyWiki widget lifecycle (`render` / `refresh`)
- No runtime dependencies beyond Math.js (KaTeX is optional)
- Designed for single-file wikis
- Cache key: `[tiddler-title, normalized-expr, calcPrec, scope-attr]`

## Limitations

- Not a spreadsheet — no dependency graph between tiddlers
- No reactive variable propagation across widgets
- Sandbox is heuristic, not a secure VM
- KaTeX output covers common cases; advanced LaTeX (`\color`, `\align`, `\underbrace`) requires writing raw LaTeX via `<$katex />`

## Roadmap

- improved unit formatting
- LaTeX source output mode
- stricter sandbox
- performance profiling tools

## Version history

**v0.8.0 (2026-12-22)**

New LaTeX shortcuts: the macros `<<tex>>`, `<<formule>>`, `<<kat>>` and their
variants typeset a formula written by hand. `\e`, `\p` and `\unit` shorten powers
and units. A `tex` button, hidden by default, joins the editor toolbar.

**v0.7.0 (2026-12-22)**

New `output="raw"` value: the result without any formatting, to store it in a
field or pass it to a filter.

New `<$calc>` widget, compatible with tiddly-mathjs: that plugin can be replaced
without editing any tiddler. It stays inactive while tiddly-mathjs is enabled.

Fix: a comma followed by three digits was always read as a thousands separator.
`max(1,500)` gave `1500` and `pow(2,100)` failed. Between the arguments of a
function or the elements of a matrix, it now separates the values.

**v0.5.0 (2026-07-02)**

**Breaking change:** the widget is now `<$math>` instead of `<$calc>`. Update
all wikitext using the plugin.

**v0.4.0 (2026-06-15)**

`output=text` quality pass.  All modes now use NNBSP (U+202F) as thousands
separator (EN previously used commas — non-standard).  Scientific notation
exponents now render as Unicode superscripts (`10⁻⁶` instead of `10^-6`).
`show=formula` and `show=full` in text mode now group digits in large numbers
(`1 000 000`) and respect the `decimal` attribute for the decimal separator.  When the
expression body is a plain numeric literal, `show=formula` / `show=full`
degrade to `show=result` automatically.  `mode=block` is now honoured for
`output=text` (previously ignored) — the result is wrapped in a centred block
`<div>`.

**v0.3.0 (2026-06-13)**

New `output` attribute (`katex` default / `text`). KaTeX is now opt-out rather
than opt-in: active by default when the plugin is installed, graceful
pretty-printed plain-text fallback otherwise. Plain text mode uses a new
pretty-printer (`prettyprint.js`) for formula rendering (π, ·, superscripts,
√, ∛, !, log₂…). Complex numbers are now displayed normally instead of
producing an error. Temperatures render with `°C` / `°F` symbols.
Integer-base notation (`bin`/`oct`/`hex`) now truncates non-integer values
correctly. EN-style comma accepted as thousands separator on input (`1,000,000`).

**v0.2.0 (2026-06-12)**

Simplified API: `show` and `mode` replace `render`; input is now EN-only; all
output passes through KaTeX (with plain-text fallback). New `show="full"` mode
renders formula and result together. `notation` replaces `scientific` (and gains
`"bin"`, `"oct"`, `"hex"` for integer-base output). `scope` replaces `data`.
`calcPrec` replaces `precision` for calculation precision; `precision` is now
the display digit count.

**v0.1.0 (2026-06-06)**

Initial public release.  Establishes the plugin structure and evaluation
pipeline.  All features are experimental and subject to breaking changes.

## Credits

Inspired by the original [tiddly-mathjs](https://github.com/mklauber/tiddly-mathjs)
by mklauber.  The TiddlyWiki integration patterns and overall structure derive
from that work.

Mathematical evaluation by [Math.js](https://github.com/josdejong/mathjs),
created by Jos de Jong and the Math.js community.

Icon from [SVG Repo](https://www.svgrepo.com/svg/260088/calculator) —
see SVG Repo terms of use.

Developed with assistance from OpenAI ChatGPT and Anthropic Claude for code
review, refactoring, and documentation.

## Development

Clone [tw-dev](https://github.com/nikorion/tw-dev) next to this repository: `pnpm dev` runs it, and it links by itself the nikorion plugins the dev wiki loads — from clones sitting next to this one (`../TW-Math`…), so your edits to them are live, otherwise from a read-only copy it fetches from GitHub. No symlink, no `TIDDLYWIKI_PLUGIN_PATH`, no admin rights. `pnpm build` alone still needs `TIDDLYWIKI_PLUGIN_PATH`: point it to `../tw-dev/.state/TW-Math/plugins`, created by `pnpm dev`.

```sh
pnpm install
pnpm dev     # dev wiki + hot reload; the URL (random free port) is printed on start
pnpm build   # dist/TW-Math-Plugin.json + docs/ (demo wiki, published by CI)
```

### Updating Math.js

`src/math/modules/math.min.js` is a vendored, committed copy of Math.js's prebuilt browser bundle: `pnpm dev` and `pnpm build` never rebuild it. To pick up a new Math.js release:

```sh
pnpm update:mathjs
```

This chains three steps. `pnpm update mathjs --latest` bumps the `mathjs` dev dependency. `pnpm vendor:mathjs` then copies `node_modules/mathjs/lib/browser/math.js` into `math.min.js`, with the TiddlyWiki module header on top and the licence banners inlined, and updates the Math.js version line of both `licence.tid` files. Finally, `pnpm build` checks that the plugin still builds. The vendoring script stops with an error if the shape of the bundle changes, so a new release is never vendored blindly. Check the widget in the dev wiki afterwards.

## License

MIT License — see `LICENSE`  
Includes Math.js (Apache 2.0)
