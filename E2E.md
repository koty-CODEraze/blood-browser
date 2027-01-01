# Experimental local CDP pipe browser

This branch targets nonvisual functional automation. Use an isolated test account,
an ephemeral workspace, and a local CDP pipe. The process expects JSON frames
terminated with NUL on descriptors 3 and 4. Browser-context isolation and
network interception remain active. TCP debugging and standalone tools are
unavailable. Use an upstream build for normal browsing or screenshots.

## Build the dedicated profile

Install the Blood compiler version pinned in workspace.blood and resolve the
workspace dependencies. From the checkout, choose a fresh sibling directory.

```sh
python3 tools/e2e_workspace.py ../pipe-build
cd ../pipe-build
blood build app.main --release --lto off --opt 2 -o ../blood-e2e
```

For a release comparison with ThinLTO, configure the C compiler and linker
for the target platform and replace `--lto off` with `--lto thin`. For
profile-guided optimization, collect a new profile whenever the source
changes. Check the compiler's discarded function count before comparing
results. Keep training pages separate from the measured workload.

The generator checks the app source revision before selecting declarations.
It produces a disposable build tree, leaving the source checkout and the
upstream tests intact. Run unit tests in the checkout. The generated app
package omits the HTTP/WebSocket server, CLI jobs, printing and extraction
dependencies, persistent profile I/O, desktop installation and debugger
dispatch. A profile directory supplied by a launcher will not persist data.
Only the CDP subset needed for local functional automation is supported.
The engine still performs layout, observer dispatch, JavaScript execution,
network requests, canvas work and software WebGL.

The shader interpreter can reuse uniform interpolation corners within one
draw. The bounded cache checks instruction identity and every lane of the
three input coordinates bit for bit. Fuel and the draw deadline still apply.
See pkg/webgl/grid_tests.blood for comparison with the original instructions,
including masked writes, changed weights, invalid patterns and exhaustion.

## Check function identity and reuse

With the pinned CDP test dependencies installed, run
`node tests/cdp/pipe-functions.mjs /absolute/path/to/blood-e2e --verify-counters`.
The test exercises isolated worlds, garbage collection, direct and indirect
evaluation, tagged templates, and repeated function creation. Reuse applies
to compiled code in the same realm, never the returned function or its value.
Syntax counters are diagnostic aggregates available via Performance.getMetrics.

The current profile drops cross-navigation syntax retention. Fresh requests
and isolated realms remain the default. Only the function-declaration and
indirect evaluation paths above reuse code within a realm. For interpreter
guards, run `node tests/cdp/tier-guards.mjs /absolute/path/to/blood-e2e`.

The shader interpreter also uses a per-draw 1,024-entry table keyed by
the full input bits of the sine operation. Triangles skip only clipping
planes containing all three vertices, and mixed planes use normal clipping.
Performance.getMetrics returns aggregate Work-* microseconds for tasks
lasting at least 100 microseconds and Slow-* counts for tasks at least
100 milliseconds long. These nested measurements are not additive.
Work-frame-* reports frame phase durations in microseconds. Work-foreignHits
and Work-foreignSolves count reused measurements and actual subtree solves.
Work-foreignUs is the accumulated duration of those solves. The cache keeps
local geometry for one foreignObject at a time, keyed by document and style
versions, font revision, scale, and viewport. Outer transforms and scrolling
are applied to each read. A new outer solve invalidates all cached items.

## Pipe profile boundary

The dedicated build also excludes the remote accessibility tree inspector,
heap object enumeration, trace and coverage state, inspector search and DOM
editing commands. Those commands fail as unsupported. Page scripts still
have normal DOM mutation, event handling and accessible role lookup. Run
the profile checks with Node and playwright-core from the source checkout:

```sh
node tests/cdp/pipe-profile.mjs ../blood-e2e
node tests/cdp/pipe-interpreter.mjs ../blood-e2e
```

The software shader VM recognizes a bounded interpolation loop only when
the original operations, control flow and register uses match. It retains
the original loop and fuel checks. Rectangular-grid subexpressions are
shared only when the constant coefficient and offset bits agree.

The pipe worker can send eligible WebGL draws to two independent row bands
when the task runtime reports at least six workers. With eight or more
workers, a large draw may use four bands if its estimated work is evenly
distributed. Splits preserve whole 2×2 pixel groups. The page waits for
all bands and checks each work budget before committing any pixels.
A serial pass preserves triangle order and counts
quad work. Mutable depth, stencil, transform feedback, uncertain shader
costs and unbounded staging stay on the serial path. The original fuel and
absolute deadline still apply. If a deadline expires during parallel work,
the draw reports failure without committing an incomplete band. The partial
image of a failed draw may therefore differ from the serial renderer.
Performance.getMetrics reports Work-glTaskWidth and Work-glBandDraws.

## Optional display cadence

Pass `--display-refresh-hz=120` as a single browser argument to model a 120 Hz
display. Integer rates from 30 to 240 are supported. The default stays at
60 Hz. The separate `--disable-frame-rate-limit` switch takes precedence.
Wall time and timers still run in real time. Animation callbacks may fire
more often, changing CPU load and timing-sensitive outcomes. Record the
display rate with benchmark results.

With the Playwright dependency installed in tests/cdp, run
`node tests/cdp/pipe-refresh.mjs /path/to/blood-e2e --display-refresh-hz=120`
to check timestamps, cancellation, a timer and a moving button.
