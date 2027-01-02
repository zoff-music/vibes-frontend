# @vibes/tailwind

Shared Tailwind configuration for every Vibes frontend app.

Tailwind CSS 4 supports JavaScript compatibility configs when they are loaded
explicitly with `@config`. Apps import the compiled entry stylesheets from this
package so configs, themes, base styles, utilities, and variants have one source
of truth.

- `config.js` contains the shared Platform and Admin theme.
- `cast.config.js` contains the receiver-specific theme in the same package.
- `vibes-plugin.mjs` contains the shared custom utilities.
- `styles.css` provides base, navigation and settings styles. Platform, Remote,
  Desktop and Admin use `@vibes/ui/web/styles.css` to combine them with web
  fonts and the shared DOM component sources.
- The Embed document uses `base.css` and `@vibes/ui/web/embed.css` to scan only
  the controls it renders. Keep web fonts and full-site sources out of Embed.
- Cast includes the shared theme and `@vibes/ui/shared/fonts.css`. Cast scans
  its controls through `@vibes/ui/web/receiver.css`. Tizen only needs
  `@vibes/ui/web/provider.css`. Mobile and Android TV use
  `@vibes/ui/native/sources.css` with NativeWind.
