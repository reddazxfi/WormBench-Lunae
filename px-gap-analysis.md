# Project X → WormBench gap analysis

**Date:** 2026-12-09
**Compared:** `D:\PXPortingModsToWF\pxdata_wfverbs\pxdata_reference.html`,
`D:\PXPortingModsToWF\wklua_and_px\utils\utils.pxl.txt`,
`D:\PXPortingModsToWF\wklua_and_px\utils\utils_red.pxl.txt`
**Against:** `spec\verbs.md` and `src\data\wormbenchDefinitions.ts` (post-1.0 surface,
`api_version = 5`).

This is a wish-list, not a commitment. PX exposes raw engine classes
(`CGObject`, `CTurnGame`, `CDisplay`, `CBitmap`, …); WormBench exposes curated
verbs. Most “PX has X” rows are therefore intentional non-goals. The verdict
column separates real gaps from what is already covered, cosmetic or a helper.

## Verdict table

| Capability | PX | WormBench today | Verdict |
|---|---|---|---|
| Send/read chat | `M_CHAT` | none | **missing** |
| Custom peer messages | `M_PXMESSAGE` (network queue, two ints) | no wire API; simulation callbacks already run on every peer | **cross-pack / presentation only** |
| End / skip a turn, force the active worm | `M_SKIPTURN`, `M_SETWORM`, `CouldSkipTurn` | `worm:take` / `release{turn="freeze"}` only | **partial** |
| Change a worm's team | `M_SETTEAM` | team is read-only after spawn | **missing** |
| Declare a winner / end the match | `SetTeamWon` | `wa.teams.surrender` only | **partial** |
| Raise/lower water, sudden death level | `M_WATERRISE`, `ALevel` | `wa.world.water()` read only | **missing** |
| Electric stun / taze | `SetMessageElectric`, `TazeArtificial`, `UnTazeArtificial` | covered by the electrical mod: `worm:take{turn="freeze"}`, `body_visible`, `worm:hit{kind="taze"}`, custom sprites | **covered (Lua)** |
| Screen shake | `ShakeX` / `ShakeY` | `wa.view.ripple` (warp), no shake | **missing** |
| Rope colour | `ropeClrA` / `ropeClrB` | none | **missing** |
| Persistent settings/storage | `CFile` / pack file access | none (sandbox) | **missing** |
| Read the scheme / game info | `CGameState.Info` | piecemeal (`gravity`, `wind`, `retreat`, `turn_clock`, `worm_selecting`, …) | **partial** |
| Current worm getter | `GetCurrentWorm()` | `worm.turn` boolean, `on.turn_start(fn(worm))` | **partial** |
| Team colour helper | `GetTeamColor` / `GetWormColor` | `worm.alliance` index 0–5 | **partial** |
| Native damage labels | `RenderDmgLabel`, `RenderLabels` | `wa.hud.text` / `on.draw` can draw custom ones | **cosmetic** |
| Read a stock weapon panel icon | `GetWeaponIcon` | write-only `wa.weapons.panel_icon`, `wa.weapons.visual` for placed weapons | **minor** |
| Spawn-point search | `CheckSpawnPoint`, `TeleportToRandom`, `IsTooCloseToObjs` | `wa.world.trace` + `object:fits` by hand | **helper** |
| Vector/angle helpers | `utils.pxl` math functions | `wa.math.sin/cos/atan` only | **helper** |
| Missile homing | `HomeAfter`, `chaseTarget`, `ApplyClustletHome` | weapon `missile.homing_*` fields + `wa.on.missile_frame` steering | **covered** |
| Input injection | `M_PLEFT`, `M_PRIGHT`, `M_SPACERLS`, … | `worm:input`, `worm:clear_keys`, `worm:set_state`, `worm:jump`, `worm:use` | **covered** |
| Sound at a point / panning | `PlayGlobalSound(..., pan)` | `wa.sound.play({x,y}, ...)` (post-1.0) | **covered** |
| Camera control | `CameraX/Y`, `ActCameraX/Y` | `wa.camera.follow/look`, `wa.world.view`, `wa.view.ripple` | **covered** |
| Weapon panel icons / pages | `GetWeaponIcon`, `SetWeaponIcon`, `GetWeaponByIndex` | `wa.panel.*`, `wa.weapons.panel_icon/visual` | **covered** |
| Live object enumeration | `Env->Objs`, `CObjList` | `wa.worms/actors/missiles/mines/crates/oil/graves/arrows.all()` | **covered** |
| Land editing / masks | `ApplyMask`, `MakeHole`, `DestrMask` | `wa.land.solid/trace/column/cut/stamp`, `wa.map` | **covered** |
| Custom explosion effects | `ApplyExplosionEffect`, `ExplodeAt` | `wa.world.explode`, `wa.on` missile hooks, `wa.draw` | **covered** |
| Weapon data read/write | `CWeapon` fields | `wa.weapons.data/replace`, `wa.weapons.visual` | **covered** |
| Turn/retreat timers | `M_SETDELAY`, `M_RETREATTIME` | `wa.world.retreat/set_retreat/turn_clock/set_turn_clock` | **covered** |
| Wind / gravity changes | `M_UPDATEWIND` | `wa.world.wind/set_wind/gravity/set_gravity` | **covered** |
| Poison a worm | `M_POISON` | `worm:poison`, `worm:gas` | **covered** |
| Force a weapon | `M_SETWEAPON` | `worm:equip`, `wa.panel.select` | **covered** |
| Show a banner | `M_SHOWMESSAGE` | `wa.hud.message_top` | **covered** |
| Rebuild the weapon panel | `M_REBUILDWPANEL` | `wa.panel.replace/layout/set_layout` | **covered** |
| Disable player control | `M_DISABLECONTROL` | `worm:take` + `worm:release{turn="freeze"}` | **covered** |
| Per-object gravity/wind | `GravityFactor`, `WindFactor` | `object.gravity`, `object.wind`; worm `gravity`/`wind`/`mass` | **covered** |

## PX messages, mapped

Most of PX's `M_*` burst is already covered one-for-one. `M_PXMESSAGE` is not a
missing simulation feature; see the section after the table. The rows with no
equivalent are the real work:

| PX message | WormBench |
|---|---|
| `M_FRAME` | `wa.on.frame` |
| `M_DRAWQUEUE` | `wa.on.draw` |
| `M_TURNBEGIN` | `wa.on.turn_start` |
| `M_TURNEND` | `wa.on.turn_end` |
| `M_POISON` | `worm:poison`, `worm:gas` |
| `M_SETDELAY` | `wa.world.set_retreat` |
| `M_RETREATTIME` | `wa.world.retreat` |
| `M_UPDATEWIND` | `wa.world.set_wind` |
| `M_SETWEAPON` | `worm:equip`, `wa.panel.select` |
| `M_SETTARGET` | `worm:input{aim}` |
| `M_SETBOUNCE` | `worm:input{bounce}` |
| `M_SHOWMESSAGE` | `wa.hud.message_top` |
| `M_REBUILDWPANEL` | `wa.panel.replace` |
| `M_DISABLECONTROL` | `worm:take` / `worm:release{turn="freeze"}` |
| `M_PLEFT`…`M_BACKSPACE` | `worm:input`, `worm:clear_keys`, `wa.world.keys`, `wa.keys` (post-1.0) |
| `M_SKIPTURN` | **none** |
| `M_SETWORM` | **none** (turns are driven by WA) |
| `M_SETTEAM` | **none** (team fixed at spawn) |
| `M_WATERRISE` | **none** (water read only) |
| `M_CHAT` | **none** |
| `M_PXMESSAGE` | no simulation gap; see below |

## `PXMESSAGE`, precisely

PX's message support is two different things:

- `RegisterPXMessage()` allocates a unique `EMType`. PX uses it for **local**
  object-to-object messages too; the touch sensor, for example, calls
  `notify->Message(ts, M_TOUCHSENSOR, ...)` on the same machine. WormBench does
  not need that: Lua already has direct handles and `on.contact` / actor
  callbacks.
- `GG->queue2->AddPXMessage(type, a, b)` puts an event on WA's **network
  queue**, delivered to every peer as `M_PXMESSAGE`. The payload is a type plus
  two integers. It is a broadcast notification, not a data channel.

In WormBench, a simulation callback is already the broadcast. Lua runs the same
simulation code on every peer (`wa.on.frame` is documented as “on every machine
alike”), so if the turn player’s callback spawns an actor, changes the wind or
fires a weapon, every peer does the same thing; there is no message to send.
The one thing PX needed the wire for was **input**: local key state that the
other peers cannot derive. WormBench now ships that natively as
`wa.world.keys()` / `wa.world.pointer()` / `wa.keys`, turn-gated. The engine’s
`W1` commit is exactly this diagnosis: local input that never goes on the wire
parts the simulations; the answer is a synchronised input channel, which
`wa.keys` is.

So `PXMESSAGE` can only do something callbacks cannot when the event starts
**outside** the simulation:

1. **Cross-pack/component messages.** One installed pack tells another
   something on the same machine. This is not networking: both run in the same
   match. WormBench’s module environments are private and the porting report
   already flags that only same-pack `shared.*` works. If packs need to talk,
   the clean fix is a local bus or a declared dependency + exported module, not
   a wire protocol.
2. **Presentation-only events from an off-turn player.** A ping, emote,
   spectator mark or “look here”. Safe only because they never touch physics;
   they need their own presentation channel, not a simulation message.
3. **A HUD/render action that must become a simulation action.** The active
   player clicks a custom widget at render time and the click has to become a
   physics change on the next tick. The correct shape is a deferred command
   queued into the next simulation callback, not a peer broadcast: the callback
   then runs everywhere. `wa.keys` already lets the active player drive menus
   and choices from inside the simulation, and `wa.world.pointer()` is
   synchronised, so most of this is already possible without a wire API.
4. **An engine event with no typed hook yet.** A generic bus would let the
   engine emit “event X” without designing a proper hook, but that is how a
   surface rots. Add the typed hook instead.
5. **Chat.** That is `M_CHAT`, not `M_PXMESSAGE`, and is player text rather
   than simulation state.

What it must not be is a general `wa.net.send` for simulation. PX’s own KeySync
shows the failure mode: its message was not replay-recorded until a native v8
trailer section was added, and letting any peer inject a simulation event is
the desync the engine’s `W0`/`W1` work was about. A pack message that can
change physics would need stable per-frame ordering, a byte cap, replay
recording and checkpointing; that is a much larger contract than “callbacks but
over the network”.

Rule of thumb:

- Changes the simulation → simulation callback, from synchronised turn-player
  input. No message API.
- Same machine, other pack → local bus or explicit module dependency.
- Presentation only, off-turn → presentation channel.
- Text → chat API.

That is why the priority list below no longer asks for a peer message bus.

## The gaps, in priority order

### 1. Chat

**PX:** `M_CHAT` carries player chat, and packs send lines as a worm.

**Why it matters:** chat commands are how a large share of PX mods are driven
(`/give`, `/vote`, `/spawn`). Without a chat hook, those ports have no entry
point except the weapon panel.

**Sketch:**

```lua
wa.on.chat(function(c)
  -- c = { text, worm, team, to = "all" | "team" | "active" }
end)

wa.chat.send("Ready when you are.", { to = "all" })
wa.chat.send("Need a bridge here.", { to = "team" })
```

**Notes:** cap at WA's line limit (127 bytes); strip control characters; decide
whether online chat is readable at all. Do not call the send from draw/HUD-only
code. Keep speech (soundbank lines) separate from text chat.

### 2. Cross-pack messaging (local, optional)

**PX:** `RegisterPXMessage` / `M_PXMESSAGE`, mostly so one PX module can talk to
another.

**Why it matters:** packs that cooperate (a tazer, a magnet, a bowling ball, a
sentry) currently need the same bundle. The porting report calls this gap
“partial”: only same-pack `shared.*` tables are supported.

**Sketch:** a same-machine bus, no network semantics:

```lua
wa.bus.emit(tag, payload)       -- delivered on this machine, next simulation
wa.bus.on(tag, function(from, payload) end)
```

or, preferably, an explicit exported module from a declared dependency
(`wf.sdk` style), which is easier to version and audit.

**Notes:** this does not need the lockstep carrier, because it never crosses
machines. If a use case does need another peer, it falls under the rule above:
simulation callbacks already run everywhere; off-turn presentation needs its own
channel. Do not implement this as `wa.net.send`.

### 3. Turn flow

**PX:** `M_SKIPTURN`, `M_SETWORM`, `CouldSkipTurn`, `SetTeamWon`.

**Why it matters:** scripted missions, cutscenes, zombies/recruits that pass
their turn, and “the boss acts now” set pieces. `worm:take` can hold a worm,
but there is no way to end the turn or hand it to a chosen worm.

**Sketch:**

```lua
wa.worms.active()                  -- the worm whose turn it is, or nil
wa.world.end_turn()                -- simulation only; as if the clock expired
wa.worms.activate(worm)            -- queue a specific worm for the next turn
wa.teams.win(team)                 -- optional; declare the match over
```

**Notes:** `end_turn` and `activate` need engine-level turn-order, scoring and
replay support. They must be recorded like any other simulation event.
`wa.teams.win` overlaps `surrender`; decide whether a mission may really end a
match before adding it.

### 4. Water and sudden death

**PX:** `M_WATERRISE`, `ALevel`, `IsCavern`.

**Why it matters:** floods, tides, lava, “the arena is sinking” maps, and
missions that raise water as a timer.

**Sketch:**

```lua
wa.world.set_water(y)              -- simulation only
wa.world.sudden_death()            -- current level / active flag
wa.world.set_sudden_death(level)   -- optional
```

**Notes:** water is part of the simulation and must be written into the replay
trailer. Check interaction with drowning, camera clamps and cavern maps.
`set_water` alone is a small, high-value addition.

### 5. Electric stun / taze — covered by a Lua mod

**PX:** `SetMessageElectric`, `SetMessageElectricDmg`,
`SetMessageElectricMissile`, `TazeArtificial`, `UnTazeArtificial`.

**WormBench:** the electrical mod does this without a native verb. It finds
targets with `wa.world.electrical_trace` / `electrical_nearby`, hides the
worm’s body, calls `worm:take{ turn = "freeze" }`, draws its own tazed sprite,
applies `worm:hit{ amount = ..., kind = "taze" }` plus velocity, and
`worm:release` when the hold ends (`examples/px/lib/electrical.lua`). Native
stun animation is not required to make the weapon read correctly.

**So:** no engine work. The only thing to verify in a port is that
`take{turn="freeze"}` plus the chosen sprite reproduces the PX feel, and that
the hold is released on turn changes, death and timeouts.

### 6. Screen shake

**PX:** `ShakeX` / `ShakeY`.

**Why it matters:** pure game feel. It is cheap, presentation-only, and has no
determinism risk. `wa.view.ripple` is a different effect (a world warp, not a
camera shake).

**Sketch:**

```lua
wa.view.shake{
  amplitude = 6,      -- px
  duration_ms = 350,
  frequency = 25,     -- shakes per second
  falloff = 200,      -- distance falloff from x, y, if given
  x = 800, y = 400,   -- optional world point
}
```

**Notes:** cap the amplitude, stack or replace the current shake, and never let
it move `wa.world.pointer()` or click targets (PX's shake is visual only).

### 7. Persistent storage

**PX:** pack file access (`CFile`), commonly used for INI/settings.

**Why it matters:** remembered options, keybinds, unlocks, statistics and
“don't show this again” state. Right now every session starts blank.

**Sketch:**

```lua
wa.storage.get(key)                -- string | number | bool | nil
wa.storage.set(key, value)
wa.storage.delete(key)
```

**Notes:** local-only, never simulation, per-pack namespace, size quota, no
paths. This is the most likely request from modders and the easiest to make
safe if it is deliberately not a filesystem API.

### 8. Scheme / game info read

**PX:** `CGameState.Info` (a `CGameInfo` snapshot).

**Why it matters:** packs currently probe the scheme one function at a time.
A single read-only snapshot is easier to use and harder to get wrong.

**Sketch:**

```lua
wa.scheme{
  worm_select, sudden_death, fall_damage, stockpiling,
  crate_odds, ...        -- names the engine already knows
}
```

**Notes:** snapshot at match start; no writes. Do not expose the raw scheme
struct.

### 9. Smaller gaps

- **Change a worm's team** (`worm:set_team(team)`) — conversions, recruits,
  “mind control”. Needs ownership, colour, ammo group and scoring rules.
- **Current worm / team colour helpers** — `wa.worms.active()` and
  `wa.teams.color(team)` are convenience wrappers, not new capability.
- **Rope colour** — `wa.view.rope_color{ local, remote }`; cosmetic, low risk.
- **Stock weapon icon read** — `wa.weapons.icon(weapon, n)` for packs that build
  their own panel; writing is already possible.
- **Spawn-point search** — `wa.world.spawn_point{ near, radius, for, tries }`
  built on `wa.world.trace` and `object:fits`; very handy for random teleports.
- **Math helpers** — `wa.math.clamp/lerp/angle_between/reflect/normalize`.
  These can live in a shared Lua module instead; only add them if determinism
  across machines matters (they are pure, so they do).
- **Native damage labels** — `RenderDmgLabel` in PX. `wa.hud.text`/`on.draw`
  already lets a pack draw its own; only add a native style if players ask.

## PX patterns that are deliberately not goals

These are engine internals PX exposes, not capabilities worth copying:

- Direct `CBitmap`/`DestrMask` pixel access and `ApplyMask`/`MakeHole` — covered
  by `wa.land.cut/stamp/solid/column` and `wa.map`.
- `CDisplay`, `CWormsApp`, `CTeamBar`, `CGUIText` — frontend/display internals;
  `wa.hud.*` and `wa.draw.*` cover the use cases.
- `CHashStore` / `CHashRecord` — the transport behind `M_PXMESSAGE`; if packs
  need to talk, expose a local bus or module export, not the hash table.
- Direct `CMissile`/`CMine`/`CFire` construction — `wa.weapons`, `wa.mines`,
  `wa.fire`, `wa.actors` cover it with clearer contracts.
- `CHashRecord.params[16]`-style untyped payloads — use named tables.

## Suggested order

1. **Chat** and **storage** — highest modder value, no simulation risk for
   storage, chat is mostly a read hook plus a bounded send.
2. **Screen shake**, **scheme snapshot**, **active worm / team colour** — cheap
   quality-of-life.
3. **Water set**, **turn flow** — high value, needs replay and turn-order work.
4. **Cross-pack bus** — only if packs actually need to talk; a declared
   dependency + exported module is usually better. Not a peer message API.
5. **Team change**, **spawn helper**, **rope colour** — niche but unlock
   specific ports.
6. **Native label rendering**, **stock icon read** — only if asked.
