# The browser's units, one example each

Programs for `wasm64-none-js`, one folder for each `System.Web` unit it shows. They run in a browser
(Chrome or Edge 137, Firefox 153, or later); each has its keys and how it works at the head of its source.

| Folder | What it is |
| --- | --- |
| `Audio\beat_box` | A drum machine and a synthesizer, every sound made as it plays. |
| `Canvas\night_garden` | A garden at night: click, and a plant grows there. |
| `SVG\clockwork` | A clock whose wheels turn each other, downloaded as a `.svg`. |
| `Speech\story_time` | A story read aloud, each word lit as it is said; or one of your own. |
| `WebGL\lighthouse` | An island in three dimensions, another one each time, through a day and a night. |
| `WebGPU\two_galaxies` | Two galaxies of 120000 stars meet, moved and drawn by the graphics card. |

## See one

```text
adam build res\examples\web\WebGL\lighthouse -r
```

builds it and opens it in a window. With `-opt fast` the folder it writes, `output\bin\wasm64-none-js\release_fast\<name>`
in the example's own, is ready for any web host.
