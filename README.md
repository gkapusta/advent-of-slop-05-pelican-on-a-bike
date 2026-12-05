# Ride the Pelican Benchmark

Day 5 of [Advent of AI Slop](https://advent-of-slop.quesma.com): "Pelican on a bike".

Live: https://gkapusta.github.io/advent-of-slop-05-pelican-on-a-bike/

![The pelican has just been redrawn by pelican-mini: the wheels are round now](public/preview.png)

Language models get asked to draw a pelican riding a bicycle. Here you ride the drawing. It starts as the output
of `pelican-nano-0.1b`: an oval, a head that is not attached, two eyes on one side, square wheels. You ride it
through Warszawa, from Plac Zamkowy to the Palace of Culture.

Herring is training data. Collect enough and a better model redraws the pelican, and every redraw changes how it
rides. Hit something and it regresses by one version. The reindeer on a unicycle is racing you to the Palace.

| Model                    | What changes                                        |
| ------------------------ | --------------------------------------------------- |
| `pelican-nano-0.1b`      | Square wheels. It rattles.                          |
| `pelican-mini`           | Round wheels. The legs do not reach the pedals.     |
| `pelican-base`           | A chain, so it is faster. Vans appear on the lane.  |
| `pelican-large`          | A pouch that scoops herring nearby. Trams appear.   |
| `pelican-xl`             | Wings: hold to glide, tap in the air to flap.       |
| `pelican-ultra-thinking` | Time slows before every obstacle while it thinks.   |

Controls: Space, the up arrow or a tap to jump. Vans and trams can be landed on and ridden across.

On the way: the bike lane is red, it is dark before four, there is a Żabka every few hundred
metres (the game counts them), tram 17 has broken down, the roadworks last until 2031, the palm at Rondo de
Gaulle'a has a hat on, and Babcia holds out a kanapka worth five herring.

## Sources

No external data, pictures, sounds or fonts. Everything is drawn in code on a canvas, and the sounds are
synthesised in the browser.

The idea is a take on the [pelican riding a bicycle](https://github.com/simonw/pelican-bicycle) test for language
models by Simon Willison.

## How it was made

- Model: Claude Fable 5.2.
- Agent: Claude Code.
- Tokens used: not recorded.

The task of the day gave the pelican, the bike and the city, and I added the reindeer on a unicycle. The concept,
the drawings and the code were written by the agent in one session, and tested by it in headless Chrome with a
bot that plays the whole route.

## Development

Vite and TypeScript, no runtime dependencies.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

For testing: `?bot` plays by itself, `?level=3` starts with a later model (0 to 5), `?at=14000` starts further
along the route (0 to 28500).

The models and their speeds are at the top of `src/main.ts`, the two riders are in `src/riders.ts`, the city is in
`src/city.ts`. Every push to `main` publishes the page on GitHub Pages. Details for agents: [AGENTS.md](AGENTS.md).
