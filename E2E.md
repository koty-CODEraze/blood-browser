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
