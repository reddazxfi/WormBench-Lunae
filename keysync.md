# KeySync (`wa.keys`) — post-merge work order

**Status: implemented in the editor. Not yet released.**
`wa.keys`, the declared action keys (`[[components.keys]]`, `ctx.key`,
`ctx.key_now`, `ctx.key_label`), the regenerated checker data, the rebuilt
`wbcheck.zip` and the two-view Keys dialog all landed together; `spec/verbs.md`,
`spec/API-5-CHANGES.md` and `MODDING.md` document them. What remains is the
release gate in section 8: the engine side is on `next-dll` and not yet shipped,
so nothing is pushed.

Verify the claim rather than trusting this line:

```powershell
cd C:\Users\lucia\Documents\GitHub\Worm-Forge-Lua-Editor
git grep -n "wa\.keys" -- src spec MODDING.md
npx tsx scripts/genEngineData.ts --check
```

Engine facts this file is written from:

- Engine repo: `C:\Users\lucia\Documents\GitHub\WormForgeNew`
- Commit: `082ed1e3def81c519fce0761881f6ef22f8e1ff5` — *“Merge PR #17
  (reddaz): action keys, remapped per machine, and wkRemapKeys”* (2026-12-10),
  on `next-dll` (`origin/next-dll`) and `herding`.
- Reachable on that commit: `adb1881c` *“Merge PR #16 (reddaz): wa.keys, every
  key synchronized”*. The `KeySync` branch is now **ancestor** of this commit
  (`git merge-base KeySync 082ed1e3` = `1116b5a2`), so **do not work from the
  `KeySync` branch**; it stops at the pre-review commit.
- This commit also adds a second Lua surface from the same PR: **declared
  action keys** (`[[components.keys]]` + `ctx.key` / `ctx.key_now` /
  `ctx.key_label`). It shares the wire budget, the replay format and the
  remap suppression with `wa.keys`. See section 3. It is not optional for a
  complete job: a pack author who reads only `wa.keys` will invent a worse
  remappable-key scheme.
- Still unverified by the author: multi-machine online playtest, v8 replay
  playback with KeySync active, and a real `wkRemapKeys.dll` + `RemapKeys.ini`.

## 0. Before you start

Re-read the merged engine, not this summary. These are the files that define
the contract, all at `082ed1e3`:

- `crates/lua-host/src/keys.rs` — the `wa.keys` bindings, the per-component
  keybind overrides (`set_local_keys`) and `local_key_override`.
- `crates/game/src/key_sync.rs` — key names, allowed VKs, the state machine,
  and `RemapKeysIni` parsing.
- `crates/engine/src/sync.rs` — wire tags, the per-frame bank budget, turn
  gating, replay application (`TAG_KEY_BANK`, `TAG_ACTION_BANK`).
- `crates/engine/src/world.rs` — `poll_watched_keys`, `poll_action_keys`,
  `local_input_is_the_matchs` (focus/chat/Esc gating), `refresh_remap_keys`.
- `crates/engine/src/apply.rs` — where the watch set, action slots, local
  keybinds and remap conflicts are installed.
- `crates/replay/src/format.rs` — `FORMAT_VERSION`, `KEY_SYNC_FORMAT_VERSION`,
  `TAG_KEYS`, `TAG_ACTIONS`, `KeyFrame`, `ActionName`.
- `crates/weapons/src/components.rs` — `KeyDecl`, `parse_key_spec`,
  `ActionSlot`, `ResolvedProfile::action_slots`.
- `crates/lua-host/src/bundles.rs` — the `ctx.key*` closures.
- `crates/engine/src/profile_tab.rs` — the loader's **Keybinds** UI.
- `docs/agent/bundles.md` — “Action keys (remappable input)”, the author-facing
  prose.

```powershell
git -C C:\Users\lucia\Documents\GitHub\WormForgeNew log --oneline 1116b5a2..082ed1e3
git -C C:\Users\lucia\Documents\GitHub\WormForgeNew show --stat 082ed1e3
```

If the API differs from sections 1–2, fix this file first, then follow the new
contract.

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
  set is locked (`wa.keys.watch: only while a pack installs`). The lock is
  taken at the end of pack loading, before any turn; call it from
  `install(ctx)`, a module's load code, or the entry chunk.
- The engine unions every pack's mask and locks it before simulation starts.
- Accepts, per item: a key-name string, an integer `0..=255`, or a whole
  number in `0.0..=255.0`. A table is iterated as a sequence (`1..n`); nested
  tables are **not** flattened, and a table item that is itself a table is an
  error, not a no-op.
- `watch` rejects reserved VKs (section 2). A bad name or reserved key is an
  error, not a silent ignore.
- No return value.

### `wa.keys.pressed(key)`

- True while the watched key is held for the **active turn's controlling
  player**, synchronized across peers.
- This is not this machine's keyboard (`wa.hud.key`) and not the compact stock
  key table (`wa.world.keys()`). All three coexist.
- An unwatched key returns `false` and logs one warning per key per match to
  `wkLua.log`; it does not throw. The warning is per verb: `pressed` and
  `pressed_now` each warn once for the same unwatched key.
- A key physically held across a turn change is suppressed until released and
  pressed again, so it never fires on frame 0 of the new turn. Suppression is
  tracked on the active machine only; peers simply see `synced` cleared.

### `wa.keys.pressed_now(key)`

- True for exactly one simulation frame on a `false -> true` transition.
- Rising edges are accumulated across multiple bank packets in the same frame,
  so a rapid tap-and-release within one tick is not lost (`synced` takes the
  latest snapshot, `pressed_now` keeps the edge).
- Same unwatched-key behavior as `pressed`.
- Treat it as a simulation-frame edge. Read it from simulation callbacks, not
  draw/HUD-only code where the frame has already advanced.

### Lifecycle and transport (documentation, not editor code)

- Only the machine controlling the active turn polls the OS keyboard and emits
  changes; all peers share one 256-bit state (eight 32-bit banks,
  `bank = vk >> 5`, `bit = 1 << (vk & 31)`).
- Waits for focus. The local sample is all zeros when WA has no focus, the chat
  box is open, or the Esc menu is up (`local_input_is_the_matchs`), so held keys
  release and re-press on focus return.
- Network packets use the existing `SYNC_MESSAGE` `0x80` carrier with
  `TAG_KEY_BANK = 0x5746_010A` (`w1 = ((sender + 1) << 8) | bank`,
  `w2 = mask`). Offline matches emit none.
- **One shared budget of 4 dirty banks per frame** across `TAG_ACTION_BANK` and
  `TAG_KEY_BANK`. Unsent banks retry on the next frame. A match that watches
  keys spread over more than four banks therefore sees up to a frame of latency
  on the rest.
- Replays (corrected against `crates/engine/src/replay.rs` `finalise`): a match
  writes a **v7** trailer only when both the `[keys]` and `[acts]` streams are
  empty. A non-empty **either** stream upgrades the file to **v8** with both
  sections present (`KEY_SYNC_FORMAT_VERSION = 8`, `TAG_KEYS = "keys"`,
  `TAG_ACTIONS = "acts"`). So a match that declares action keys but watches no
  `wa.keys` still writes v8. An older v7 tool rejects v8 with
  `Error::FormatVersion`; v2–v7 replays still play unchanged.
- A recorded action key this match does not declare **stops playback** with
  “the recording's action key `<component>.<key>` isn't declared in this
  match”. Recorded action slots are carried into this match's slots by
  `<component, key>` name, not by index, so a build that orders slots
  differently still plays them right.

## 2. Accepted key names and reserved keys

The parser is `game::key_sync::parse_key_name`; both `wa.keys` and `mod.toml`'s
`default` go through it. Names are ASCII-case-insensitive and trimmed. The full
table, including the forms this section used to miss, is in `keysync_2.md`;
this section is the summary a pack author needs and section 3 reuses.

Points that catch people out:

- **A one-digit string is a key, a two-or-more-digit string is a code.**
  `"0"`–`"9"` are the top-row digits, but `"75"` is decimal VK 75 (`0x4B`),
  `"16"` is VK 16 (`0x10`, **Shift**) and `"007"` is VK 7. The engine tries
  the decimal branch *before* the name table. So `watch("16")` is Shift, not
  the 1 and 6 keys, and an editor must show decimal codes as `"#75"` or as an
  integer or it will invent that trap.
- `"#75"` and `"0x4B"` are explicit decimal and hex codes; `"256"` and `"0x"`
  are bad names. Integers and floats are unambiguous.
- `escape`/`esc`, the Windows keys and Sleep **parse** but are refused by
  `watch` and by `mod.toml default`. `printscreen`, `sleep`, `lwin` and `rwin`
  are refused *and* have no name: they are refused by code only.
- `numlock`, `scrolllock`/`scroll`, `spacebar`, `prior`/`next`,
  `lcontrol`/`rcontrol`, `lmenu`/`rmenu` and `numpad*`-style aliases exist and
  are easy to omit from an editor list.

Reserved and refused (both by name and by code):

- `0x00`
- primary mouse `0x01`, `0x02`, `0x03`
- `VK_ESCAPE` `0x1B` (so `"esc"` / `"escape"` parses but is refused)
- `VK_SNAPSHOT` `0x2C`
- `VK_LWIN` / `VK_RWIN` `0x5B` / `0x5C`
- `VK_SLEEP` `0x5F`

That set is exactly `{0x00, 0x01, 0x02, 0x03, 0x1B, 0x2C, 0x5B, 0x5C, 0x5F}`
(`is_allowed_vk`), and it did not change in this commit. `MB3` is `0x04` and is
allowed; only the primary mouse buttons are carried by pointer sync and
refused.

### 2.1 `wkRemapKeys` suppresses keys silently

Since `082ed1e3`, if `wkRemapKeys.dll` is loaded and `RemapKeys.ini` claims a
physical key, that key is polled as up for **both** `wa.keys` and action keys
(`RemapKeysIni::effective_poll_vks`). Consequences the editor copy must not
hide:

- `watch("x")` on a machine whose `RemapKeys.ini` remaps `X` succeeds and then
  reads `false` for the whole match. The watch call is not an error.
- Only the *poll* is suppressed; `wa.keys.watch` has no way to detect it.
- Generic-modifier claims expand to both sides (`Shift` claims `LShift` and
  `RShift`); a single-side claim leaves the generic name polling the other side.
- `;` is a comment in `RemapKeys.ini`, while `#` is the decimal VK prefix.

## 3. The same commit's action keys (`ctx.key`) — document these too

This is the surface a pack should prefer for *remappable* input. `wa.keys`
names a physical key; an action names a *job* and lets each player bind their
own key to it.

### 3.1 `mod.toml` declaration

```toml
[[components.keys]]
key = "dash"                 # lowercase letters, digits, '_'; unique per component
label = "Dash"               # required, shown on the loader's Keybinds page
description = "Boost the turn's worm forward."   # optional
default = "shift"            # required; a name/"0x4B"/"#75", or an integer 0..=255
```

- `KeyDecl { key, label, description, default }`; `deny_unknown_fields`, so a
  typo is refused rather than ignored.
- `default` is parsed by `parse_key_spec`, which runs `parse_key_name` and then
  `is_allowed_vk`: reserved keys are refused **at manifest parse**, i.e. the
  whole `mod.toml` is rejected.
- Declared keys are validated per component: `key` must be
  `[a-z0-9_]+`-ish (`valid_key`), unique within the component, and `label` must
  be non-empty.
- A match may declare at most **256** action keys across all selected
  components; more is a resolve error.

### 3.2 Slots

`ResolvedProfile::action_slots()` walks `load_order()` and numbers every
declared key `0..n` (capped at `u8`). The slot is per *match selection*, not
per machine, and the replay records the slots **by name**
(`ActionName { component, key }`).

### 3.3 Lua bindings (on `ctx`, inside `install`)

| Verb | Signature | Returns |
|---|---|---|
| `ctx.key` | `ctx.key(name)` | bool — this frame's worm holds the action |
| `ctx.key_now` | `ctx.key_now(name)` | bool — the action went down this frame |
| `ctx.key_label` | `ctx.key_label(name)` | string — **this machine's** key name |

- `name` is a string: the declared `key` of *this component*. An unknown name
  errors (`mlua` error from `lookup_action`) — it does not return `false`.
- The closures are per component: component A cannot read component B's
  action, even with the same string.
- `key_label` is for HUD/presentation only. It shows the local override from
  `wormbench.toml` when present, else the declared default, formatted with
  `format_key_name` (`Dash`, `F13`, `0x4B`…). Never branch the simulation on it.

### 3.4 Local remapping — client-only, never in a profile

- The loader's **Keybinds** rows write `WormBench/wormbench.toml`
  `[keys."<component>"]` (`key = 0x4B`), read by
  `weapons::LoaderSettings::load(...).keys` and installed with
  `lua_host::set_local_keys`.
- Overrides are **client-side only**: not in a profile, never synced, never in
  a replay. Two peers with different bindings play the same match.
- The Keybinds UI captures the next pressed key, refuses a key that
  `RemapKeys.ini` claims (“… is remapped to … — choose another key”), flags an
  existing binding that a remap now suppresses (`! key conflict
  (RemapKeys.ini)`), and offers **Reset** to the declared defaults. Cap:
  `MAX_KEY_BINDS = 16` rows per component card.
- The engine also logs a warning at install for any action bound to a
  remapped key.

### 3.5 When to document which

- `ctx.key` — the default advice. Remappable, no physical-key assumption,
  survives a player's remap.
- `wa.keys` — raw physical keys, when the pack genuinely needs a key the
  player did not declare (a debug key, an in-house scheme already defined by
  the scheme rather than the player).
- `wa.world.keys()` — the stock 15-field table; unchanged; guard with
  `wa.network.active()` as before.
- `wa.hud.key` — this machine's keyboard, presentation only.

## 4. Editor changes

### 4.1 `src/data/wormbenchDefinitions.ts`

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

Add the three functions next to `wa.world.keys` (currently around line 609):

```ts
  {
    name: 'wa.keys.watch',
    parameters: [
      { name: 'key', type: 'string | int | table', description: 'A key name, a Win32 virtual-key code 0..255, or a list of either' },
    ],
    returnType: 'void',
    description: 'Declares keys to synchronize for the match. Call at pack install/load time only: an error in simulation or after the watch set locks. Names are case-insensitive (a-z, 0-9, f1-f24, numpad, modifiers, arrows, OEM keys); integer VK codes 0..255 also work. A one-digit string is a key, two or more digits are a decimal code: "75", "#75" and "0x4B" are all 0x4B, while "16" is Shift. Reserved keys are refused. The engine unions every pack\'s calls and locks the set before simulation. With wkRemapKeys loaded, a key RemapKeys.ini claims reads false for the whole match.',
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

And the action-key bindings. Check first how `ctx` is described in this file
today: if there is a `ctx` table entry (or `ctx.option` / `ctx.weapons`), add
these beside it; if not, add a `ctx` namespace entry first and note in the
change log that it is new.

```ts
  {
    name: 'ctx.key',
    parameters: [{ name: 'name', type: 'string', description: 'A declared [[components.keys]] key of this component' }],
    returnType: 'bool',
    description: 'Whether the active turn\'s player holds this component\'s declared action. Declare the action in mod.toml ([[components.keys]]) with key, label and default; each player binds their own physical key, so a remap never desyncs. An unknown name is an error.',
    example: 'if ctx.key("dash") then ... end',
  },
  {
    name: 'ctx.key_now',
    parameters: [{ name: 'name', type: 'string', description: 'A declared [[components.keys]] key of this component' }],
    returnType: 'bool',
    description: 'True for one simulation frame when this component\'s declared action goes down. An unknown name is an error.',
    example: 'if ctx.key_now("dash") then ... end',
  },
  {
    name: 'ctx.key_label',
    parameters: [{ name: 'name', type: 'string', description: 'A declared [[components.keys]] key of this component' }],
    returnType: 'string',
    description: 'This machine\'s key name for the action ("Dash", "F13", "0x4B"): the player\'s wormbench.toml [keys."<component>"] binding, else the declared default. For HUD text only; never branch simulation on it.',
    example: 'wa.hud.text({ text = ctx.key_label("dash"), x = 8, y = 8 })',
  },
```

Do **not** add a handle class. These return scalars/nil, so
`src/data/handleRegistry.ts` and `scripts/genEngineData.ts` class lists stay
untouched.

Optionally extend the existing `wa.world.keys` description with
“For arbitrary keys, use `wa.keys`; for remappable input, declare
`[[components.keys]]` and read `ctx.key`.” Do not change its behavior.

### 4.2 `mod.toml` authoring surface

`mod.toml` has no editor grammar today. If you add one (completions or a
TomlTree schema), cover `[[components.keys]]` with `key`, `label`,
`description`, `default`, and refuse reserved `default`s. If you do not, say so
in the change log and leave it to `MODDING.md`.

### 4.3 `spec/verbs.md`

Insert a section after `### wa.world.keys` (currently around line 1020):

```md
### `wa.keys`

`wa.keys.watch(key_or_list)`, `wa.keys.pressed(key)`, `wa.keys.pressed_now(key)`

Lockstep full-keyboard input for packs. `watch` declares the keys a pack needs
at install/load time (an error in simulation, and after the match locks the
set); the engine unions every pack's keys and synchronizes them for the match.
It takes a key name, a Win32 virtual-key code 0..255, or a sequence of either.
`pressed` is true while a watched key is held for the active turn's controlling
player; `pressed_now` is true for one simulation frame on a false-to-true edge.
All peers read the same state. Keys are engine-gated: chat, the Esc menu or a
lost focus release them. A key held across a turn change stays suppressed until
released and pressed again. An unwatched key reads false and warns once in
`wkLua.log`. With `wkRemapKeys` loaded, a key `RemapKeys.ini` claims reads false
for the whole match. This is not `wa.hud.key` (this machine's keyboard) or
`wa.world.keys()` (the stock key table).

Names: a-z, 0-9, f1-f24, numpad0-numpad9 (and `numpad* + - . /`), `mb3`-`mb5`,
arrows, `insert`/`delete`, `home`/`end`, `pageup`/`pagedown`, `backspace`,
`tab`, `enter`, `space`, `pause`, `capslock`, `numlock`, `scrolllock`,
`shift`/`ctrl`/`alt` and their left/right forms, and the OEM punctuation names
(`semicolon`, `plus`/`equals`, `comma`, `minus`, `period`, `slash`,
`grave`/`tilde`, `lbracket`, `backslash`, `rbracket`, `quote`). Integer VK codes
0..255 work; as strings, use `"#75"` or `"0x4B"` (a one-digit string is a key,
two or more digits are a decimal code: `"75"` is 0x4B, `"16"` is Shift).
Reserved and refused: 0x00, 0x01-0x03, Escape (0x1B), Print Screen
(0x2C), the Windows keys (0x5B/0x5C) and Sleep (0x5F).

Replays: a match that watches keys writes a format v8 trailer with `keys` and
`acts` sections; one with neither stream still writes v7, and old v7 replays
play unchanged. A v7 tool refuses v8 rather than desyncing.

Units: none

### `[["components.keys"]]` / `ctx.key`

`ctx.key(name)`, `ctx.key_now(name)`, `ctx.key_label(name)`

Declared action keys: a component lists `[[components.keys]]` (`key`, `label`,
optional `description`, `default`) in `mod.toml`, each taking a match-wide slot.
`ctx.key` is true while the active turn's player holds that action and
`ctx.key_now` for one frame on its edge; each player binds their own physical
key (the loader's Keybinds, or `[keys."<component>"]` in `wormbench.toml`), so a
remap is local and never desyncs. `ctx.key_label(name)` is this machine's key
name for HUD text only. Unknown names error. Up to 256 actions a match.

Units: none
```

Keep the existing `wa.world.keys` section; add a one-line cross-reference.

### 4.4 `spec/API-5-CHANGES.md`

Append to the **“Added by the post-1.0 DLLs”** list:

```md
- `wa.keys.watch(key_or_list)` declares lockstep-synchronized keys at pack
  install time (a list or a single name/VK code). `wa.keys.pressed(key)` and
  `wa.keys.pressed_now(key)` read the active turn's synchronized state;
  `pressed_now` is a one-frame rising edge. An unwatched key reads false and
  warns once. Raw keys and declared actions share a budget of 4 key banks per
  frame.
- `[[components.keys]]` declares remappable action keys, read with
  `ctx.key(name)` and `ctx.key_now(name)` and shown with `ctx.key_label(name)`.
  Each player's binding is local (`wormbench.toml` `[keys."<component>"]`); the
  slots travel the lockstep, the physical key does not. Unknown names error; up
  to 256 actions a match.
- KeySync replays use format v8 with `keys` and `acts` trailer sections; a
  match with neither stream still writes v7, and v2-v7 replays are unchanged.
  With `wkRemapKeys` loaded, keys `RemapKeys.ini` claims are suppressed from
  both surfaces.
```

### 4.5 Tests

In `src/services/__tests__/api5.test.ts`, add to the `silent` list:

```ts
    // Post-1.0 KeySync.
    'wa.keys.watch({ "e", "f13", "lshift", "numpad5", 0x45 })',
    'wa.on.frame(function()\n  local held = wa.keys.pressed("e")\n  if wa.keys.pressed_now(0x45) then wa.log("edge") end\nend)',
```

Add the action-key snippets to the `ctx` positive list (wherever `ctx.option`
is exercised — the checker only sees `ctx` inside an `install(ctx)`):

```ts
    'return { install = function(ctx)\n  local held = ctx.key("dash")\n  if ctx.key_now("dash") then wa.log(ctx.key_label("dash")) end\nend }',
```

Add a negative check only if the editor already has one for this class of
mistake. Do **not** add a timing lint for `watch`: the engine errors at
runtime, and a checker guess could false-positive on valid load-time code.

## 5. Regenerate and pin

`wa.keys` adds 3 `wa.*` functions, one namespace, no handle class, no receiver,
no rule id. `ctx.key`, `ctx.key_now` and `ctx.key_label` are `ctx` members, not
`wa.*` functions; confirm whether `genEngineData.ts` tracks `ctx` at all before
assuming they move any count.

```powershell
cd C:\Users\lucia\Documents\GitHub\Worm-Forge-Lua-Editor
npx tsx scripts/genEngineData.ts
Copy-Item src-tauri\src\engine_data.rs compiler-cli\src\engine_data.rs -Force
npx tsx scripts/genEngineData.ts --check
```

Counts, as measured when this was implemented:

| Table | Before | After (`wa.keys` + the three `ctx.key*` variables) |
|---|---:|---:|
| `WA_FUNCTIONS` | 149 | **155** |
| `HANDLE_CLASSES` | 17 | 17 |
| `RECEIVERS` | 17 | 17 |
| `RECORD_FIELDS` | 260 | 260 |

Three, not four: `wa.keys` adds `watch`, `pressed` and `pressed_now`. The
`ctx.key*` reads are variables, not `wa.*` verbs, and do not count (section 8).
The regeneration also picked up `wa.cpu.level`, `wa.cpu.hold` and `wa.cpu.held`,
which were already in `wormbenchDefinitions.ts` but had never been emitted into
`engine_data.rs`. Those three are why the previous checker did not resolve them.

Update the counts table in `spec/API-5-CHANGES.md` to match. Keep
`ENGINE_VERSION` / `api_version = 5` unchanged unless the merge commit itself
bumps them. `082ed1e3` lists `api_version = 5` in its fixtures and does not
bump it.

Those three `wa.cpu.*` rows also mean the `WA_FUNCTIONS` figure in
`spec/API-5-CHANGES.md` was stale at 149 before this work; it is 155 now, and
`genEngineData.ts --check` is the authority.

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

## 6. Validation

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
wa.keys.watch({ "e", "f13", "lshift", "numpad5", 0x45 })

wa.on.frame(function()
  local held = wa.keys.pressed("e")
  if wa.keys.pressed_now(0x45) then
    wa.log("edge " .. tostring(held))
  end
end)
```

```lua
-- C:\Users\lucia\AppData\Local\Temp\wb_actions.lua
return {
  install = function(ctx)
    wa.log("dash is " .. ctx.key_label("dash"))
  end,
  turn_start = function()
    if ctx.key_now("dash") then wa.log("dash") end
  end,
}
```

```powershell
cd compiler-cli
.\wbcheck.exe "$env:TEMP\wb_keysync.lua"
.\wbcheck.exe "$env:TEMP\wb_actions.lua"
# expected: checked 1 file(s): no findings
```

Also prove the old surface did not regress:

```lua
local k = wa.world.keys()
if k.q then wa.log("stock keys still work") end
```

## 7. Do not

- Do not confuse `wa.keys` with `wa.world.keys()`. They are different tables.
- Do not document `wa.keys.pressed` as local keyboard input. Use
  `wa.hud.key` for the local keyboard and `wa.keys` for synchronized input.
- Do not add `wa.keys.watch` as a per-frame subscription; it is load-time only.
- Do not document `ctx.key` as taking a VK code. It takes a declared action
  name and errors otherwise.
- Do not promise that `wa.keys.watch` errors on a `wkRemapKeys`-claimed key. It
  does not; the key just never reports held.
- Do not add a handle class, receiver registry row, or `rules.rs` entry.
- Do not bump the engine version for `wa.keys`; it is additive.
- Do not add a key-name validator that hard-fails unknown strings. The engine
  also accepts raw VK codes and is the source of truth. (A *warning* on a
  name the engine would parse as digits rather than a code is fine.)
- Do not push the editor commit until the engine ship is confirmed. The repo
  rule is commit locally, wait for the DLL release, then push.

## 8. Definition of done

- [x] `wa.keys` variable and 3 functions in `wormbenchDefinitions.ts`
- [x] `ctx.key`, `ctx.key_now`, `ctx.key_label` in `wormbenchDefinitions.ts`
      (`ctx` itself is a new `BUILTIN_VARIABLES` entry: the editor had no `ctx`
      row before, only prose in `MODDING.md`)
- [x] `spec/verbs.md` sections plus `wa.world.keys` cross-reference
- [x] `spec/API-5-CHANGES.md` bullets and regenerated counts
- [x] `MODDING.md` covers `[[components.keys]]`, the `ctx.key*` reads and the
      common key errors (the `mod.toml` grammar itself is still unmodelled)
- [x] positive `api5` snippets for `wa.keys` and `ctx.key`
- [x] Keyboard Reference updated: `wa.world.keys()` and `wa.keys` separated,
      all 256 VK codes listed with names/reserved reasons, snippets and tests
      updated (section 9)
- [x] regenerated `engine_data.rs` copied to both Rust trees
- [x] `wbcheck.exe` and `wbcheck.zip` rebuilt
- [x] `tsc`, `vitest`, both `cargo test --release`, both generator `--check`,
      and `npm run build` clean
- [ ] local commit, not pushed

Two facts recorded while implementing, so the next reader does not rediscover
them:

- **`ctx.key*` belongs in `BUILTIN_VARIABLES`, not `BUILTIN_FUNCTIONS`.**
  `docsHtml.test.ts` asserts every function falls in a `FUNCTION_SECTIONS`
  bucket, and `ctx.*` is not a `wa.*` path, so adding it as a function would
  have broken that invariant or forced a bogus section. As a variable it also
  gets the Setup badge, which is where `ctx` lives.
- **The checker does not model `ctx`.** It resolves `wa.*` strictly, so
  `wa.keys.watcht` is caught, but `ctx` is a Lua parameter: the scope check
  reports `ctx` as an undefined global when a callback body (which does not
  receive it) reads it, which is a real engine error. Reading it from `install`
  is clean. The `api5` snippet therefore stays inside `install`. Making `ctx` a
  scope-aware root on the `install = function(ctx)` signature is a checker
  feature, not a doc fix, and is not done here.

## 9. The “Keys” button (`KeyboardReference`)

The toolbar’s **Keys** button (`src/App.tsx`, the comment is at line ~2054 and
the state at ~2056) opens `src/components/KeyboardReference.tsx` (12.9 KB).
Today it documents only `wa.world.keys()` and states “WormBench has not mapped
the keyboard to virtual keys for Lua, so a pack cannot read a raw key value.”
After KeySync that is only true of `wa.world.keys()`; `wa.keys` *does* take
names and VK codes 0..255. The dialog must say both things, or it becomes the
same kind of lie the old KeycodeModal was.

### 9.1 What the dialog must show

Use two clearly separated views inside the same dialog (tabs or stacked
sections; tabs are better once 256 codes exist):

1. **Stock keys — `wa.world.keys()`**
   Keep the existing table (15 fields), live key tester and insert snippets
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

3. **(Optional, recommended) A short “declare an action instead” note.**
   One paragraph: for input a player may want to change, declare
   `[[components.keys]]` and read `ctx.key`; the loader's Keybinds page binds
   it per machine. Link the `ctx.key` row in the editor's data table.

### 9.2 Data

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

Build it from `keysync_2.md`, which now carries every parser form. The reserved
rows are still listed, greyed out with `reserved` shown. Suggested grouping:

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
- `0x90`–`0xA5` locks/modifiers (many raw-only; `0x90` `numlock`, `0x91`
  `scrolllock`, `0xA0`–`0xA5` the side-specific modifiers are named)
- `0xBA`–`0xE2` OEM/punctuation (many raw-only)
- everything else raw-only or unused

`0x2C` (Print Screen) is reserved. `0x1B` (Escape) parses by name but is
refused. `mb3` is `0x04` and is allowed; do not confuse it with the primary
mouse buttons.

Because a **string** of one digit is a key and two or more digits is a code
(`"16"` is Shift, `"75"` is F10), the dialog must not leave a decimal code bare
next to a name list: present decimal codes as `#75` or as an integer literal
(`0x4B`), and say so next to the snippet. Where a code and a name would be
confusing (`0x30`–`0x39` vs the `"0"`–`"9"` names), show both forms.

### 9.3 Snippets the copy button must emit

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

### 9.4 Copy changes in `KeyboardReference.tsx`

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
- Add the remap caveat in the `wa.keys` view: “If `wkRemapKeys.dll` is loaded
  and `RemapKeys.ini` claims this key, `wa.keys` reads it as never held.”
- `src/App.tsx` comment above the button currently says it “lists the nine
  fields `wa.world.keys()` actually returns.” It is 15 now, and the dialog is
  about to cover a second table. Update the comment and the button’s
  `title` to name both surfaces.

### 9.5 Tests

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
    `lshift` -> 0xA0, `semicolon` -> 0xBA, `numlock` -> 0x90,
    `scrolllock` -> 0x91).
  - Pin the parser's numeric rule: `"0"` -> `0x30` (a key), `"75"` -> `0x4B`,
    `"16"` -> `0x10`, `"007"` -> `0x07`, `"256"` -> `null`. The table and the
    snippets must never imply a one-digit string is a code or that `"16"` is
    the 1+6 keys.
  - Pin `digit`s inside decimal codes: `0x60`–`0x69` parse back through
    `format_key_name`, which the engine's own `format_round_trips` test
    covers; assert the same mapping here.
- Keep `wormKeys.test.ts` pinned to `wa.world.keys()`. It must still assert the
  15 stock fields and must not grow KeySync rows.
- Neither test currently runs when `WormBench-main-source` is absent. If you
  want the KeySync table pinned to the engine, reuse the engine-root search in
  `scripts/genRecordFields.ts` (`ENGINE_CANDIDATES`: `WORMBENCH_ENGINE`,
  `WormBench-main-source`, `../WormBench-engine`, `../WormForgeNew`) in a small
  shared helper, then read `crates/game/src/key_sync.rs` for the reserved
  set/name parser. Keep the skip-and-warn behavior when no engine is present.
  Note the engine root is `C:\Users\lucia\Documents\GitHub\WormForgeNew`, which
  is `../WormForgeNew` — so set `WORMBENCH_ENGINE` or rely on the last
  candidate.

### 9.6 Do not

- Do not merge `wa.keys` rows into `WORM_KEYS`; that would break the
  `wa.world.keys()` test and blur two different contracts.
- Do not show only the friendly names. The API accepts raw VK codes, so all 256
  must be visible even when the name is empty.
- Do not hide reserved codes silently. Show them, greyed, with the reason; that
  is the difference between a reference and a trap.
- Do not claim the browser tester mirrors `wa.keys.pressed`. It cannot: the
  state is synchronized and turn-gated in game.

## 10. Change log

- 2026-12-09: written from engine `KeySync` `1116b5a2` while the PR was still
  unmerged.
- (this revision): re-checked against `082ed1e3` (PR #17 merged on top of PR
  #16). Corrections made:
  - The replay rule was wrong. v8 is written when **either** `[keys]` or
    `[acts]` is non-empty, not only when `wa.keys` is used. `FORMAT_VERSION`
    is 8 and a match with no keys writes v7 with neither section.
  - Added the action-key surface (`[[components.keys]]`, `ctx.key`,
    `ctx.key_now`, `ctx.key_label`, local `[keys."<component>"]` bindings, the
    loader's Keybinds rows, 256-action cap, name-matched playback, playback
    stops on an undeclared recorded key).
  - Added `wkRemapKeys` / `RemapKeys.ini` suppression, which silently turns a
    watched key into a permanent `false`.
  - Corrected the per-frame budget: 4 banks shared with `TAG_ACTION_BANK`,
    with retry.
  - Corrected the parser description, verified by running `parse_key_name` at
    `082ed1e3`. A one-character string is a letter or a top-row digit; an
    all-digit string of two or more characters is a decimal VK, tried before
    any name, so `"75"` is `0x4B` and `"16"` is **Shift** (`0x10`). `"#75"`
    and `"0x4B"` are explicit; `"256"` is no key. Floats `0.0..=255.0` are
    accepted. Table arguments are not nested. `numlock`, `scrolllock` and
    several aliases were missing.
  - `printscreen` / `sleep` / `lwin` / `rwin` are not names at all, only
    refused codes; the earlier text implied they parse by name.
  - Corrected stale line references and the `WA_FUNCTIONS` “after” figure
    against the editor's current 149.
- Implementation pass:

  - Every box in section 8 ticked except the push, which waits on the release.
  - `WA_FUNCTIONS` 149 -> 155 in both `engine_data.rs` trees, and the
    `spec/API-5-CHANGES.md` count corrected. The old 149 was itself stale:
    `wa.cpu.level`, `wa.cpu.hold` and `wa.cpu.held` were in the TypeScript
    definitions but never emitted, so the checker did not resolve them.
  - `ctx` and the three `ctx.key*` reads went in as `BUILTIN_VARIABLES`, not
    functions: `docsHtml.test.ts` requires every function to land in a
    `FUNCTION_SECTIONS` bucket, and `ctx.*` is not a `wa.*` path.
  - `src/data/keysyncKeys.ts` lists all 256 codes with the aliases; every name
    is pinned by running it back through the model of the parser in
    `keysyncKeys.test.ts`.
  - The Keys dialog is now two views. `wa.keys` uses a 16x16 grid with a filter
    and a detail pane instead of a 256-row table, because a reference nobody
    can scan is the same failure as the old one in another shape.
  - The `api5` action-key snippet reads `ctx` from `install` only. The checker
    does not model `ctx` as a scope root, so a callback body that reads it is
    reported as an undefined global — which is, in fact, what the engine would
    do too.
  - Recorded that nothing has been implemented in the editor yet, and that
    `KeySync` is now an ancestor branch (do not work from it).
