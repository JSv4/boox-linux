# Runs boox theme on/off with a throwaway home and settings store.
import json, os, subprocess, sys, tempfile, shutil
boox, eink = map(os.path.abspath, sys.argv[1:3])
if 'EINK_T' not in os.environ:
    h = tempfile.mkdtemp(dir=os.path.dirname(os.path.abspath(__file__))); os.mkdir(h+'/run', 0o700)
    env = {k: v for k, v in os.environ.items() if not k.startswith('XDG_') and k not in ('DBUS_SESSION_BUS_ADDRESS','WAYLAND_DISPLAY','DISPLAY')}
    r = subprocess.run(['dbus-run-session','--',sys.executable,'-B',__file__,boox,eink], env={**env,'HOME':h,'XDG_RUNTIME_DIR':h+'/run','XDG_CURRENT_DESKTOP':'ubuntu:GNOME','EINK_T':'1'}); shutil.rmtree(h, ignore_errors=True); sys.exit(r.returncode)
H = os.environ['HOME']; sh = lambda *a: subprocess.run(a, capture_output=True, text=True); g = lambda *a: sh('gsettings', *a).stdout.strip()
dump = lambda: sh('dconf','dump','/').stdout
def ok(name, c, extra=''):
    print('ok  ' if c else 'FAIL', name, '' if c else extra); globals().__setitem__('bad', globals().get('bad',0)+(not c))
shutil.copytree(eink, H+'/boox-eink'); I='org.gnome.desktop.interface'; P='org.gnome.Ptyxis.Profile:/org/gnome/Ptyxis/Profiles/abc/'
for a in ((I,'accent-color','orange'),(I,'enable-animations','false'),('org.gnome.desktop.background','picture-options','zoom'),('org.gnome.Ptyxis','default-profile-uuid','abc'),(P,'palette','campbell'),('org.gnome.shell','enabled-extensions',"['other@x']")): sh('gsettings','set',*a)
os.makedirs(H+'/.config/gtk-4.0'); open(H+'/.config/gtk-4.0/gtk.css','w').write('/* mine */'); css4=H+'/.config/gtk-4.0/gtk.css'; css3=H+'/.config/gtk-3.0/gtk.css'
before = dump(); r = sh(boox,'theme','on'); ok('on works', r.returncode==0, r.stderr); ok('asks for log out when shell does not know it', 'Log out' in r.stdout, r.stdout)
ok('css installed', 'boox-eink' in open(css4).read() and os.path.exists(css3)); ok('old css kept', open(css4+'.before-boox').read()=='/* mine */')
ok('settings changed', g('get',I,'accent-color')=="'blue'" and g('get',P,'palette')=="'boox-eink'" and g('get','org.gnome.desktop.background','picture-uri')==f"'file://{H}/boox-eink/wallpapers/spiral.png'" and os.path.exists(H+'/boox-eink/wallpapers/spiral.png'))
ok('other extension kept', g('get','org.gnome.shell','enabled-extensions')=="['other@x', 'eink@boox.local']", g('get','org.gnome.shell','enabled-extensions'))
st=H+'/.config/boox-theme.json'; d=json.load(open(st)); d={k:({**v,'new':"'none'"} if k.endswith('|picture-options') else v) for k,v in d.items() if 'picture-uri' not in k}; json.dump(d,open(st,'w')); sh('gsettings','reset','org.gnome.desktop.background','picture-uri'); sh('gsettings','reset','org.gnome.desktop.background','picture-uri-dark')  # as left by the version without a wallpaper
sh(boox,'theme','on'); ok('second on keeps your css backup', open(css4+'.before-boox').read()=='/* mine */')
r = sh(boox,'theme','off'); ok('off works', r.returncode==0, r.stderr); after = dump(); ok('every setting back exactly', before==after, f'\n{before}\n---\n{after}'); ok('css back', open(css4).read()=='/* mine */' and not os.path.exists(css3) and not os.path.exists(css4+'.before-boox'))
r = sh(boox,'theme','off'); ok('off twice is refused politely', r.returncode!=0 and 'already off' in r.stderr)
sh(boox,'theme','on'); sh('gsettings','set',I,'font-name','Sans 14'); open(css3,'w').write('/* edited by me */'); sh(boox,'theme','off'); ok('a setting you changed meanwhile stays', g('get',I,'font-name')=="'Sans 14'"); ok('a file you replaced stays', open(css3).read()=='/* edited by me */')
r = sh(boox,'theme'); ok('usage shown', 'Usage: boox theme on|off' in r.stderr); sys.exit(bool(globals().get('bad')))
