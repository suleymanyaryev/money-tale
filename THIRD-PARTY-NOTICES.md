# Third-party notices

Money Tale ships code and a font from other people. Most of it is under permissive licenses (MIT, ISC, BSD, Apache-2.0). These two have other terms:

| What | Used for | License |
| --- | --- | --- |
| [libheif-js](https://github.com/catdad-experiments/libheif-js), a build of [libheif](https://github.com/strukturag/libheif) | Reading HEIC photos of receipts | [LGPL-3.0](https://www.gnu.org/licenses/lgpl-3.0.html) |
| [Onest](https://github.com/fontsource/font-files/tree/main/fonts/variable/onest), from `@fontsource-variable/onest` | The app's typeface | [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/) |

libheif-js is used unchanged, as the npm package. To use another version of it, change it in `package.json` and build the app again.

For the full list with each license:

```sh
pnpm licenses list --prod                            # the web app
cargo tree --manifest-path src-tauri/Cargo.toml -f '{p} {l}'   # the desktop app's core
```
