import sys
from importlib.machinery import SourceFileLoader
b = SourceFileLoader("boox", sys.argv[1]).load_module()
p = b.setting("speed", 7); assert len(p) == 65 and p[:3] == bytes([0, 4, 4])
assert b.setting("speed", 1)[2] == 10 and b.setting("white", 20)[1:4] == bytes([17, 235, 0])
assert b.setting("draw", b.GRAY)[1:3] == bytes([2, 2]) and b.packet(b.REFRESH)[1] == 1
for op in (8, 31, 33, 34):
    try: b.packet(op); raise SystemExit(f"op {op} was allowed!")
    except ValueError: pass
for pr in b.PRESETS.values(): [b.setting(k, v) for k, v in pr.items()]
print("encoding tests pass; voltage, reset and firmware commands are refused")
