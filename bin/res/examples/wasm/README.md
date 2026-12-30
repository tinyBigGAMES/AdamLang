# Adam in the browser

Programs and dlls built for `wasm64-none-js`: they run in a browser (Chrome or Edge 137, Firefox 153, or later).

| Folder | What it is |
| --- | --- |
| `slingshot` | A whole game: drawing, light, sound and music made by the program, one button on the keyboard, the mouse, a finger or a gamepad, the best score kept for the next visit. |
| `pixel_studio` | A page as the interface: a sprite maker of buttons, fields and sliders, all of it handled in Adam; it opens a picture, gives a .png and keeps the drawing. |
| `zip_viewer` | C libraries in your browser: a zip opened and shown in a page, unpacked by zlib, its JSON and XML read by yyjson and libxml2 right out of the zip, all of it called from Adam as on a desktop. |
| `solar_system` | A DLL for your browser: one dll written in Adam (`orbits`), loaded at run time by an Adam program with a normal main loop (`sky`), by a plain web page (`web\page.html`) and by Node (`web\node_orbits.mjs`). |

## See it

```text
adam build res\examples\wasm\slingshot -r
adam build res\examples\wasm\pixel_studio -r
adam build res\examples\wasm\zip_viewer -r
```

each build the program and open it in a window. With `-opt fast` the folder they write,
`output\bin\wasm64-none-js\release_fast\<name>` in the example's own, is ready for any web host.

```text
adam build res\examples\wasm\solar_system\sky -r
```

builds the dll, then the program, and opens it in a window. Esc stops it.

For the web page, build the dll by itself and serve the folder `solar_system` with any web server:

```text
adam build res\examples\wasm\solar_system\orbits -t wasm64-none-js
cd res\examples\wasm\solar_system
python -m http.server 8080 --bind 127.0.0.1 --protocol HTTP/1.1
```

then open `http://127.0.0.1:8080/web/page.html`. A page opened by a double click stays empty: a browser loads
no module from disk.
