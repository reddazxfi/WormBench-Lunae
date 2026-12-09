# KeySync (`wa.keys`) — post-merge work order

**Status: engine PR not merged yet. Do not wire this into the editor or ship it
until the KeySync PR lands in `next-dll`/`main`.**

This file exists so the next agent can add `wa.keys` to the editor in one pass
instead of re-discovering the branch.

- Engine repo: `C:\Users\lucia\Documents\GitHub\WormForgeNew`
- Branch: `KeySync` (local and `origin/KeySync`)
- Commit this file was written from: `1116b5a2`
  `feat(keysync): add lockstep full-keyboard synchronization (wa.keys) with
  backward-compatible v8 replay support` (2026-12-09)
- At writing time `KeySync` was one commit ahead of `next-dll`.
- Author's own pending checks: multi-machine online playtest and v8 replay
  playback with KeySync active.

## 0. Before you start

Re-read the merged engine, not this summary. If the merge squashed or renamed
things, these are the files that define the contract:

- `crates/lua-host/src/keys.rs` — the Lua bindings.
- `crates/game/src/key_sync.rs` — key names, allowed VKs, state machine.
- `crates/engine/src/sync.rs` — wire tags, turn gating, replay application.
- `crates/replay/src/format.rs` — `KEY_SYNC_FORMAT_VERSION`, `TAG_KEYS`.

```powershell
git -C C:\Users\lucia\Documents\GitHub\WormForgeNew log --oneline next-dll..KeySync
git -C C:\Users\lucia\Documents\GitHub\WormForgeNew show --stat <merged-commit>
```

If the merged API differs from sections 1–2, fix this file first, then follow
the new contract.

## 1. What the engine adds

`wa.keys` is a new global table, bound unconditionally in
`crates/lua-host/src/api.rs` (`crate::keys::bind(lua, &wa)`).

| Verb | Signature | Returns |
|---|---|---|
| `wa.keys.watch` | `wa.keys.watch(key_or_list)` | nil |
| `wa.keys.pressed` | `wa.keys.pressed(key)` | bool |
| `wa.keys.pressed_now` | `wa.keys.pressed_now(key)` | bool |

### `wa.keys.watch`

- Declares one key or a list of keys to synchronize for the match.
- **Install/load time only.** It errors inside simulation and after the watch
  set is locked (`wa.keys.watch: only while a pack installs`). Call it from
  `install(ctx)` or at pack load.
- The engine unions every pack's mask and locks it before simulation starts.
- Accepts, per item: a key name string (case-insensitive), an integer or float
  VK code `0..=255`, or a list table of either.
- `watch` rejects reserved VKs (see section 2). A bad name or reserved key is
  an error, not a silent ignore.
- No return value.

### `wa.keys.pressed(key)`

- True while the watched key is held for the **active turn's controlling
  player**, synchronized across peers.
- This is not this machine's keyboard (`wa.hud.key`) and not the compact stock
  key table (`wa.world.keys()`). All three coexist.
- An unwatched key returns `false` and logs one warning per key per match to
  `wkLua.log`; it does not throw.
- A key physically held across a turn change is suppressed until released and
  pressed again, so it never fires on frame 0 of the new turn.

### `wa.keys.pressed_now(key)`

- True for exactly one simulation frame on a `false -> true` transition.
- Rising edges are accumulated across multiple bank packets in the same frame,
  so a rapid tap-and-release within one tick is not lost.
- Same unwatched-key behavior as `pressed`.
- Treat it as a simulation-frame edge. Read it from simulation callbacks, not
  draw/HUD-only code where the frame has already advanced.

### Lifecycle and transport (documentation, not editor code)

- Only the machine controlling the active turn polls the OS keyboard and emits
  changes; all peers share one 256-bit state.
- Waits for focus: unfocused WA, open chat, or the Esc menu force all watched
  keys up (and emit releases if any were held).
- Network packets use the existing `SYNC_MESSAGE` `0x80` carrier with
  `TAG_KEY_BANK = 0x5746_010A`; offline matches emit none.
- At most 4 dirty 32-key banks per frame; the rest retry next frame.
- Replays: matches that never watch a key still write a **v7** trailer. A match
  that watches keys writes **v8** with a `[keys]` section
  (`KEY_SYNC_FORMAT_VERSION = 8`, `TAG_KEYS = "keys"`). Older v7 tools reject
  v8 with `Error::FormatVersion`; v2–v7 replays still play unchanged.

## 2. Accepted key names and reserved keys

Names are trimmed and lowercased by the engine.

| Kind | Accepted names |
|---|---|
| Letters / top-row digits | `a`..`z`, `0`..`9` |
| Function keys | `f1`..`f24` |
| Numpad | `numpad0`..`numpad9` (also `num0`..`num9`), `numpad*`/`multiply`, `numpad+`/`add`, `numpad-`/`subtract`, `numpad.`/`decimal`, `numpad/`/`divide` |
| Mouse extras | `mb3`/`middle`/`mbutton`, `mb4`/`xbutton1`, `mb5`/`xbutton2` |
| Editing | `backspace`/`back`, `tab`, `enter`/`return`, `insert`/`ins`, `delete`/`del` |
| Modifiers | `shift`, `ctrl`/`control`, `alt`/`menu`, `lshift`, `rshift`, `lctrl`, `rctrl`, `lalt`, `ralt` |
| Navigation | `pageup`/`pgup`, `pagedown`/`pgdn`, `end`, `home`, `left`, `up`, `right`, `down` |
| System | `pause`, `capslock`/`caps`, `space` |
| OEM / punctuation | `semicolon`/`;`, `plus`/`equals`/`=`, `comma`/`,`, `minus`/`-`, `period`/`.`, `slash`/`/`, `grave`/`tilde`/`` ` ``, `lbracket`/`[`, `backslash`/`\`, `rbracket`/`]`, `quote`/`'` |
| Raw codes | integer or hex `0`..`255` (Lua `0x45`) |

Reserved and refused (both by name and by code):

- `0x00`
- primary mouse `0x01`, `0x02`, `0x03`
- `VK_ESCAPE` `0x1B` (so `"esc"` / `"escape"` parses but is refused)
- `VK_SNAPSHOT` `0x2C`
- `VK_LWIN` / `VK_RWIN` `0x5B` / `0x5C`
- `VK_SLEEP` `0x5F`

`MB3` is `0x04` and is allowed; only the primary mouse buttons are carried by
pointer sync and refused.

## 3. Editor changes

### 3.1 `src/data/wormbenchDefinitions.ts`

Add the namespace near the other globals in `BUILTIN_VARIABLES` (after
`wa.world` is fine):

```ts
  {
    name: 'wa.keys',
    type: 'table',
    description: 'Lockstep full-keyboard input: declare watched keys at install, then read them for the active turn.',
    scope: 'global',
    example: 'wa.keys.watch({ "e", "f13", "mb4" })\nlocal held = wa.keys.pressed("e")',
  },
```

Add the three functions next to `wa.world.keys` (currently around line 475):

```ts
  {
    name: 'wa.keys.watch',
    parameters: [
      { name: 'key', type: 'string | int | table', description: 'A key name, a Win32 virtual-key code 0..255, or a list of either' },
    ],
    returnType: 'void',
    description: 'Declares keys to synchronize for the match. Call at pack install/load time only: an error in simulation or after the watch set locks. Names are case-insensitive (a-z, 0-9, f1-f24, numpad, modifiers, arrows, OEM keys); integer/hex VK codes 0..255 also work. Reserved keys are refused. The engine unions every pack\'s calls and locks the set before simulation.',
    example: 'wa.keys.watch({ "e", "f13", "lshift", "numpad5", 0x45 })',
  },
  {
    name: 'wa.keys.pressed',
    parameters: [{ name: 'key', type: 'string | int', description: 'A watched key name or VK code' }],
    returnType: 'bool',
    description: 'Whether the watched key is held for the active turn\'s controlling player, synchronized across peers. False for an unwatched key, with a one-time `wkLua.log` warning. Not this machine\'s keyboard (`wa.hud.key`) and not the stock table (`wa.world.keys()`); a key held across a turn change is suppressed until released.',
    example: 'if wa.keys.pressed("e") then ... end',
  },
  {
    name: 'wa.keys.pressed_now',
    parameters: [{ name: 'key', type: 'string | int', description: 'A watched key name or VK code' }],
    returnType: 'bool',
    description: 'True for one simulation frame on a false-to-true edge of a watched key, synchronized across peers. Rapid taps within one frame still count. False for an unwatched key, with a one-time `wkLua.log` warning.',
    example: 'if wa.keys.pressed_now("f13") then ... end',
  },
```

Do **not** add a handle class. These return scalars/nil, so
`src/data/handleRegistry.ts` and `scripts/genEngineData.ts` class lists stay
untouched.

Optionally extend the existing `wa.world.keys` description with
“For arbitrary keys, use `wa.keys`.” Do not change its behavior.

### 3.2 `spec/verbs.md`

Insert a section after `### wa.world.keys` (currently around line 1020):

```md
### `wa.keys`

`wa.keys.watch(key_or_list)`, `wa.keys.pressed(key)`, `wa.keys.pressed_now(key)`

Lockstep full-keyboard input for packs. `watch` declares the keys a pack needs
at install/load time (an error in simulation, and after the match locks the
set); the engine unions every pack's keys and synchronizes them for the match.
It takes a key name, a Win32 virtual-key code 0..255, or a list of either.
`pressed` is true while a watched key is held for the active turn's controlling
player; `pressed_now` is true for one simulation frame on a false-to-true edge.
All peers read the same state. Keys are engine-gated: chat, the Esc menu or a
lost focus release them. A key held across a turn change stays suppressed until
released and pressed again. An unwatched key reads false and warns once in
`wkLua.log`. This is not `wa.hud.key` (this machine's keyboard) or
`wa.world.keys()` (the stock key table).

Names: a-z, 0-9, f1-f24, numpad0-numpad9 (and `numpad* + - . /`), `mb3`-`mb5`,
arrows, `insert`/`delete`, `home`/`end`, `pageup`/`pagedown`, `backspace`,
`tab`, `enter`, `space`, `pause`, `capslock`, `shift`/`ctrl`/`alt` and their
left/right forms, and the OEM punctuation names (`semicolon`, `plus`/`equals`,
`comma`, `minus`, `period`, `slash`, `grave`/`tilde`, `lbracket`, `backslash`,
`rbracket`, `quote`). Integer/hex VK codes 0..255 also work. Reserved and
refused: 0x00, 0x01-0x03, Escape (0x1B), Print Screen (0x2C), the Windows keys
(0x5B/0x5C) and Sleep (0x5F).

Replays: a match that watches keys writes a format v8 trailer with a `keys`
section; one that watches none still writes v7, and old v7 replays play
unchanged. A v7 tool refuses v8 rather than desyncing.

Units: none
```

Keep the existing `wa.world.keys` section; add a one-line cross-reference.

### 3.3 `spec/API-5-CHANGES.md`

Append to the **“Added by the post-1.0 DLLs”** list:

```md
- `wa.keys.watch(key_or_list)` declares lockstep-synchronized keys at pack
  install time (a list or a single name/VK code). `wa.keys.pressed(key)` and
  `wa.keys.pressed_now(key)` read the active turn's synchronized state;
  `pressed_now` is a one-frame rising edge. An unwatched key reads false and
  warns once. At most 4 key banks go on the wire per frame.
- KeySync replays use format v8 with a `[keys]` trailer section; matches that
  watch no keys still write v7, and v2-v7 replays are unchanged.
```

### 3.4 Tests

In `src/services/__tests__/api5.test.ts`, add to the `silent` list:

```ts
    // Post-1.0 KeySync.
    'wa.keys.watch({ "e", "f13", "lshift", "mb4", "numpad5", 0x45 })',
    'wa.on.frame(function()\n  local held = wa.keys.pressed("e")\n  if wa.keys.pressed_now(0x45) then wa.log("edge") end\nend)',
```

Add a negative check only if the editor already has one for this class of
mistake. Do **not** add a timing lint for `watch`: the engine errors at
runtime, and a checker guess could false-positive on valid load-time code.

## 4. Regenerate and pin

`wa.keys` adds 3 `wa.*` functions, one namespace, no handle class, no receiver,
no rule id.

```powershell
cd C:\Users\lucia\Documents\GitHub\Worm-Forge-Lua-Editor
npx tsx scripts/genEngineData.ts
Copy-Item src-tauri\src\engine_data.rs compiler-cli\src\engine_data.rs -Force
npx tsx scripts/genEngineData.ts --check
```

Expected counts at the time of writing (recompute; do not trust these if the
branch moved):

| Table | Before | After |
|---|---:|---:|
| `WA_FUNCTIONS` | 149 | 152 |
| `HANDLE_CLASSES` | 17 | 17 |
| `RECEIVERS` | 17 | 17 |
| `RECORD_FIELDS` | 260 | 260 |

Update the counts table in `spec/API-5-CHANGES.md` to match. Keep
`ENGINE_VERSION` / `api_version = 5` unchanged unless the merge commit itself
bumps them.

Rebuild the checker:

```powershell
cd compiler-cli
cargo build --release
Copy-Item target\release\wbcheck.exe wbcheck.exe -Force
```

Then rebuild `wbcheck.zip` with the same 20 entries as the last sync. Do not
add new entries:

```
compiler-cli/.gitignore
compiler-cli/Cargo.lock
compiler-cli/Cargo.toml
compiler-cli/check-mods.bat
compiler-cli/check-mods.sh
compiler-cli/README.md
compiler-cli/wbcheck.exe
compiler-cli/src/checks.rs
compiler-cli/src/diagnostic.rs
compiler-cli/src/engine_data.rs
compiler-cli/src/format.rs
compiler-cli/src/lib.rs
compiler-cli/src/report.rs
compiler-cli/src/rules.rs
compiler-cli/src/scopes.rs
compiler-cli/src/walk.rs
compiler-cli/src/bin/wbcheck.rs
compiler-cli/target/release/wbcheck.exe
compiler-cli/tests/cli.rs
compiler-cli/tests/drift.rs
```

`src-tauri/src/engine_data.rs` and `compiler-cli/src/engine_data.rs` must stay
byte-identical, as must `checks.rs` and `scopes.rs`.

## 5. Validation

Run all of it:

```powershell
cd C:\Users\lucia\Documents\GitHub\Worm-Forge-Lua-Editor
npx tsc --noEmit
npx vitest run
npx tsx scripts/genEngineData.ts --check
npx tsx scripts/genRecordFields.ts --check
npm run build

cd compiler-cli
cargo test --release
cd ..\src-tauri
cargo test --release
```

Then prove the checker accepts the new surface:

```lua
-- C:\Users\lucia\AppData\Local\Temp\wb_keysync.lua
wa.keys.watch({ "e", "f13", "lshift", "mb4", "numpad5", 0x45 })

wa.on.frame(function()
  local held = wa.keys.pressed("e")
  if wa.keys.pressed_now(0x45) then
    wa.log("edge " .. tostring(held))
  end
end)
```

```powershell
cd compiler-cli
.\wbcheck.exe "$env:TEMP\wb_keysync.lua"
# expected: checked 1 file(s): no findings
```

Also prove the old surface did not regress:

```lua
local k = wa.world.keys()
if k.q then wa.log("stock keys still work") end
```

## 6. Do not

- Do not confuse `wa.keys` with `wa.world.keys()`. They are different tables.
- Do not document `wa.keys.pressed` as local keyboard input. Use
  `wa.hud.key` for the local keyboard and `wa.keys` for synchronized input.
- Do not add `wa.keys.watch` as a per-frame subscription; it is load-time only.
- Do not add a handle class, receiver registry row, or `rules.rs` entry.
- Do not bump the engine version for `wa.keys`; it is additive.
- Do not add a key-name validator that hard-fails unknown strings. The engine
  also accepts raw VK codes and is the source of truth.
- Do not push the editor commit until the engine PR is merged. The repo rule is
  commit locally, wait for the DLL release, then push.

## 7. Definition of done

- [ ] `wa.keys` variable and 3 functions in `wormbenchDefinitions.ts`
- [ ] `spec/verbs.md` section plus `wa.world.keys` cross-reference
- [ ] `spec/API-5-CHANGES.md` bullets and regenerated counts
- [ ] positive `api5` snippets
- [ ] Keys button updated: `wa.world.keys()` and `wa.keys` separated, all 256
      VK codes listed with names/reserved reasons, snippets and tests updated
- [ ] regenerated `engine_data.rs` copied to both Rust trees
- [ ] `wbcheck.exe` and `wbcheck.zip` rebuilt
- [ ] `tsc`, `vitest`, both `cargo test --release`, both generator `--check`,
      and `npm run build` clean
- [ ] local commit, not pushed

## 8. The “Keys” button (`KeyboardReference`)

The toolbar’s **Keys** button (`src/App.tsx` around line 2038) opens
`src/components/KeyboardReference.tsx`. Today it documents only
`wa.world.keys()` and states “WormBench has not mapped the keyboard to virtual
keys for Lua, so a pack cannot read a raw key value.” After KeySync that is only
true of `wa.world.keys()`; `wa.keys` *does* take names and VK codes 0..255. The
dialog must say both things, or it becomes the same kind of lie the old
KeycodeModal was.

### 8.1 What the dialog must show

Use two clearly separated views inside the same dialog (tabs or stacked
sections; tabs are better once 256 codes exist):

1. **Stock keys — `wa.world.keys()`**  
   Keep the existing 15-field table, live key tester and insert snippets
   unchanged. This is the compact in-game key table: booleans plus `digit`.
   The live panel may keep highlighting rows, because these fields really are
   this machine’s sampled stock keys.

2. **Full keyboard — `wa.keys` (KeySync, post-1.0)**  
   Show **all 256 Win32 virtual-key codes** (`0x00`..`0xFF`), not only the ones
   with friendly names. Include:
   - the code in hex and decimal,
   - every accepted name/alias for it (or “raw code only”),
   - whether `wa.keys.watch` accepts it or it is reserved and why,
   - a copy action that inserts a correct snippet.

   A 16x16 hex grid (rows `0xX0`..`0xXF`) with a search/filter and a detail
   pane is the readable way to present 256 codes. A 256-row table is acceptable
   only with grouping and a filter; do not make the user scroll blind.

   Do **not** pretend the live tester reports `wa.keys` state. `wa.keys` is the
   synchronized **active-turn player’s** key state, not this browser window’s
   keyboard. If you keep a local highlight in this view, label it as a local
   preview and say it is not what `pressed` returns online.

### 8.2 Data

Do not overload `src/data/wormKeys.ts`; its header comment and tests are
specifically about `wa.world.keys()`. Add `src/data/keysyncKeys.ts`:

```ts
/** Every Win32 VK the KeySync API can name, 0x00..0xFF. */
export interface KeysyncVk {
  vk: number;        // 0..255
  names: string[];   // canonical name first, then accepted aliases; [] for raw-only
  group: string;     // "Letters", "Digits", "Numpad", "Function", "OEM", ...
  reserved?: string; // why wa.keys.watch refuses this code
}

export const KEYSYNC_VKS: KeysyncVk[] = [/* 256 entries, 0x00..0xFF */];
```

Build it from section 2 of this file. The reserved rows are still listed, greyed
out with `reserved` shown. Suggested grouping:

- `0x00` reserved (no key)
- `0x01`–`0x06` mouse (`0x04`–`0x06` = MB3–MB5; `0x01`–`0x03` reserved)
- `0x08`–`0x0F` editing
- `0x10`–`0x14` modifiers/system
- `0x1B`, `0x20`–`0x2E` system/navigation (`0x1B` reserved)
- `0x30`–`0x39` digits
- `0x41`–`0x5A` letters
- `0x5B`–`0x5F` Windows/system (`0x5B`, `0x5C`, `0x5F` reserved)
- `0x60`–`0x6F` numpad
- `0x70`–`0x87` F1–F24
- `0x90`–`0xA5` locks/modifiers (many raw-only)
- `0xBA`–`0xE2` OEM/punctuation (many raw-only)
- everything else raw-only or unused

`0x2C` (Print Screen) is reserved. `0x1B` (Escape) parses by name but is
refused. `mb3` is `0x04` and is allowed; do not confuse it with the primary
mouse buttons.

### 8.3 Snippets the copy button must emit

For a stock row (unchanged):

```lua
-- Is "q" held right now?
local held = wa.world.keys().q
if held then
  -- ...
end
```

For a KeySync row, emit the watch declaration separately from the read, and
make the install-time requirement explicit in the comment:

```lua
-- In install(ctx): declare keys once, at pack load.
wa.keys.watch("q")

-- In a simulation callback:
if wa.keys.pressed("q") then
  -- ...
end
```

For a code that is raw-only (or a region-specific OEM key), show the code in
the snippet so it still works:

```lua
wa.keys.watch(0xE2)
local held = wa.keys.pressed(0xE2)
```

If a row is reserved, disable the copy button and show the reason.

### 8.4 Copy changes in `KeyboardReference.tsx`

- Header: `Keyboard Reference` can stay, but add a subtitle/tabs:
  `wa.world.keys()` vs `wa.keys`.
- Remove the absolute sentence at the bottom:
  “There are no keycodes: WormBench has not mapped the keyboard to virtual
  keys for Lua, so a pack cannot read a raw key value.”
  Replace with something like:
  “`wa.world.keys()` is the stock table: 15 plain values and no keycodes.
  `wa.keys` (post-1.0) takes key names or Win32 VK codes 0..255 and reports the
  active turn’s synchronized state.”
- Rename the “Not available through keys()” box to
  “Not available through `wa.world.keys()`” and add a second note:
  “Reserved in `wa.keys`: Escape, Print Screen, the Windows keys, Sleep, and
  the primary mouse buttons. MB3–MB5 and F1–F24 are available.”
- The live tester’s “is not one of the keys WormBench reads” line is correct for
  `wa.world.keys()` only. In the `wa.keys` view, any non-reserved VK is
  watchable; say so.
- `src/App.tsx` comment above the button currently says it “lists the nine
  fields `wa.world.keys()` actually returns.” It is 15 now, and the dialog is
  about to cover a second table. Update the comment and the button’s
  `title` to name both surfaces.

### 8.5 Tests

Extend the keyboard tests rather than weakening `wormKeys.test.ts`.

- Add `src/services/__tests__/keysyncKeys.test.ts`:
  - `KEYSYNC_VKS.length === 256`.
  - Codes are exactly `0..255`, no duplicates, ascending.
  - The reserved set is exactly
    `{0x00, 0x01, 0x02, 0x03, 0x1B, 0x2C, 0x5B, 0x5C, 0x5F}` and each has a
    reason.
  - Names are lowercase and each named VK has at least one name; raw-only rows
    have `names: []`.
  - Canonical names that the engine parser accepts map back to their code
    (`a` -> 0x41, `f13` -> 0x7C, `numpad5` -> 0x65, `mb4` -> 0x05,
    `lshift` -> 0xA0, `semicolon` -> 0xBA).
- Keep `wormKeys.test.ts` pinned to `wa.world.keys()`. It must still assert the
  15 stock fields and must not grow KeySync rows.
- Neither test currently runs when `WormBench-main-source` is absent. If you
  want the KeySync table pinned to the engine, reuse the engine-root search
  added to `scripts/genRecordFields.ts` (`WORMBENCH_ENGINE`,
  `WormBench-main-source`, `../WormBench-engine`, `../WormForgeNew`) in a small
  shared helper, then read `crates/game/src/key_sync.rs` for the reserved
  set/name parser. Keep the skip-and-warn behavior when no engine is present.

### 8.6 Do not

- Do not merge `wa.keys` rows into `WORM_KEYS`; that would break the
  `wa.world.keys()` test and blur two different contracts.
- Do not show only the friendly names. The API accepts raw VK codes, so all 256
  must be visible even when the name is empty.
- Do not hide reserved codes silently. Show them, greyed, with the reason; that
  is the difference between a reference and a trap.
- Do not claim the browser tester mirrors `wa.keys.pressed`. It cannot: the
  state is synchronized and turn-gated in game.

## 9. Change log

- 2026-12-09: written from engine `KeySync` `1116b5a2` while the PR was still
  unmerged. If the merged commit differs, update the metadata and sections 1–2
  before touching the editor.
