# Cloverbrook Farm — gameplay specification

**Version:** 0.1 · December 2026  
**Working title:** Cloverbrook Farm  
**Target:** Children approximately 8–12 years old; tablet-first browser game  
**Status:** Proposed gameplay design and initial balancing values for a playable prototype

## 1. Mission and experience

The player inherits a little countryside farm and develops it into a welcoming, self-sustaining farm, riding academy and farm shop. They care for animals, grow food, collect produce, make goods, welcome customers and use the proceeds to improve their property.

The game should be relaxing, warm and rewarding. It asks children to notice what their farm needs, plan a few steps ahead, and enjoy seeing their decisions change the world. It is not a demanding business simulator. Horses are an important part of the experience, but the farm also supports cows, chickens, crops and food production.

**Design pillars**

- The farm is the interface: tap the object or animal itself; no controllable avatar.
- Start small and grow visibly. Every new animal, facility or plot changes the map.
- Make production chains understandable at a glance: grow hay → feed cow → collect milk → make ice cream → sell to visitors.
- Activities are timed, with a visible progress indicator and a ready-to-collect bubble.
- Players can actively manage the farm during a session or leave it and return later.
- No real-time punishment, animal deaths, debt, game-over screens, advertisements, gambling, or paid acceleration.
- Original art, characters and layout in the broad tradition of cozy top-down farm games; not a recreation of another game.

## 2. Camera and interaction

A 2D rectangular tile map is viewed from a fixed elevated three-quarter top-down angle. Grass, paths and soil lie flat on a horizontal/vertical grid; buildings, trees and animals have visible sides and height. It is not a diamond isometric grid or a 3D game.

- Tap an animal, field, facility or bubble to inspect it or perform its primary action.
- Drag empty ground to pan. Pinch to zoom; mouse wheel and drag support desktop browsers.
- A selection panel (bottom sheet on a tablet) describes the object, status, inputs, output and available actions.
- The farm remains visible behind the panel. Closing a panel never cancels a running job.
- An unobtrusive top bar shows coins, hay/feed, and a storage shortcut. An activity list shows pending ready/attention items and jumps to the relevant object.
- Touch targets are large (at least roughly 44 CSS pixels) and forgiving. Icons are accompanied by short labels where the meaning is not obvious.
- Ready bubbles appear over the object; orange indicates an upcoming care need, green a collectable result, and neutral clock a running activity. Shape and text supplement color.
- The player can tap a ready bubble to collect directly. No collection animation should block the next action.

## 3. First session and progression

### 3.1 Starting farm

The initial map contains a farmhouse, a small chicken coop with two hens, one hay plot, one small pasture, a storage shed (represented initially by farmhouse storage), one hand pump/trough, and room to expand. The player receives 100 starting coins, 6 hay, 4 grain and 2 hay seed packs. No customer or production obligations are imposed until the relevant facility opens.

A short, skippable guided sequence introduces each action in context:

1. Collect an egg from the coop (one batch begins ready).
2. Feed the hens using grain.
3. Plant a hay crop; watch its short timer.
4. Harvest hay and sell eggs using the starter roadside order board (accessible at the farmhouse).
5. Spend earned coins to expand the farm.

The starter roadside board is an explicit selling mechanism so that players can earn coins before building a shop. A brief hint appears only when useful; dismissing it is safe.

### 3.2 Progression gates (initial proposal)

| Milestone | Illustrative requirement | Unlocks |
|---|---|---|
| First harvest | Harvest 1 hay plot and sell 1 egg batch | Cow barn, first cow, additional hay plots |
| Healthy herd | Collect 3 milk batches, care for animals 5 times | Horse stable, first horse, grazing/pasture upgrades |
| Riding school | Care for horse 3 times and complete 5 sales | Riding arena, customer lesson requests |
| Fresh dairy | Collect 8 milk total | Dairy workshop and cheese recipe |
| Sweet treats | Make 3 cheese batches | Strawberry plots, ice cream recipe and stand |
| Farm destination | Complete 5 riding lessons and 5 processed-product sales | Farm shop, new building capacity, larger map areas |

Milestones unlock the right to acquire facilities; they do not magically provide them. Each should display progress and exactly what becomes available. The order, prices and requirements are provisional and should be playtested. The game has no final victory condition. A farm that remains small is also a valid outcome.

### 3.3 Growth and placement

Proposed for the first implementation: predetermined empty building pads and field plots, visible on the map and unlockable with simple milestones and coins. The child chooses which eligible facility to purchase and which plot to cultivate. Free building placement, fence editing, moving structures and decoration can follow after the core play loop works. This is a deliberate simplification, not a firm long-term constraint.

## 4. Game loop

| Phase | Player action | System response |
|---|---|---|
| Observe | Scan status bubbles and inventory | Shows ready harvests, products, care needs and opportunities |
| Collect | Tap ready crops, animals or facilities | Adds outputs to storage and resets the collectable state |
| Care | Feed, water, groom and exercise as appropriate | Consumes supplies where relevant; improves condition |
| Start | Plant crops, queue a recipe or schedule a lesson | Reserves required inputs and starts an activity timer |
| Sell | Complete orders or serve customers | Exchanges inventory/lesson availability for coins |
| Grow | Acquire animals, plots and facilities, improve capacity | Opens more activities and visibly develops the farm |
| Return later | Close browser or switch apps | Saves the game and resolves completed timers when reopened |

A typical active session lasts around 5–15 minutes, with quick jobs completing while the player attends to other objects. Longer jobs remain in progress across sessions. The intent is meaningful actions, not continuous tapping for its own sake.

**Example:** The child collects milk, notices hay stocks are low, harvests and replants a field, feeds the cows, uses milk to start cheese, grooms a horse and schedules a lesson, then sells the finished cheese and saves up for an ice cream stand.

## 5. Animals

| Animal | Housing | Food | Produce/service | Care |
|---|---|---|---|---|
| Hen | Coop | Grain | Eggs; optionally 2 per batch for both hens | Feed, water |
| Cow | Cow barn/pasture | Hay | Milk | Feed, water, brush |
| Horse | Stable/pasture | Hay | Riding lessons, no food produce | Feed, water, groom, exercise, occasional hoof care |

Each animal has a persistent ID, name, species, housing, care state, and last/next relevant activity timestamps. Horses can be named and have coat variants. Optional cosmetic differences make animals recognizable without changing their economics.

### 5.1 Care rules

- Care state is presented as **Happy**, **Needs attention**, or **Resting**, with specific icons for food, water, grooming and hoof care.
- Feeding and watering are distinct actions. Feeding consumes the specified resource; watering is free at the trough. Each can be applied to one animal or to an entire housing group.
- Feeding starts or enables the next produce/care cycle. It cannot be repeated to create duplicate rewards.
- A full, watered animal can complete its current production task without further attention.
- If a care action is missed, new production pauses until the need is addressed. Animals never die, suffer visible distress, or lose permanent value.
- A horse must be fed, watered and not resting before a lesson may begin. Grooming and hoof care are required only when due; exercise is an optional timed care activity that also makes the horse temporarily unavailable. Initial tuning: grooming is due after two completed lessons, hoof care after five; an exercise session takes 30 seconds, and a farrier appointment takes 45 seconds. These are simplified game rules, not real-world horse-care guidance.
- Hoof care is an occasional simple service appointment: tap reminder, book the farrier, wait for a short timer, confirm completion. No medically detailed simulation. A veterinarian can be added later for routine wellness.
- Active play never forces a purchase of scarce supplies with real money.

### 5.2 Acquiring and rehoming animals

The player selects an animal from the animal catalogue, previews its purchase price, housing and daily-equivalent feed needs, and confirms. A purchase is blocked if there is no free housing slot or not enough coins. A gentle warning appears when reserves are below one feeding cycle; the player may purchase anyway if otherwise eligible.

The player may optionally rehome an animal to another farm, receiving a clearly displayed fixed amount, with explicit confirmation. An animal cannot be rehomed while it is engaged in a task. No animal auctions or random price fluctuations. This feature can follow the first core prototype.

## 6. Crops and supplies

A plot has the states Empty → Growing → Ready → Empty. Planting consumes a seed pack, does not occupy player attention for the entire timer, and starts growth. Crops never spoil while ready. Harvest collects a batch if storage permits.

| Crop | Input | Initial timer | Output | Used for |
|---|---|---:|---|---|
| Hay | 1 hay seed pack | 45 sec | 4 hay | Cow and horse feed; sale |
| Strawberries | 1 strawberry seed pack | 90 sec | 3 strawberries | Ice cream; sale |

Grain is purchased at the supply board for the first release; a grain plot can be added later. Seed packs and supplies are always available from a simple shop, without complex market changes. Buying 1 item or a small bundle should be possible. Only one crop can grow per plot at a time.

The proposed timers are short prototype values so children can understand and test the loop in a single sitting. They can be lengthened individually after user testing.

## 7. Production and facilities

| Facility | Activity | Inputs per job | Outputs | Initial timer |
|---|---|---|---|---:|
| Chicken coop | Lay eggs | 1 grain per hen + water | 1 egg per hen | 30 sec |
| Cow barn | Produce milk | 1 hay + water per cow | 2 milk per cow | 60 sec |
| Dairy | Make cheese | 2 milk | 1 cheese | 45 sec |
| Dairy | Make strawberry ice cream | 2 milk + 1 strawberry | 2 ice cream | 60 sec |
| Riding arena | Beginner lesson | 1 eligible horse, 1 customer | 12 coins | 60 sec |
| Ice cream stand | Serve visitor | 1 ice cream | 6 coins | Immediate |
| Farm shop | Fulfill order | Requested stored goods | Coins | Immediate |

The production facility has one job slot in the prototype. Initiating a recipe atomically removes input items from inventory and starts the job timer; completion makes a result available for collection. A finished batch remains there until collected, so it cannot overflow storage. The dairy does not start a second job until the first is collected (later upgrades can add slots).

Animal production is triggered by the care cycle (food and water applied for the current cycle). Food is charged once, not at both feeding and production. A ready egg or milk batch persists and can be collected once. Subsequent cycles require new feeding and watering. A horse feeding/watering cycle supports up to one lesson before the horse rests and requires fresh care for the next lesson; grooming/hoof care have independent due states.

## 8. Riding academy and customers

The academy is an accessible second income stream and meaningful use for horses.

- Customers are generated when a relevant facility has opened. They appear as small request cards or visitor bubbles with a clear need (a lesson, ice cream, or a shop order).
- The player opens a lesson request, sees available horses, selects an eligible horse, and taps Start lesson.
- The horse and arena are reserved for the lesson; conflicts are prevented. Progress is visible over the arena.
- When the lesson finishes, its reward becomes collectible and the horse starts a short rest (30 sec proposed) at the recorded lesson finish time. The horse cannot start another lesson until its reward is collected, rest has finished, and its new care requirements are met.
- A visitor request can wait indefinitely. Dismissing a request carries no penalty and frees its slot. Requests are limited to a manageable number (3 total to start). In the prototype, generate a replacement request after a slot frees if an eligible facility exists; avoid identical requests filling every slot.
- For the stand and farm shop, tap a visitor's request to fulfill it if the item is in storage. The button clearly shows a missing ingredient when unavailable.
- The starter roadside board offers standing fixed-price sales of essential raw products and remains available after the shop unlocks.
- Visitors never create a mandatory deadline. They may be rendered as animated sprites in a later iteration; functional request cards are enough for the first version.

## 9. Light economy

The economy enables choices but avoids bookkeeping. Coins are the only currency, always in whole numbers. No debt, maintenance bills, taxes, dynamic markets or real-money transactions. The inventory lists a small number of named goods with icon and quantity.

### 9.1 Starter price catalogue (balance proposals)

| Item | Buy | Roadside sell |
|---|---:|---:|
| Hay seed pack | 2 | — |
| Strawberry seed pack | 3 | — |
| Grain | 1 | — |
| Hay | 2 | 1 |
| Egg | — | 3 |
| Milk | — | 4 |
| Strawberry | — | 2 |
| Cheese | — | 10 |
| Ice cream | — | 6 |

| Expansion | Cost | Capacity/benefit |
|---|---:|---|
| Additional hay plot | 15 | +1 crop plot |
| Cow barn | 30 | 2 cow slots |
| Cow | 25 | Milk cycles |
| Horse stable | 45 | 2 horse slots |
| Horse | 45 | Riding lessons |
| Riding arena | 35 | 1 concurrent lesson |
| Dairy | 35 | 1 processing slot |
| Strawberry plot | 15 | 1 crop plot |
| Ice cream stand | 25 | Visitors buy ice cream |
| Farm shop | 45 | Customer order cards |
| Additional hen | 10 | Egg production (within coop capacity of 4) |
| Storage upgrade | 20 | +20 total units |

A stand or shop may later offer modest bonuses for special orders, but no bonus is needed for the initial loop. The player should see the cost and benefit before committing to a purchase.

**Example balance check:** 1 hay seed costs 2 and produces 4 hay; a cow consumes 1 hay to produce 2 milk, worth 8 coins raw. A cheese batch uses 2 milk, worth 8 raw, and sells for 10; a strawberry ice cream batch uses those 2 milk plus 1 strawberry, worth 10 raw, and sells for 12. This rewards processing while keeping raw sales useful.

### 9.2 Preventing a deadlock

Storage begins at 40 units of produce and supplies combined; seeds count as inventory items. A full store prevents collection, never destroys outputs. The interface suggests selling an item to free space. Selling is always available at the roadside board.

If the player has insufficient coins and no viable inputs or saleable stock, a repeatable starter assistance action provides one essential seed pack or small feed ration appropriate to the blocker, only when needed. This is a free recovery mechanic, not a timed reward or daily login obligation. The player should never need to reset a beloved farm.

## 10. Unified activity lifecycle

All timers share a consistent presentation and semantics.

| State | Meaning | Primary available action |
|---|---|---|
| Idle / empty | Object ready for a new activity | Plant, feed, start recipe, accept lesson |
| Running | Job in progress | Inspect progress and finish time |
| Ready | Output completed, held at its source | Collect |
| Blocked | Missing resource, attention or space | Explain the specific need and offer remedy |
| Resting | Horse temporarily unavailable | Wait or choose another horse |

Each job has a stable ID, start time, finish time, relevant participants and input/output quantities. Progress is `clamp((now-start)/(finish-start), 0, 1)`. A job can be resolved even if the browser was closed at the scheduled finish time.

Starting, collecting and buying are discrete atomic commands. Repeated taps must not charge twice or duplicate outputs. Failed commands must leave farm state unchanged and show a helpful explanation.

## 11. Persistence and offline behavior

This is a browser game, designed to run comfortably on a tablet. The initial release is single-player, no account required, and stores a separate local save for each child/profile on the device.

Persist the full farm state and version after each successful action and on normal visibility changes. Required saved data includes coins, inventory, placement, animals, unlocked milestones, requests, active jobs, uncollected results, settings and player-selected names.

Use absolute timestamps for timers. On load/resume:

1. Load and validate the save, or offer a safe recovery if invalid.
2. Compare current time with the recorded finish timestamps.
3. Convert due jobs to Ready, release finished rest states, and update care reminders.
4. Display a gentle summary of available collections.

**Offline safety policy:** Only already-started jobs may finish while away; no additional cycles are started automatically, no extra feed is consumed, no product spoils, and customers do not expire. A long absence can surface at most the normal pending care reminders, not an accumulating backlog or punishment. This preserves meaningful active management without creating anxiety. If device time moves backward, clamp elapsed progress rather than undoing committed actions.

Initial browser implementation: IndexedDB or a versioned local storage abstraction; optional manual save export/import is strongly recommended. Progress lives on that browser/device unless export/import or future cloud sync is enabled. A reset requires explicit confirmation. No external tracking, chat, or public player profiles are needed.

## 12. Visual and audio direction

- Original, cozy, colorful illustrated art. Muted sage/grass green, honey-colored wood, warm clay roofs and soft cream UI surfaces.
- Ground uses a square map grid; buildings, trees and animals use layered sprites with vertical height, base-center anchors and y-based depth sorting. No character-navigation simulation is required.
- Small idle motions (tail flick, peck, leaf sway) are optional. The game must remain usable with static sprites.
- Clear, nonintrusive selection highlight and progress bars. Icons above objects use simple symbols plus accessible text.
- A pleasant harvest sound, soft animal sounds and optional ambient sound; volume and mute controls, including a silent default when browser sound is unavailable. No copyrighted commercial game audio.
- Responsive landscape tablet layout is primary; portrait and desktop are usable, with the same commands.

The supplied starter asset bundle contains original building, animal, crop, product and notification illustrations plus integration notes. The atlas art is for visual development and prototyping rather than a complete final animation set.

## 13. MVP scope and future expansion

### First playable release

- Farm map, pan/zoom, direct touch selection, simple staged unlocks/building pads.
- Chicken, cow, horse; animal care; egg and milk collection.
- Hay and strawberry growing; shop to buy grain and seeds.
- Roadside sales; minimal inventory and coins; supply recovery.
- Dairy processing for cheese and strawberry ice cream.
- Riding arena and lesson scheduling, rest state, customer requests.
- Ice cream stand and farm shop.
- Ready/care bubbles, progress indicators, clear feedback, save/load and profile separation.

### Later releases

- More animal species, coat color variants, horse training and competitions, breeding (if appropriate).
- Additional crops and recipes; bakery or jam workshop; new customer requests.
- Custom building and fence placement, cosmetic decorations and seasons.
- More animation, visitor sprites, ambience and sounds; optional farm naming and photo album.
- Optional synchronization between devices, without social pressure or monetization.

The systems must be data-driven: new animal types, buildings, input/output recipes, items, timed activities, prices and unlock conditions can be added independently to the catalogue rather than rewriting core logic. See the starter bundle's example data and asset manifest for initial identifiers.

## 14. Key acceptance scenarios

1. A child can plant hay, see progress, leave the game, reopen after the finish time, collect exactly four hay once and replant.
2. A hen that needs food cannot start the next egg cycle; after feeding and watering it produces exactly one egg per hen.
3. A cow produces milk from care; milk can be sold or processed to cheese/ice cream. Recipe inputs are reserved once and outputs collected once.
4. The child can buy the first horse when a stable slot exists, name it, care for it and schedule a lesson when the arena is free. The horse cannot be double-booked.
5. A lesson completes while away, rewards coins once when collected, and the horse rests before the next eligible lesson.
6. A full inventory blocks collection with a meaningful message; selling items makes room and preserves previously ready outputs.
7. A new expansion is visibly added to the farm and its actions become available only after the corresponding unlock and purchase.
8. Excess taps and reloads cannot cause duplicate collection, purchases, feed consumption or lesson revenue.
9. Closing the browser for a week causes no lost produce, death, missed-customer penalties, accumulating missed-care charges or new debt.
10. A blocked farm can recover without real money or wiping the save.
11. Each child can open their own saved profile without changing another child's farm.
12. On a tablet, every critical operation is usable without a keyboard or precision clicking; status is legible without depending on color alone.

## 15. Remaining design decisions

These are proposed assumptions for the prototype, to verify with the children and the parent before finalizing development:

- Working title and art palette are provisional.
- Predefined building pads are simpler than freely placing buildings; confirm desired level of decorating and creative control.
- Short demonstration timers, starting inventory, prices and milestones need playtesting.
- Local profiles are the first persistence target; a shared or cross-device farm is not yet specified.
- Offline production is intentionally bounded, rather than true unlimited idle farming.
- Static sprite artwork is a starter kit; exact final art scale, variants, movement frames and additional assets can evolve with the prototype.
