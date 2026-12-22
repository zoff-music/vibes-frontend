# @vibes/tailwind

Shared Tailwind configuration for every Vibes frontend app.

Tailwind CSS 4 supports JavaScript compatibility configs when they are loaded
explicitly with `@config`. Apps import the compiled entry stylesheets from this
package so configs, themes, base styles, utilities, and variants have one source
of truth.

- `config.js` contains the shared Platform and Admin theme.
- `cast.config.js` contains the receiver-specific theme in the same package.
- `vibes-plugin.mjs` contains the shared custom utilities.
- `styles.css` includes web fonts, settings styles and shared controls for
  Platform, Remote and Admin.
- The Embed document imports `base.css` and scans only the controls it uses.
  Keep web fonts and full-site component sources out of this entrypoint.
- The receiver imports the shared theme and fonts from its Tailwind entrypoint.
  Its components use Tailwind utilities, including responsive variants; there is no separate component stylesheet.
