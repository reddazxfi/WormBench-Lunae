# WormBench 1.0 / Lua API 5: what changed

This is the migration note for packs written against **API 4** (WormBench
0.9.x). WormBench 1.0 is **Lua API 5**. The canonical verb list is
`spec/verbs.md`; this page is the short version of what moved, vanished or
started behaving differently.

The manifest value is now:

```toml
api_version = 5
```

A pack that still declares `4` is refused by the engine with a pointer to the
1.0 release notes. The editor, the checker data and both Rust checkers use the
same API 5 surface.

## Quick rename table

| API 4 | API 5 |
|---|---|
| `worm:hurt(...)` | `worm:hit(...)` |
| `a:despawn()` | `a:remove()` |
| `a:cut(...)` | `wa.land.cut(...)` |
| `a:spawn(...)` | `wa.actors.spawn(...)` |
| `a:sound(...)` | `wa.sound.play(a, ...)` |
| `a:angle`, `a:scale`, `a:tint`, `a:blend` | `a:gfx{ angle, scale, tint, blend }` |
| `a:gravity()` | `a.gravity` (a factor) |
| `a:advance()` | `a:frame(i)` with a pack-owned counter |
| `worm:drop()` | `worm:release(0, 0)` |
| `worm:air_fire(...)` | weapon data: `defaults = { airborne = true }` |
| `worm:allow_death()` | `worm:die{ settled = true }` |
| actor `on.bump` | actor `on.contact` |
| actor `on.contact` | actor `on.touched` |
| mine `on_bump` | mine `on_contact` |
| `keys().sprint` | `shift` |
| `worm:set_state("sinking")` | `worm:set_state("tumbling")` |
| `worm:set_state(... "sliding" ...)` | `worm:set_state(... "falling" ...)` |
| `wa.world.sky` (number) | `wa.world.sky()` (function) |
| `projectile.cluster` | `projectile.cluster_sprite` |
| `wa.weapons.retarget{ cluster = ... }` | `wa.weapons.retarget{ cluster_sprite = ... }` |
| `wa.draw.quads{...}` | `brush:boxes(list)` or `brush:quads(list)` |
| `object.uid` | `object.id`, or `a.id` on actors |

## Removed, with no alias

These are hard errors or silent removals in 1.0; do not keep a fallback in new
code.

- `wa.weapons.register`. Use `wa.weapons.replace`; a bundle's weapon always
  claims its slot through replace.
- `wa.on.gravity_before` and `wa.on.gravity_after`. There is no gravity-step
  hook replacement.
- `a:advance()`. Count frames yourself and call `a:frame(i)`.
- `wa.actors.kind`. An actor's kind is always `"actor"`; keep pack state by
  `a.id`.
- `worm.state_address`. Use `worm.state` names. `worm.state_id` and
  `worm.state_label` are diagnostics-build-only and are for logs, never for
  behaviour.
- `on_collect` and `hit.blast_damage` as weapon-data spellings. `auto_use` and
  `hit.power` are the current names.
- `mole_dig_rotation` from a weapon claim.
- `params.truecolor` and `params.gpu_worm_sprites` from a weapon claim.
- Spawn keys `kind`, `from`, `on_explode`, `collide*`, `as_object`, `screen`,
  `cluster`, top-level `shape`, `solid` and `mask*`.
- A claim's `actor` and `airborne`, and a declarative `spawn = { ... }` claim
  step. Claim steps are functions that spawn with `wa.actors.spawn`; a
  weapon's airborne setting is weapon data.

## Worms

### Taking and releasing

`worm:take` no longer takes `hide`:

```lua
worm:take{ turn = "run", fire = true, fire_as = "bungee" }
```

Hide the worm with `worm.visible = false` or `worm.body_visible = false`.
`worm:carry(x, y)` moves only a taken worm; a worm the pack never took is
refused. `worm:release(vx, vy)` gives it back, and `worm:drop()` is gone.

`worm:allow_death()` is gone. A worm that should die once it settles uses:

```lua
worm:die{ settled = true }
```

### States

`worm.state` names the readable states, including the states added or renamed in
1.0:

- `sliding` became `falling`.
- Added `rope_firing`, `torching`, `after_rope`, `getting_up` and `skimming`.
- `state` has 31 readable names in 1.0; the engine's debug label table has 32,
  and only `ledge` is still marked uncertain.
- `worm:set_state` accepts exactly five names: `standing`, `falling`, `bungee`,
  `tumbling` and `teleporting`.
- `worm:set_state` is an ordinary verb now: every build, any bundle, no
  `debug_worm_state` opt-in. It is still simulation-only, and a worm in WA's
  death is left alone.

`worm:commit_health()` and `worm:teleport_pose()` are available for pack
health-display and teleport-pose work.

### New worm fields

- `worm.mass`: WA's hit/blast push is divided by it, and it weighs the worm when
  bodies trade speed.
- `worm.shape`: `"worm"`, `"mine"` or `nil`.

### HUD and drawing

`wa.hud.line` now takes the GPU form:

```lua
wa.hud.line("Score", { font = "medium", color = "yellow" })
```

It draws on the GPU, handles newlines and wrapping, and has a 1023-byte limit.
`wa.hud.text` has a 255-byte limit and the same newline/wrapping rules.

New HUD/drawing surface in 1.0 includes `wa.hud.size`, `wa.hud.sprite`,
`wa.hud.rect`, `wa.hud.text`, `wa.draw.brush`, `wa.draw.tiles`,
`wa.draw.flakes` and `wa.draw.puffs`.

`wa.draw.brush` is the batch path: `wa.draw.quad` is unchanged, and a brush
replaces `wa.draw.quads`. A brush makes a sheet ready once, then `brush:box`,
`brush:boxes` and `brush:quads` draw many boxes or quads without allocating
tables each rendered frame:

```lua
local glow = wa.draw.brush{ sprite = "sprites/Glow.png", blend = "add" }

wa.on.draw(function()
  glow:box(x, y, 24, 24, angle)
  glow:boxes(puffs, #puffs // 7)
end)
```

`wa.on.skim(fn)` reports a worm skimming off the water, and
`wa.on.missile_frame` takes `{ weapons, phase }` to skip missiles it does not
need.

### Sound and view

- `wa.sound.ambient(...)` returns an ambient handle with `:set(...)` and
  `:stop(...)`.
- `wa.view.disable_zoom()` disables zoom for this machine.
- `wa.world.view()` is draw/HUD-only. It is refused in simulation callbacks,
  like `wa.fog.visible` and `wa.fog.shade`.

## Actors

`wa.actors.spawn` now takes collision and physics in a `body` table:

```lua
wa.actors.spawn{
  sprite = "sprites/thing.png",
  x = 100, y = 200,
  body = {
    physics = "mine",
    shape = "sprites/thing_mask.png",
    hits = { land = true, worms = true },
    hit_by = "all",
    pushed_by = { worms = 1 },
    layer = "object",
    mask = true,
  },
}
```

`gravity` is a plain factor (`1`, not `true`). A spawn with no `body` has no
collision and nothing hits it. The old legacy spawn keys listed above are hard
errors rather than a second accepted form.

Actor hooks follow the engine's meaning:

- `on.touched`: something ran into the actor.
- `on.contact`: the actor's own movement hit something.
- Mines use `on_contact`.

## Weapon claims and records

Cluster art is top-level now:

- `cluster_sprite`
- `cluster_homing_sprite`
- `cluster_homing` (`stock.homing_missile`, `stock.homing_pigeon`,
  `stock.magic_bullet`)

`projectile.cluster` is `projectile.cluster_sprite`. The old held-pose tricks
are replaced by `hold_as = "stock.<name>"`.

`wa.weapons.replace` accepts **64** spec keys in 1.0. The old `wa.weapons.register` form is gone; a bundle's weapon always uses `replace`, and its panel slot comes from the `slot` key.
The record groups are **17**; Armageddon's meteors are the new group:

```lua
wa.weapons.replace{
  copy_from = "stock.armageddon",
  armageddon = {
    meteor = {
      explosion = { power = 90 },
      sprite = 50,
      action = "homing",
      homing = { time = 3000 },
    },
  },
}
```

`armageddon.meteor.*` is a missile body four bytes early and applies only to
Armageddon behaviour (`fires.subtype = 24`).

`wa.weapons.retarget` uses `cluster_sprite` for the swapped cluster sprite.

## Crates and panels

### `wa.crates.set_drop`

```lua
wa.crates.set_drop("pop", { pitch = 3, height = { min = 30, max = 50 } })
wa.crates.set_drop(false) -- WA's own drops again
```

Makes WA's own crates (the turn drop and Crate Shower) pop in until changed
or the round ends; each round starts with the stock drops. `height` is pixels above the land, or a deterministic `{ min, max }`
range; `pitch` is 0 to 12 semitones. Call it from an install or a simulation
callback, never from `wa.on.draw` / `wa.on.hud`. Crates from
`wa.crates.spawn` and donor cards are unchanged.

`wa.crates.odds`, `set_odds`, `shares` and `set_shares` are the other crate
control verbs.

### `wa.panel.stock`

```lua
local panel = wa.panel.stock()
```

Returns WA's own panel on this machine's screen during `wa.on.hud`: `nil` while
it is shut, else `{ x, y, w, h, open, opened, cells }` in screen pixels. Each
cell is `{ weapon = id, x, y, size = 24 }`. It is presentation-only and nothing
is synchronized. The rest of the pack-owned panel surface is
`wa.panel.replace`, `mouse`, `capture` and `select`.

## Teams, objects and actors

- `wa.teams.surrender(team)` and `wa.teams.surrendered(team)` expose WA's own
  Surrender.
- `object.uid` is gone. `object.id` and `a.id` are the match-wide body id;
  actors, objects and missiles share it, starting at 256 past `worm.id`.
- The body id is the same in `wa.missiles.all()`, `wa.on.missile_frame`, an
  `on_explode` event's `missile` and what `wa.weapons.launch` returns.

## Added since the RC5 sync

These reached the engine between RC5 and the 1.0 release candidate and are now
in `spec/verbs.md`, the editor tables and both Rust checkers.

- `wa.on.frame(fn)` runs once per simulation frame, after WA's own frame, with
  no arguments. It is a simulation callback with no worm or actor of its own:
  spawns there name their owner (`owner = "none"` for no team).
- `wa.world.explode{ x, y, owner, damage = 50, id = 100, below = true }` makes
  WA's own explosion at a point. `owner` is required; `"none"` is no team's.
- `wa.magnetism.field` also accepts a point (`{ x, y }`), and `field:move(x, y)`
  moves such a field from the next simulation step. Fields on an actor move
  with it and cannot be moved.
- `wa.mines.spawn{ owner = "none", x, y }` lays the map's mine at the world
  root: its blasts and hits are no team's.
- `wa.hud.key(name)` reads this machine's keyboard inside `wa.on.hud`, and
  `wa.panel.close()` shuts WA's panel on this machine. Both are HUD-only and
  unsynchronized.
- `a:sleep(frames, { near = px })` skips an actor's frame calls until it wakes
  (0..3000 frames; land, water, a hit, a warp, damage or a nearby living worm);
  the waking call's `ev.slept` counts the skipped calls.
- `a.alive` and `object.alive` report whether a handle still lives. `a.grab`
  (true, false, `"worm"`, `"projectile"`) says what may pick an actor up.
- `worm.shots` is the selected weapon's shots per use (1..127, writable from
  simulation callbacks); `worm.shots_used` is read only.
- `mine.fuse` is writable from simulation callbacks (`-1` rolls it when the
  mine triggers, else 0..10000 ms).
- A claim's `hold.draw_hand = false` loads the hand sheet without drawing it,
  and `crosshair = false` keeps WA's aiming crosshair undrawn while that weapon
  is out (for a weapon that draws its own).
- `worm:jetpack_steer(on, { speed_limit = false })` lifts the scheme's Maximum
  Jet Pack Speed for that worm until the next call.
- `wa.world.trace` and `wa.world.collides` take `"actors"` and `"missiles"` in
  `with`, plus `grab = { "object", "worm", "projectile" }`.

## Added by the post-1.0 DLLs

These are on the engine's `next-dll` branch after 1.0.0. The editor tables and
both Rust checkers now know them, so they are documented and not reported as
typos. These are additive DLL-only surface (`wa.scheme`, `object.normal_gravity`,
`hide_enemy_pan`, `body.mask` `only_worms`, `wa.fire.spawn` `decay_mode`,
`land.column`, the brush size and kept draws, `wa.teams.name`, `wa.cpu`,
`wa.land.set_indestructible`, `worm:cure`, `worm:equip{ instant = false }`):
test for them before calling on an older DLL.

- `wa.map.info()`, `wa.map.objects([type])` and `wa.map.object(name)` expose the
  match's frozen map layer: size, theme and placed objects. `wa.map.deal()` is
  gone: a map's script now runs only when the profile selects Core utilities'
  **Map scripts** (`core.map_scripts`), and a mission's weapons are its script's
  job (`worm:ammo` at the first turn start).
- `wa.on.missile_contact(fn, { weapons })` runs after WA's frame for every
  obstacle a WA missile runs into: each bounce and the hit that ends it.
- `wa.hud.reserve(h)` keeps a band over the wind bar for a pack's own bar; the
  utility tray and bottom-right windows move up over it.
- `wa.land.column(x, y0, y1)` lists the land in one map column as runs of whole
  rows (`{ top1, bottom1, ... }`).
- `wa.draw.quad` and `wa.draw.brush` take `occluded_by = { "terrain", "water" }`
  and `glow = true`; a brush also has `width` and `height`.
- `brush:keep({ on_land = true })` returns a kept handle the engine draws every
  rendered frame; `kept:boxes`, `kept:quads`, `kept:clear`, `kept:remove`,
  `kept.count` and `kept.visible` fill and manage it.
- `mine:disarm()` stops a counting mine and restores its built fuse;
  `mine.proximity` reads and writes whether WA's proximity check triggers a
  stock mine (`nil` for other objects; writes require simulation callbacks;
  turning it back on restores the built flags); `object.wind` reads and writes
  a stock object's wind factor.
- `a.light` and `wa.fog.light` take `color = 0xRRGGBB` (light mode only).
- `worm:release(vx, vy, { tumble, suppress_auto_parachute, landed })`: `landed`
  counts the worm as having touched land (the Swim Suit's water).
- `wa.sound.play({ x, y }, sound [, flags | { flags, pitch }])` plays a stock
  sound or pack WAV at a point with no body and returns a voice (`v:move(x, y)`);
  at most 128 point sounds at once, and a speech line refuses a point. `pitch`
  is `-24..24` semitones and applies only to numeric stock sound IDs (passing
  `pitch` with a string path raises an error).
- `wa.sound.loop(target, path, { volume, pitch, fade_ms })` loops a pack WAV
  at a worm, actor or object and returns a `LoopHandle` (`h:set`, `h:stop`).
- `m.is_bit` on `wa.on.missile_frame`, `ev.is_bit` on `wa.on.missile_contact`
  (and on a freed missile snapshot) and on a weapon claim's `on_explode`
  event, and `object.is_bit` on a live stock missile: true for a cluster bit,
  false for a primary round, nil for anything else.
- `worm.herd` reads and writes WA's native herd size for a placed or thrown
  weapon (1..99, default 3); `fires.herd` is its weapon-data boolean alias.
- `worm.poisoned` is true while WA draws the worm green for its poison.
- `wa.draw.quad` and `wa.draw.brush` take `over_labels = true` (front draws
  only) to draw over the worms' labels as well as the world, and a `sprite`
  may name a stock sprite once a component lists it in
  `wa.assets.load{ wa_sprites }`.
- KeySync, the full keyboard through the lockstep: `wa.keys.watch(key_or_list)`
  declares the keys a pack needs while it installs (an error in simulation or
  after the set locks); `wa.keys.pressed(key)` reads the active turn's
  synchronized state and `wa.keys.pressed_now(key)` its one-frame rising edge.
  A key name, a Win32 virtual-key code 0..255, or a sequence of either. Reserved:
  Escape, Print Screen, the Windows keys, Sleep, and the three primary mouse
  buttons. An unwatched key reads false and warns once. These are two separate
  surfaces: this one is the raw keyboard, `wa.world.keys()` keeps the fifteen
  stock fields.
- Action keys, for input a player may want to move off the key the pack
  assumed: `[[components.keys]]` in `mod.toml` (`key`, `label`, optional
  `description`, `default`) declares up to 256 actions a match, and the install
  parameter reads them with `ctx.key(name)`, `ctx.key_now(name)` and
  `ctx.key_label(name)` (alongside the existing install-context fields/helpers
  `ctx.id`, `ctx.bundle`, `ctx.type`, `ctx.selected`, `ctx.weapons`,
  `ctx.placed`, `ctx.position`, `ctx.launch_only`, `ctx.data`, `ctx.option`,
  `ctx.options`, and `ctx.weapon_options`). Each machine binds its own physical
  key on the loader's Keybinds page (or `[keys."<component>"]` in
  `wormbench.toml`), so a rebind stays local: the slots travel the lockstep,
  the key does not. `ctx.key_label` is for HUD text only. An undeclared name
  is an error.
- KeySync and the action keys share the wire budget (4 dirty 32-key banks a
  frame) and the replay: a match that watches keys or declares actions writes a
  format v8 trailer with `keys` and `acts` sections, where a match with neither
  still writes v7, and a v2-v7 replay plays unchanged. An action recorded under
  a name this match does not declare stops playback instead of desyncing.
- With `wkRemapKeys.dll` loaded, a physical key claimed in `RemapKeys.ini` is
  polled as up for both `wa.keys` and the action keys, so a watched key can be
  accepted and then read false for the whole match. The editor does not model
  the ini; a pack can only document the behaviour.
- Missile states on `wa.on.missile_frame` (`game::missile_state`): the read-only
  `m.action` ("none", "homing", "standard", "roam", "dig", "cluster") is the
  missile's own action, read from WA's `MISSILE_ACTION` (`+0x330`), so a cluster
  bit reports its own rather than its parent weapon's type. `m.state` is the
  phase inside that action and nil where the action has none: "arming"/"locked"/
  "expired" for homing, "walking"/"airborne"/"underwater"/"flying"/"swimming"/
  "falling" for roam, "diving"/"digging"/"done" for dig. Each action also adds
  `m.homing`, `m.homing_kind`, `m.homing_arm_ms`, `m.homing_time_ms`,
  `m.target_x`/`m.target_y`, `m.underwater`, `m.roam_gas`,
  `m.roam_gas_delay_ms`, `m.dig_ticks` and `m.dig_sprite`, and those are nil
  outside their action. This is a different kind of state from `worm.state`:
  WA has no single missile state word, so these are derived from each action's
  own fields. `m.sprite` stays the flight sprite only.
- `wa.teams.name(team)` returns the team's name as the match shows it, up to
  16 characters, or nil outside a match or for a team not in it. Any callback.
- `wa.land.set_indestructible{ shape, ... }` makes the map's land in a circle,
  rectangle, or outline uncuttable for the rest of the match (install or
  simulation callbacks); it returns the pixels the shape covers.
- `worm:cure{ animation = true }` clears the worm's poison as WA's health crate
  does (dose, this turn's immunities, and poison already taken this turn) and
  returns whether it was poisoned. Simulation callbacks only.
- `worm:equip(weapon, { instant = false })` picks as the weapon panel does
  (shows the name, stands a ready worm down, puts the last weapon away). The
  default keeps WA's re-select behavior.
- `wa.cpu.level(team)` reads a computer team's frontend strength (1..5, nil for
  a player's team); `wa.cpu.hold(team, true | "skip" | false)` takes or returns
  its turn from WA's AI (simulation callbacks only); `wa.cpu.held(team)` reads
  whether it is held this turn. Every turn starts unheld.
- `worm.click` names the click for a computer team too, whenever its selected
  weapon needs the cursor, so a pack playing that turn can mark its target.
- `object:remove()` also frees a grave (as `grave:revive` does; DLLs up to
  1.0.0 return false for one), and `worm:warp` always takes a walking worm out
  of its walk (through WA's SetState into falling).
- `wa.scheme.<name>` reads a WSC setting of the match by its profile `[scheme]`
  name (`turn_time`, `gravity`, `rubberworm_gravity_type`, ...) with the value
  a profile writes; a setting left out reads as Intermediate's. It is frozen
  from install on, read-only and identical on every machine; reading an unknown
  or WormBench-forced setting errors. The editor's `wa.scheme settings` values
  list every readable name.
- `object.normal_gravity` on mines, crates, oil drums, missiles, arrows and
  graves reads and writes whether WA's normal gravity pulls that object (`true`)
  or the scheme's RubberWorm gravity does (`false` while
  `wa.scheme.rubberworm_gravity_type` is not `"unmodified"`); nil on other
  objects. Writes require simulation callbacks; `true` stays until the object
  is gone, `false` gives it back to the scheme.
- `body.mask` on `wa.actors.spawn` accepts `only_worms = true` beside `worms`
  (optionally with `rope`): the outline stays out of the land grid and only
  worms collide with it, a worm's own shots included. It is refused with
  `weapons` or `actors`; `wa.world.trace` and `wa.land.column` don't meet it,
  and `worm:fits` does.
- `wa.fire.spawn` takes `decay_mode = "at_turn_start" | "instant"` (default
  `"at_turn_start"`); `wa.fire.repel` moves only instant flames.
- `drown = true` frees an actor with a brain too, after its frame call at the
  water (`ev.in_water`, `a:in_water()`); 1.0 drowned only brainless actors and
  still does when playing back a 1.0 recording.
- `wa.fog.set`/`wa.fog.get`/`wa.fog.defaults` accept `hide_enemy_pan` (default
  false): every positional sound plays from the middle during a turn of a side
  the viewer doesn't own (between turns, the side that played last), keeping
  its volume.
- `worm_sprites_toggle` takes optional `off_key = "minus_key"`: `+` turns the
  toggle on and `-` turns it off, instead of `+` flipping it; `worm_sprites = {}`
  lets a weapon share the toggle with no sheets of its own.
- `copy_from` copies a stock weapon at its default Power: a higher profile
  Power or Upgraded switch changes the stock weapon, not the mod weapon copied
  from it. A round's Lua and its state end with the round; only stockpiled
  ammo, `carry` weapons past 70 and the profile outlive a round, and a new game
  starts clean.
- A Lua callback that loops forever is stopped at 50,000,000 loop steps and
  calls (the mod files' top level and `install` together at match start,
  500,000,000), raising an error at its file and line and logging once a match;
  a `pcall` around the loop does not keep it going.
- Map kind fields accept `length` (whole pixels from the object along its
  `angle`, with `step`, `min` and `max`) and preview layers accept `repeat`
  (draws the frame once per step along a length field), used by map objects
  such as ladders.
- `a.holds_turn` (read anywhere, written from simulation callbacks) and
  `holds_turn = true` in `wa.actors.spawn`: WA waits for the actor as it waits
  for a moving mine, showing no damage and starting no next turn until the
  actor is gone or lets go. An actor that never lets go stops the match;
  older DLLs ignore the spawn field.
- `wa.fire.spawn` takes optional `camera = false | 0..13`, as `object.camera`.
  An `"instant"` fire asks for the camera at priority 6 every frame it burns and
  an `"at_turn_start"` one never asks; `false` keeps it from moving the camera
  and a priority asks at that one. Display only; spread flames don't inherit it.
- An actor's `on.hit` handler runs inside `a:hit` and `a:explode` and may write
  the actor's fields there (post-1.0; 1.0.0 replays keep refusing). The same
  writable-field change covers worms and world objects reached by an `on.hit`
  callback.
- Drawing and the simulation refuse each other's calls: `wa.draw.random` is
  an error outside `wa.on.draw` and `wa.on.hud`; `wa.on.*` registration,
  `wa.weapons.retarget` and inventory writes (including `wa.inventory.create`)
  are errors inside them, though they still work while a pack loads. Reading
  `wa.keys` or the pointer while drawing sees the current value for display
  only and takes no input sample for the simulation.
- `tostring`, `print` and `string.format`'s `%s` show an object's type without
  its address; `%p` in `string.format` is an error.
- `strike.munition` chooses the strike's body: `"mines"` (0) uses `mine.*` and
  `"missiles"` (2) uses `missile.*`/`clusters.*`, shifted for the strike; `1`
  is the cut Worm Strike and ignores the body. Fields for a munition a strike
  doesn't drop are ignored with one log warning per weapon, not refused (1.0.0
  replays still write them as 1.0 did). The editor's record fields mark each
  strike body field with its `munition`.
- `missile.collision_shape` (and an armageddon meteor's) must be 1..41, and
  `clusters.bit.sprite_count` at least 1 when bursting into clusters, in named
  fields, `raw`, `.wep` files and `wa.weapons.launch`; a `.wep` may leave 0 in
  a body it never uses. A `raw` write is checked for its offset, fire type,
  collision shape and cluster sprite count; other wrong values can crash.

## Added by the post-1.0 `next-waters` DLLs

These are on the engine's `next-waters` branch after 1.0.0, on top of the
`next-dll` surface above. They are additive, and older DLLs do not have them:
test for them before calling.

- `wa.draw.fx{ ... }` applies a scoped GPU post-process inside a world-space
  quad, inside `wa.on.draw` only. It takes `points` or `x`/`y`/`width`/`height`
  (with optional `angle`), one of `kind`/`mode` (`"override"`, `"tint"`,
  `"invert"`, `"grayscale"`, `"pixelate"`, `"glitch"`), an optional `mask`
  sprite (`frame`, `uv`), and a `strength`, `color`, `size`, `bands`, `shift`,
  `chroma`, `seed`, `depth` and `affects` selection. `affects` is a string, a
  list or a boolean map naming `background`/`bg`, `terrain`/`land`,
  `objects`/`worms`, `actors`/`actor`, `water` or `all` (background + terrain
  + objects + water; actors is separate), and defaults from `depth`.
  Presentation only, with no spatial warp.
- `a.tint` on `LuaActor` is the whole-actor tint, in `worm.tint`'s form:
  `0xRRGGBB` or a table `{ color, blend = "multiply" | "smooth_add", light,
  glow, glow_color }`, or `nil`; drawing only, writable in any callback.
  `a:tint(...)` as a method is still gone; use `a:gfx{ tint = ... }`.
- `object.tint` works on oil drums, mines, arrows, missiles and crates in the
  same form as `worm.tint`; it is `nil` on other kinds, and setting it on
  another kind errors. `object.visible` now also works on crates.
- Draw `visibility` accepts a worm, actor or world object (not only a worm):
  `wa.draw.quad`, `wa.draw.brush` (`box`/`boxes`/`quads`), `wa.draw.ribbon`,
  `wa.draw.trail` and `wa.actors.spawn`.
- `wa.draw.quad` and `wa.draw.brush` take `tint = true`: it inherits the
  visibility entity's full tint (colour, blend, light and glow), defaulting to
  `glow`; both `glow` and `tint` require a visibility entity. `glow` now draws
  the visibility entity's glow. `brush:keep` refuses a brush with `glow` or
  `tint` (no visibility entity to follow).
- `wa.fire.extinguish{ x, y, radius }` or `wa.fire.extinguish(fn)` puts out
  live WA flames (instant and melting, Petrol Bomb included) and returns how
  many were extinguished. The circle form takes `radius` > 0 and <= 8192 px;
  the predicate form receives each flame's `(x, y)` in px and extinguishes on
  any result other than `false` or `nil`. Simulation callbacks only.
- `wa.world.raise_water(px, { holds_turn = false })` permanently raises the sea
  by whole pixels (`0..4096`) and returns the pixels actually raised (fewer
  near the top of the map). Flooded rows are washed out of land, indestructible
  land included, as in Sudden Death; worms, objects, fog and drawing follow at
  once. With the default `holds_turn = true` the next turn waits until 12
  frames after the last rise. Simulation callbacks only.
- `wa.world.water_theme()` returns the live water colours read from the loaded
  `Water.dir` as `{ wave_top, wave_mid, wave_bot, body, deep, fill, source }`,
  or `nil` while unavailable. Colours are `0xRRGGBB`; `body` and `deep` are
  always present, `wave_*` and `fill` are optional, and `source` is `"both"`,
  `"sprite"` or `"fill"`. Inside `wa.on.draw` or `wa.on.hud` only; refused in
  simulation (it is read from local assets and peers may differ).
- `wa.on.explosion(fn)` runs in the simulation before WA applies an explosion
  from its weapons, mines, drums, `a:explode` or `wa.world.explode`:
  `ev = { x, y, damage, push_pct, team }`. Handlers share the event in
  registration order and may write `ev.damage` and `ev.push_pct` (0..10000,
  fractions floored; invalid writes are logged and ignored); `ev.damage = 0`
  cancels. Blasts from `wa.world.blast`, Fire Punch and other hits do not
  arrive, and an explosion made by a handler is not heard again.
- `wa.on.land_change(fn)` runs in the simulation after WA's land writers
  finish (craters, girders, drills, blowtorches, `wa.land.stamp`) and after
  each sea rise (`wa.world.raise_water`, Sudden Death), flushed at
  `MSG_FRAME_FINISH` just before `wa.on.frame`. `ev = { x0, y0, x1, y1, kind,
  x, y, radius }` uses integer world pixels (`x1`/`y1` exclusive), `kind` is
  `"crater"`, `"mask"` or `"water"`, and `radius` is 0 except for craters.

## Generated contract in 1.0

The editor and both Rust checkers pin these values. The counts also include the
verbs and handle classes added by the post-1.0 `next-dll` and `next-waters`
builds (the map namespace, missile contacts, kept draws, the HUD band,
KeySync's `wa.keys`, scoped draw fx, fire extinction, sea raising and water
theme, and the explosion and land-change events), so they can be higher than
the 1.0 release's own tables:

| Name | Count |
|---|---:|
| `WA_FUNCTIONS` | 162 |
| `HANDLE_CLASSES` | 17 |
| `RECEIVERS` | 17 |
| `LOOP_ELEMENT` | 8 |
| `KNOWN_GLOBALS` | 38 |
| `WORM_STATES` (debug labels) | 32 |
| `READABLE_WORM_STATES` | 31 |
| `SETTABLE_WORM_STATES` | 5 |
| `SPEC_KEYS` | 66 |
| `PROJECTILE_KEYS` | 8 |
| `RECORD_FIELDS` | 260 |

Regenerate and verify from the editor repo:

```sh
npx tsx scripts/genEngineData.ts
npx tsx scripts/genEngineData.ts --check
npx tsx scripts/genRecordFields.ts
npx tsx scripts/genRecordFields.ts --check
npx tsc --noEmit
npx vitest run
```

## Compatibility notes

- Bundled `examples/` were re-imported from the 1.0 mods tree (`35122c6`: PX
  0.20.86, Core Utilities 0.21.0, Keeper Bee 1.2.1) and now check clean at API
  5. `npm run gen:corpus` rebuilds the embedded corpus from `examples/`.
- A `wbcheck.exe` built before 1.0 does not know the 1.0 surface. Use it for
  syntax, path and lockstep checks, not as proof that a 1.0 verb is valid.
- The editor's generated data and both Rust checker trees must stay identical;
  run the generators and `cmp` after touching the definitions.
