# boox browser on/off, with stand-ins for sudo, Firefox and Chrome and a throwaway home and system folder.
import json, os, re, shutil, stat, subprocess, sys, tempfile, time

boox, eink = map(os.path.abspath, sys.argv[1:3])
home = tempfile.mkdtemp()
entry = f"{home}/system/clean-up.json"
bad = 0


def ok(name, passed, detail=""):
    global bad
    bad += not passed
    print("ok  " if passed else "FAIL", name, "" if passed else detail)


def script(path, text):
    with open(path, "w") as f:
        f.write(text)
    os.chmod(path, 0o755)


def run(*args):
    env = {**os.environ, "HOME": home, "PATH": f"{home}/bin:{os.environ['PATH']}"}
    return subprocess.run([f"{home}/boox", *args], env=env, capture_output=True, text=True)


# A copy of boox that uses the throwaway folder instead of Chrome's real one.
source, count = re.subn(r'^CHROME_FILE = .*$', f'CHROME_FILE = "{entry}"', open(boox).read(), flags=re.M)
assert count == 1
os.makedirs(f"{home}/bin")
os.makedirs(f"{home}/.config")
shutil.copytree(eink, f"{home}/boox-eink")
script(f"{home}/boox", source)
script(f"{home}/bin/sudo", f'#!/bin/sh\necho "$@" >> {home}/log\n[ -e {home}/deny ] && exit 1\nexec "$@"\n')
script(f"{home}/bin/firefox", f'#!/bin/sh\necho "$@" >> {home}/firefox-log\n')
script(f"{home}/bin/google-chrome", "#!/bin/sh\n")

r = run("browser", "off")
ok("off when not installed is calm", r.returncode == 0 and "isn't in Chrome" in r.stdout, r.stdout + r.stderr)
r = run("browser", "on")
time.sleep(0.5)
version = json.load(open(f"{eink}/browser/manifest.json"))["version"]
wanted = {"external_crx": f"{home}/boox-eink/eink-cleanup.crx", "external_version": version}
ok("on writes the Chrome entry", r.returncode == 0 and json.load(open(entry)) == wanted, r.stderr)
ok("entry readable by Chrome", stat.S_IMODE(os.stat(entry).st_mode) == 0o644)
ok("no temporary file left", os.listdir(f"{home}/.config") == [])
opened = open(f"{home}/firefox-log").read().split()
ok("Firefox gets the signed file", opened == [f"{home}/boox-eink/eink-cleanup.xpi"] and "click Add" in r.stdout, opened)
profile = f"{home}/snap/firefox/common/.mozilla/firefox/x.default/extensions"
os.makedirs(profile)
open(f"{profile}/eink-cleanup@boox.local.xpi", "w").close()
r = run("browser", "on")
time.sleep(0.5)
ok("not opened again once installed", "already has" in r.stdout and len(open(f"{home}/firefox-log").readlines()) == 1)
open(f"{home}/deny", "w").close()
r = run("browser", "off")
ok("wrong password changes nothing", r.returncode != 0 and "Nothing changed" in r.stderr and os.path.exists(entry))
os.remove(f"{home}/deny")
r = run("browser", "off")
ok("off removes the entry", r.returncode == 0 and not os.path.exists(entry), r.stderr)
ok("usage shown", "Usage: boox browser on|off" in run("browser").stderr)
log = open(f"{home}/log").read().splitlines()
ok("only the one system file is touched", all(line.endswith(entry) for line in log), log)
shutil.rmtree(home)
sys.exit(bool(bad))
