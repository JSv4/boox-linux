# E-ink theme for Ubuntu

Desktop: `boox theme on` and `boox theme off`. Reopen apps after switching.

## Wallpapers (the `wallpapers` folder)

Three fractals in pure black and white, drawn at the BOOX's exact size (3200x1800) so no dots are needed:
`spiral` (Mandelbrot set, used by the theme), `dragon` and `shells` (Julia sets).
To switch, right-click one in Files and choose **Set as Background**.

## Browser add-on (the `browser` folder)

It cleans up pages only when the window is on the BOOX. Click its toolbar button to choose, per site:
**Clean up effects**, **Black on white**, or **Leave alone**.

Run `boox browser on`. It opens the add-on in Firefox, where you click **Add**, then asks for your password to add it to Chrome.
Restart Chrome to see it there. `boox browser off` takes it out of Chrome; in Firefox, remove it from the Add-ons page.

`eink-cleanup.xpi` is the copy signed by Mozilla (unlisted). If the add-on's code changes, the new version has to be
uploaded at addons.mozilla.org/developers again, with a higher version number, before Firefox accepts it.
