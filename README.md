# boox-linux

Control a BOOX Mira e-ink monitor from Linux without the Mira app, and make the desktop and websites look good on it.

![Ubuntu with the e-ink theme and fractal wallpaper](docs/desktop.png)

- **`boox`**, a command that sets contrast, speed, dithering and the front light over USB.
- **An e-ink theme for Ubuntu**: solid lines instead of shadows, and no gradients, see-through layers or grays.
- **A browser add-on** that does the same to websites, but only while the window is on the e-ink screen.
- **Wallpapers**: fractals in pure black and white at 3200x1800, so the panel needs no dots to show them.

Made for and used with a **Mira Pro Color 25.3"** (USB ID `0416:5020`) on **Ubuntu 25.10 with GNOME 49**.
Other Mira models and other systems are untested. This is an unofficial project, not connected to BOOX or Onyx.

## Install

```bash
git clone https://github.com/JSv4/boox-linux.git
cd boox-linux
./install.sh
```

It copies `boox` to `~/.local/bin` and the theme to `~/boox-eink`, and asks for your password once for a udev rule
that lets your user reach the monitor. The monitor needs its USB data cable connected as well as video.

Ubuntu's desktop normally has everything it needs. If `boox pattern` complains, run
`sudo apt install python3-gi python3-cairo gir1.2-gtk-4.0`.

## The monitor

| Command | What it does |
| --- | --- |
| `boox pattern` | Full-screen color test chart with live tuning keys |
| `boox tune` | Flip through settings and keep the best one |
| `boox keep`, `boox mine` | Save the current settings, and go back to them |
| `boox gray`, `text`, `fast`, `video` | Presets, from cleanest to quickest |
| `boox refresh` | Flash the screen to clear ghosting |
| `boox status` | Show what the monitor is set to |

`boox help` lists the rest. The command only sends a short list of display settings. It refuses the ones for
panel voltage, factory reset and firmware.

## The desktop theme

```bash
boox theme on
boox theme off
```

`on` remembers your current settings and `off` puts them back. Reopen your apps after switching. The first time, log out
and back in once for the top bar and dock. GNOME can't theme a single screen, so other screens change too.

## The browser add-on

![A web page before and after](docs/web.png)

```bash
boox browser on
```

This opens the signed add-on in Firefox, where you click **Add**, and adds it to Chrome (asks for your password).
Its toolbar button sets each site to **Clean up effects**, **Black on white** or **Leave alone**.

It recognizes the e-ink screen by its 16:9 shape, so it also switches on for other 16:9 screens. If your e-ink screen has another
shape, tick **Also on my other screens** in the button's menu. The add-on collects nothing and sends nothing.

`eink-cleanup.xpi` (Firefox) and `eink-cleanup.crx` (Chrome) are signed builds of [`boox-eink/browser`](boox-eink/browser). If you
change the code, you need to sign your own under a new add-on ID.

## If the Mira AppImage crashes with a "SUID sandbox helper" error

Ubuntu's AppArmor blocks its sandbox. Put the AppImage at `/usr/bin/Mira-latest.AppImage`, then:

```bash
sudo install -m 644 system/mira-appimage /etc/apparmor.d/mira-appimage
sudo apparmor_parser -r /etc/apparmor.d/mira-appimage
```

## Working on it

`tests/run.sh` runs the tests in a throwaway home folder, without a monitor. `tools/wallpapers.py` redraws the wallpapers.

## Credits

The USB commands were worked out by studying how BOOX's own Mira app talks to the monitor. None of its code is included.
[clarkema/miractl](https://github.com/clarkema/miractl) and [elithper/miractl](https://github.com/elithper/miractl) are
other tools for Mira monitors.
