# Overwound

A multiplayer parkour race for wind-up toys, in the browser. Everyone who is in the game runs
the same course through a clockwork workshop, over gears, pistons, music boxes and model
railways, and the first to ring the bell takes the round. There are 100,000 courses in
twenty-four rooms. There are no accounts and nothing to install, and it plays on phones and
laptops.

**Play:** https://cashel.dev/overwound/

<img src="docs/racing.webp" alt="Racing through twelve of the rooms" width="100%" />

## How it plays

- Pick a toy, a paint and a name, press **Play**, and you are in the round that is running.
  Nobody waits for a lobby: a round is run by whoever is there.
- **A round ends when somebody rings the bell** at the end of the course, or when the clock runs
  out, which is after 70 to 130 seconds depending on the course. Then the first three get up on
  the blocks, and a card shows where everybody came: the time of those who finished, and how far
  round the others were. The next course starts eleven seconds later.
- While you race, the ruler along the top shows how far along everyone is, and the list beside
  it who is ahead.
- **Jump, then jump again in the air** for a somersault, and **dive** for the last bit of
  distance. On the ground a dive is a slide, which goes under bars. Jumping off a wall kicks you
  away from it, and landing on a wire grinds down it.
- **What a thing does can be seen from how it looks.** What you can stand on has a light edge,
  what hits you is striped red and white, drums bounce, and arrows push the way they point.
- **The machines keep time.** Everything in a room moves on the beat of that room's music, so a
  piston can be learned by ear.
- **A gold key** winds you too tight: for three seconds you are *Overwound*, and a third faster.
- Fall off and you are put back at the last landing you reached. Its lamps turn green when it
  counts.
- Toys pass through one another, so a crowd on a plank costs nobody the race.

| | Keyboard | Touch | Game pad |
|---|---|---|---|
| Run | WASD or arrow keys | Drag the left half of the screen | Left stick |
| Jump, and again in the air | Space | Jump | A |
| Dive, or slide | E or Shift | Dive | X or B |
| Look round | Drag with the mouse | Drag the right half | Right stick |
| Squeak at somebody | Q | The ! button | Y |

The view turns with the course by itself, so holding "forward" always leads to the next jump.

![Eight wind-up toys leaping from drum to drum in the Nursery](docs/play.jpg)

![The blocks, and the card with everyone's place](docs/podium.jpg)

### Toys

Pip the mouse, Bolt the tin robot, Major the nutcracker, Odette the ballerina, Clang the cymbal
monkey, Jack the jack-in-the-box, Puddle the duck, Hopscotch the frog, Rexley the dinosaur and
Dizzy the spinning top. They are all equally fast, and no two move alike: each has its own way of
standing about, running, jumping, turning over, diving, sliding, climbing, falling, winning and
being flattened by a press.

![All ten toys, standing, running, turning over and diving](docs/toys.jpg)

![The start page](docs/start.jpg)

### Courses

A course is ten or so set pieces out of sixty-three (turning gears, a water wheel, dominoes that
lay themselves down, a clock face with sweeping hands, level crossings with something coming, a
pinball table, a helter-skelter, a cannon), strung along one of twelve shapes, in one of
twenty-four rooms:

![The twenty-four rooms](docs/rooms.jpg)

From the top left: the Workbench, the Music Box, the Clock Tower, the Nursery, the Snow Globe and
the Carousel; the Tin Moon, the Paint Shop, the Foundry, the Bathtub, the Model Railway and the
Toy Theatre; the Sweet Shop, the Arcade, the Breakfast Table, the Goldfish Bowl, the Sewing Box
and the Games Cupboard; the Ghost Train, the Pop-Up Book, the Greenhouse, the Sandpit, the
Kaleidoscope and the Ship in a Bottle.

Each has its own scenery, light, band and tempo, and dresses the course in its own way: the same
step is a book on the Workbench, a slice of cake in the Sweet Shop and a tombstone on the Ghost
Train. Each can also be found in four different moods, so the Breakfast Table may be laid for the
morning or raided at midnight by the light of the fridge. Every course has a name and a tune
worked out from its number.

![One spot in each of four rooms, in all four of its moods](docs/looks.jpg)

A room of players works its way through the list and remembers how far it has got, and never goes
back to a place it was in during the last eleven rounds. It would take over five weeks of racing
without a break before a course came round again.

**Every course can be finished.** A robot has run each of the 100,000 from start to bell with the
game's own physics, and the few it could not finish are left out of the list. Its times also set
the clock.

### Rooms

**Play** goes to the public room. It holds sixteen, and when it is full a second one opens.
**Private room** makes one with a link of its own, and **Invite** copies the link of the room you
are in: anyone who opens it joins you.

When there are fewer than three people in a room, one or two robots, Marvin and Trillian, make up
the numbers. They race properly but are too polite to get far ahead: they wait on a landing for
whoever is behind, and on the last one until you have gone by. They leave as people arrive: with
three in the room there are none.

## How it is built

```
index.html          the page: the start screen, and the words on screen
style.css           all styling

src/
  game.js           the client: the start page, the rounds and the loop that draws them
  world.js          puts a course on the screen
  controls.js       keys, thumbs and game pads
  eye.js            the camera
  hud.js            the clock, the ruler and the lists
  net.js            the line to the room server, and the clock everyone shares
  racer.js          somebody in the race: you, run here, and the others, as the server tells it
  sound.js          the bands, and every other sound

  rules/            the same code in the browser, on the server and in the tools
    shared.js       rules and names
    physics.js      how a toy moves
    course.js       builds a course from its number
    pilot.js        drives the robots
    maps.js         the courses a robot has finished, and how long it took

  toys/
    toys.js         the ten toys, and how each one moves
    shop.js         the start page's toy shelf, and the winners' blocks
    booth.js        the little portraits

  pieces/           what the course is made of
    pieces.js       the machinery
    contraptions.js the later machinery
    costumes.js     what the common platforms turn into in each room
    crates.js       the square ones
    discs.js        the round ones

  rooms/            what stands around it
    rooms.js        the twenty-four rooms: their paints and lights
    moods.js        the other three ways each can look
    furniture.js    the big things standing about in the first twelve
    annexe.js       and in the other twelve
    skies.js        the skies, the floors and the seas

  render/           how it is all drawn
    stage.js        lights and air
    paint.js        the one material everything is made of
    mold.js         the modelling kit
    lens.js         shade, blur, bloom and the colours of film
    fx.js           puffs, sparks, confetti

server/
  worker.js         the room server (Cloudflare Worker + Durable Object)
  wrangler.toml     its configuration

tools/
  verify.js         sends a robot over every course and writes maps.js
  check.js          looks for faults a finished run does not show
  crowd.js          players to test with
  run.js            one robot, one course
```

### Client

The client is plain HTML, CSS and JavaScript modules with no build step.
[three.js](https://threejs.org) r188 is loaded from jsDelivr at a pinned version through an
import map. There are no image, model or audio files: everything is made in the browser when it is
needed. It needs WebGL 2, which every current browser has. It has been run in Chrome, in Firefox
and in WebKit, the engine of Safari and of every browser on an iPhone.

- **A course is only a number.** `course.js` turns it into the same course for everybody, so
  nothing about a course is ever sent, and the server only says which number is next.
- **Every machine is a function of time.** Where a gear is depends on the shared clock and on
  nothing else, so all players see it in the same place without a word about it from the server.
- **You run your own toy**, sixty steps a second, so that it answers at once. The others are drawn
  about a seventh of a second behind, but on machines that are where they are now: somebody riding
  a gear stays on it.
- **Toys move by functions, not recordings.** Every movement follows the speed, the lean and the
  landing the toy is in the middle of. A toy is one mesh on a handful of joints.
- **One material for everything.** Each corner of a mesh says what it is made of (turned wood,
  brushed brass, printed tin, felt, paper) and the shader draws it. What never moves is cast into
  one mesh for each stretch of the course, and what does move goes into a single batch.
- **A lens, not a filter.** Things look toy-sized because the picture is taken the way a
  photograph of something small is: a background that melts into discs of light, soft shade in the
  corners, bloom round the bulbs and the colours of film.
- **Sound** is made with the Web Audio API as it is needed. The band plays to the same clock as
  the machines, and at the same measured loudness in every room.
- **Frame rate.** The game watches its own frame rate and draws fewer pixels when it cannot keep
  up. The next course is built a little at a time while the last one is still being cheered.
- **Loading.** [index.html](index.html) lists the modules, so that they are all fetched at once,
  and asks for them by the time of the last push, so that a browser which kept the old ones does
  not go on using them. A new module goes on that list.

### Server

Each room is one [Durable Object](https://developers.cloudflare.com/durable-objects/) on
Cloudflare Workers, in the same way as [Starfall](https://github.com/CashelF/starfall) and
[Emberleaf](https://github.com/CashelF/emberleaf). It keeps the clock, deals the courses, passes
everyone's position to everyone else, runs the robots with the same physics as the browsers, and
says who won. It ticks ten times a second.

Players talk to the room over a WebSocket, in JSON:

| Direction | Message | Meaning |
|---|---|---|
| client → server | `hi {v, name, toy, paint}` | join, with the version of the rules this page has |
| | `[tick, x, y, z, yaw, vx, vy, vz, state, solid, landing, events]` | where I am, twelve times a second |
| | `e` | I am squeaking |
| | `ping {c}` | clock sync |
| server → client | `welcome {...}` | your id, everyone in the room, and the round that is running |
| | `round {map, startsAt, limit}` | the next course, and when it starts |
| | `["s", [id, ..., far], ...]` | everyone who has moved, and how far round they are |
| | `over {why, table, next, endsAt}` | the round is over: by the bell or the clock, everyone's place, and the course after it |
| | `join {p}`, `leave {id}` | someone arrived or left |
| | `e {id}`, `pong {c, now}` | someone squeaked; clock sync |

Guards against misuse: connections are only accepted from the game's own site, each socket may
send 40 messages a second of at most 300 characters, names are reduced to 14 letters, digits and
a few punctuation marks, and a player who has not moved for 100 seconds is let go. The server
does not believe anyone who moves faster than anything in the workshop can, and landings only
count one after another and from close by, so the bell cannot be rung from the starting line. It
stores one number for each room, the course it is up to; everything else exists only in memory
while someone is in it.

## Running it yourself

You need Node.js for the server and any static file server for the client.

```bash
# the room server, on port 8791
cd server
npx wrangler dev --port 8791

# the client, in another terminal, from the repository root
python3 -m http.server 8010
```

Open http://localhost:8010. On any host other than the published site, the client looks for the
room server on port 8791 of whichever machine served the page.

To play from a phone on the same network, serve both on an address the phone can reach, and tell
the local server to accept any origin:

```bash
npx wrangler dev --port 8791 --ip 0.0.0.0 --var DEV_ANY_ORIGIN:1
python3 -m http.server 8010 --bind 0.0.0.0
```

`DEV_ANY_ORIGIN` only exists in that local command; the deployed server never sets it.

### Changing the courses

After any change to `physics.js`, `course.js` or `pilot.js` in [src/rules](src/rules), send the
robots round again:

```bash
node tools/check.js 2000       # faults in the layouts, and what careless players run into
node tools/verify.js 100000    # writes maps.js; about two minutes on 64 cores
node tools/crowd.js 5          # five test players in the public room of a local server
```

Then raise `VERSION` in [shared.js](src/rules/shared.js), so that a page from before the change is
told to reload instead of racing on a different course, and publish the page and the server
together.

The code is laid out with `npx dprint fmt`, which reads [dprint.json](dprint.json).

### How this copy is published

- **The page** is this repository's root, served as it is by GitHub Pages from the `main` branch
  at https://cashel.dev/overwound/. There is no build step, and `.nojekyll` tells Pages not to run
  one. A push to `main` is a release, and is out about a minute later.
- **The room server** is the Worker `overwound`, deployed from `server/` with
  `npx wrangler deploy`. It only needs deploying again when [server/worker.js](server/worker.js)
  or something in [src/rules](src/rules) changes. A deploy ends the round in every open room;
  players are reconnected to a fresh one.
- The card for the game on https://cashel.dev lives in that site's own repository.

### Hosting your own copy

1. In `server/`, run `npx wrangler deploy`. It prints the Worker's address.
2. In [net.js](src/net.js), point `SERVER` at that address and change the hostname test above it to
   your site.
3. In [server/worker.js](server/worker.js), change `ORIGIN` to your site, then deploy again.
4. Put the files in the repository root on any static host.

### What the free plan allows

At the time of writing, Cloudflare's free plan allows 100,000 Durable Object requests a day, with
20 WebSocket messages counted as one request, and 13,000 GB-seconds of running time. A racing
player sends about twelve messages a second, so that is roughly 45 hours of racing a day added up
across all players, or about 28 hours of rooms being open. The allowance is for the whole
Cloudflare account, so it is shared with anything else the account runs. When it runs out the game
cannot be joined until it resets at midnight UTC; nothing is charged.

## Credits

Made by [Cashel Fitzgerald](https://cashel.dev). Rendering by
[three.js](https://threejs.org); type is Caprasimo and Jost.
