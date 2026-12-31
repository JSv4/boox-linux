import json, os, sys, tempfile
from importlib.machinery import SourceFileLoader
b = SourceFileLoader("boox", sys.argv[1]).load_module()
b.time.sleep = lambda s: None; b.SAVED = tempfile.mkdtemp() + "/x/boox.json"; b.LAST = tempfile.mkdtemp() + "/last"
sent = []; real = os.write; b.os.write = lambda fd, d: sent.append(d) if fd == -9 else real(fd, d)
def run(keys):
    sent.clear(); it = iter(keys); b.tune(-9, lambda: next(it)); return [tuple(d[1:4]) for d in sent]
out = run("nn+]xk"); got = b.load_saved()
assert got == dict(draw=2, speed=5, contrast=8, dither=2, white=30), got
assert out[-2:] == [(17, 225, 0), (1, 0, 0)], out[-2:]
run("p" + "-" * 20 + "[" * 20 + "k"); got = b.load_saved()
assert got == dict(draw=1, speed=5, contrast=0, dither=3, white=0), got
run("=" * 20 + "]" * 20 + "k"); got = b.load_saved(); assert got["contrast"] == 15 and got["white"] == 127
os.remove(b.SAVED); out = run("nq"); assert not os.path.exists(b.SAVED) and (2, 2, 0) in out[-6:]
assert all(len(d) == 65 and d[1] in b.ALLOWED for d in sent)
os.makedirs(os.path.dirname(b.SAVED), exist_ok=True); open(b.SAVED, "w").write('{"draw": 9}')
try: b.load_saved(); raise AssertionError("bad file accepted")
except SystemExit as e: assert "damaged" in str(e)
print("tuning tests pass")
