# GameOn

A family arcade. Tap a tile, play a game. It runs in the browser on a phone, a tablet or a laptop: nothing to install, no accounts, no ads.

## [Play at jwildfire.github.io/gameon](https://jwildfire.github.io/gameon/)

[![The GameOn arcade](share.png)](https://jwildfire.github.io/gameon/)

- An Xbox controller works on the front page: stick or d-pad to move, A to play, Y for weird mode. So do the arrow keys and Enter.
- The three hexes at the top are light, dark and weird. Weird comes from [weirdmode](https://jwildfire.github.io/weirdmode/).
- On a phone or tablet, use Add to Home Screen to keep the arcade handy.

## The games

Each game has its own repo and its own address.

| Game | What you do | Made by | Code |
|---|---|---|---|
| [Trampoline Battle](https://jwildfire.github.io/trampoline-battle/) | Drop fighters onto a trampoline and bounce the other team off. Cow drops and chicken attacks included. | Jeremy and the kids | [repo](https://github.com/jwildfire/trampoline-battle) |
| [Delve Squad](https://jwildfire.github.io/delve-squad/) | Torch-lit halls, glowing loot cards, and the Rat King waiting for your heroes. | Jeremy | [repo](https://github.com/jwildfire/delve-squad) |
| [Claw of Cool](https://jwildfire.github.io/claw-of-cool/) | Steer a hand-drawn claw machine and grab the coolest prizes for big points! | Jeremy | [repo](https://github.com/jwildfire/claw-of-cool) |
| [Fidget Factory](https://jwildfire.github.io/fidget-factory/) | Dream up wild fidget toys in a goofy toy workshop, then spin, pop, squish and click them! | Kiki | [repo](https://github.com/jwildfire/fidget-factory) |
| [Ant Farm Wars](https://jwildfire.github.io/ant-farm-wars/) | Grow your ant colony, choose its powers, and take on three rival farms. | Jeremy | [repo](https://github.com/jwildfire/ant-farm-wars) |
| [Devil's Burger Station](https://jwildfire.github.io/devils-burger-station/) | Cook burgers for grumpy cartoon devils, and never forget the hot sauce! | NotClay | [repo](https://github.com/jwildfire/devils-burger-station) |
| [Oops! We're Late!](https://jwildfire.github.io/oops-were-late/) | Sneak your kid into the story circle without the teacher or the other kids noticing! | NotClay | [repo](https://github.com/jwildfire/oops-were-late) |
| [Pet Wash Payback](https://jwildfire.github.io/pet-wash-payback/) | More silly animals, and now they all chase you with squirt guns, sprinklers and more! | Jeremy | [repo](https://github.com/jwildfire/pet-wash-payback) |
| [Pet Wash Payback: Kiki's version](https://jwildfire.github.io/pet-wash-payback/kiki/) | Meet Leo the Lion, then escape the soggy payback in a brand-new place! | Kiki | [repo](https://github.com/jwildfire/pet-wash-payback) |
| [Big Weird Dig](https://jwildfire.github.io/big-weird-dig/) | Drive a bulldozer underground and dig up the weirdest stuff ever buried. | Jeremy | [repo](https://github.com/jwildfire/big-weird-dig) |
| [Super Sauce Boy](https://jwildfire.github.io/super-sauce-boy/) | Leap, wall-jump and splat through spicy kitchen levels as a tiny drop of hot sauce. | NotClay | [repo](https://github.com/jwildfire/super-sauce-boy) |
| [Fancy Food Fight](https://jwildfire.github.io/fancy-food-fight/) | Splat the fanciest party in town with pies and spaghetti. Messiest wins! | Jeremy | [repo](https://github.com/jwildfire/fancy-food-fight) |
| [MazeAThon](https://jwildfire.github.io/mazeathon/) | A pocketful of shapes. Three curious mazes. Some very cute monsters. | Ryan and the kids | [repo](https://github.com/jwildfire/mazeathon) |
| [Princess Lady Drive](https://jwildfire.github.io/princess-lady-drive/) | Drive Queen Rosie around a town where everything is free. | Jeremy and the kids | [repo](https://github.com/jwildfire/princess-lady-drive) |
| [Stretcher Bearer](https://jwildfire.github.io/stretcher-bearer/) | Carry the wounded in from the trenches as a WWI medic, from 1914 to 1918. | Jeremy and the kids | [repo](https://github.com/jwildfire/stretcher-bearer) |
| [Angry Dudes](https://jwildfire.github.io/angry-dudes/) | Sling troops, fire cannons and call in air strikes across 37 real battles from history. | Jeremy and the kids | [repo](https://github.com/jwildfire/angry-dudes) |
| [Magic Friends, Up We Go!](https://jwildfire.github.io/magic-friends/) | A mermaid, a fairy and a unicorn climb 60 levels to bring back the sunrise. | Jeremy and the kids | [repo](https://github.com/jwildfire/magic-friends) |
| [Timed Out](https://jwildfire.github.io/timedout/) | Put real events from Wikipedia in order. Three wrong guesses and you're timed out. | Jeremy | [repo](https://github.com/jwildfire/timedout) |

## Add a game

1. Put the game at its own address, such as its own repo with GitHub Pages.
2. Add a cover to `covers/`: a jpg, 800x450. The big first tile uses 1170x780, and so does the eighth, which is big on wide screens. Show the game being played: one big moment, few words, no menu.
3. Add one entry to `games.json`: `slug`, `title`, `blurb`, `credit`, `color`, `cover`, `url`, `repo`. The first entry is the big tile. `"star": true` adds the "Our pick" badge.

To see it on your own computer, run `python3 -m http.server` in this folder and open the address it prints. A `games.local.json` beside `games.json`, in the same shape, adds games only your copy shows. It is never committed.

## Before 1.0

GameOn used to hold the games themselves, plus a pipeline that turned ideas into games. That version is release v0.7. Old links to games still work.

The title font is Lilita One, under the [SIL Open Font License](assets/fonts/OFL.txt).
