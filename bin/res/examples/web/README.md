# The browser's units, one example each

Programs for `wasm64-none-js`, one folder for each `System.Web` unit it shows. They run in a browser
(Chrome or Edge 137, Firefox 153, or later); each has its keys and how it works at the head of its source.

| Folder | What it is |
| --- | --- |
| `AI\shape_reader` | A small neural network learns before your eyes, then reads the shape you draw. |
| `Audio\beat_box` | A drum machine and a synthesizer, every sound made as it plays. |
| `Canvas\night_garden` | A garden at night: click, and a plant grows there. |
| `Codecs\film_press` | A film drawn, pressed small by a real video codec, and played back. |
| `Credentials\passkey_door` | A door that opens to a passkey: a finger, a face, or a spare key. |
| `Crypto\locked_letter` | A letter locked by a password and sent as a link; no server sees it. |
| `CSS\neon_sign` | Your own words as a neon sign, with its flicker, its colours and its wall. |
| `Devices\light_piano` | A piano of light for a MIDI keyboard, the computer's keys or the mouse. |
| `DOM\task_board` | A board of cards to drag, with undo and the keyboard, kept for the next visit. |
| `Extensions\tea_timer` | A tea timer that is a page, and an extension in the browser's toolbar. |
| `Fetch\quake_globe` | A globe you turn, with the earthquakes of the last seven days on it. |
| `Input\kaleidoscope` | Paint with every finger, a pen or a gamepad, mirrored into a kaleidoscope. |
| `JS\object_atlas` | Walk through every object the browser has, and call what you find. |
| `Media\photo_booth` | A photo booth: four pictures, their effects, a strip and a short film. |
| `Payment\coffee_shop` | A coffee shop whose bill goes to the browser's own payment window. |
| `Performance\smooth_or_stuck` | The same heavy picture worked out at once and in slices, and what each does to the page. |
| `Reporting\gate_keeper` | A page with strict rules, and a book of everything they kept out. |
| `RTC\shared_board` | Two boards joined without a server between them: what one draws, the other shows. |
| `Sensors\marble_maze` | A marble in a maze: tilt the phone, or use the arrow keys. |
| `ServiceWorkers\morse_pocket` | A Morse key that keeps working when the network is gone. |
| `Socket\harbour_chat` | A chat in a harbour, over a small server of its own. |
| `Speech\story_time` | A story read aloud, each word lit as it is said; or one of your own. |
| `Storage\diary` | A diary with pictures and a search, kept in the browser's own database. |
| `SVG\clockwork` | A clock whose wheels turn each other, downloaded as a `.svg`. |
| `Video\moving_puzzle` | A sliding puzzle whose picture is a film, still playing in every tile. |
| `Wasm\formula_press` | Type a formula: the program writes a `.wasm` module for it and runs it. |
| `WebGL\lighthouse` | An island in three dimensions, another one each time, through a day and a night. |
| `WebGPU\two_galaxies` | Two galaxies of 120000 stars meet, moved and drawn by the graphics card. |
| `Window\focus_timer` | A focus timer that floats above the other windows and says when it is over. |
| `XR\room_of_stars` | A sky to stand in with a headset, or to look around in with the mouse: draw your own constellations. |

## See one

```text
adam build res\examples\web\WebGL\lighthouse -r
```

builds it and opens it in a window. With `-opt fast` the folder it writes, `output\bin\wasm64-none-js\release_fast\<name>`
in the example's own, is ready for any web host.
