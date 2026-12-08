"""Build everything: compile rt.c, ray trace every model into sprite sheets, write out/.

    py build.py

Outputs (all generated, never edit by hand):
  out/units/<unit>_t<team>.png        32 directions, one row (static pose for now)
  out/buildings/<bld>_t<team>.png     one direction (column 0)
  out/props/crystal<n>.png            resource clusters, one direction
  out/sprites.json                    per sheet: frame size, anchor, rows, file
  out/atlas<n>.png                    every sheet packed (atlas.py)
  out/index.html                      the game: game/index.html + game/*.js + atlas + data, one file
"""
import base64, hashlib, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from models import units, buildings  # noqa: E402
from models.common import frame_for, PPM  # noqa: E402
import atlas  # noqa: E402

OUT = HERE / "out"
RT = OUT / ("rt.exe" if os.name == "nt" else "rt")
NDIR = 32
TEAMS = 2
CRYSTAL_VARIANTS = 3
WRECK_VARIANTS = 3
# No -march=native or -ffast-math: they make pixels depend on the CPU.
CFLAGS = ["-O2", "-Wall", "-Wextra"]

# Direction convention shared by renderer and game: column d shows the model facing
# d * 11.25 degrees counter-clockwise from screen-right on the ground plane (8 = away from camera).

# Game JS, concatenated in this order (later files use earlier ones through the FC namespace).
GAME_JS = ["util.js", "grid.js", "path.js", "sim.js", "powers.js", "fog.js", "ai.js", "render.js", "ui.js", "main.js"]


def compile_rt():
    OUT.mkdir(exist_ok=True)
    r = subprocess.run(["gcc", *CFLAGS, str(HERE / "rt.c"), "-o", str(RT), "-lm"], capture_output=True, text=True)
    if r.returncode or r.stderr.strip():
        print(r.stderr, file=sys.stderr)
    if r.returncode:
        sys.exit("rt.c failed to compile")


def render(path, models, rows, ndir):
    """Render models (one per row, sharing one frame size) to path. Safe to run in parallel."""
    fr = [frame_for(m) for m in models]
    ax, ay = max(f[2] for f in fr), max(f[3] for f in fr)
    w, h = 2 * ax, ay + max(f[1] - f[3] for f in fr)
    path.parent.mkdir(parents=True, exist_ok=True)
    scene, raw = path.with_suffix(".txt"), path.with_suffix(".rgba")
    scene.write_text(f"{len(models)}\n" + "\n".join(m.text() for m in models), encoding="utf-8")
    subprocess.run([str(RT), str(scene), str(raw), *map(str, (w, h, ax, ay, PPM, ndir))], check=True,
                   stderr=subprocess.DEVNULL)
    img = Image.frombytes("RGBA", (w * ndir, h * len(models)), raw.read_bytes())
    img.save(path, optimize=True)
    raw.unlink(); scene.unlink()
    return {"file": path.relative_to(OUT).as_posix(), "w": w, "h": h, "ax": ax, "ay": ay, "ndir": ndir, "rows": rows}


def jobs():
    j = {}
    for name, fn in units.UNITS.items():
        for t in range(TEAMS):
            j[f"{name}_t{t}"] = (OUT / "units" / f"{name}_t{t}.png", [fn(t)], ["idle"], NDIR)
    for name, (fn, most) in units.SQUADS.items():  # squads: one row per members left, largest first
        for t in range(TEAMS):
            sizes = list(range(most, 0, -1))
            j[f"{name}_t{t}"] = (OUT / "units" / f"{name}_t{t}.png", [fn(t, n) for n in sizes], [str(n) for n in sizes], NDIR)
    for name, fn in buildings.BUILDINGS.items():
        for t in range(TEAMS):
            j[f"{name}_t{t}"] = (OUT / "buildings" / f"{name}_t{t}.png", [fn(t)], ["idle"], 1)
    for n in range(CRYSTAL_VARIANTS):
        j[f"crystal{n}"] = (OUT / "props" / f"crystal{n}.png", [buildings.crystal(n)], ["idle"], 1)
    for n in range(WRECK_VARIANTS):
        j[f"wreck{n}"] = (OUT / "props" / f"wreck{n}.png", [buildings.wreck(n)], ["idle"], 1)
    return j


def load(name):
    return json.loads((HERE / "data" / name).read_text(encoding="utf-8"))


def build_game(results):
    sheets = {k: (Image.open(OUT / v["file"]), v) for k, v in results.items()}
    pages, index = atlas.pack(sheets)
    srcs = []
    for i, img in enumerate(pages):
        img.save(OUT / f"atlas{i}.png", optimize=True)
        srcs.append("data:image/png;base64," + base64.b64encode((OUT / f"atlas{i}.png").read_bytes()).decode())
    data = {"ppm": PPM, "elevationDeg": 35, "ndir": NDIR, "atlas": {"pages": srcs, "sheets": index},
            "units": load("units.json"), "buildings": load("buildings.json"), "tuning": load("tuning.json"),
            "map": load("maps/skirmish.json"), "ai": load("ai.json"), "factions": load("factions.json"), "powers": load("powers.json"), "crystalVariants": CRYSTAL_VARIANTS,
            "wreckVariants": WRECK_VARIANTS}
    js = "\n".join((HERE / "game" / f).read_text(encoding="utf-8") for f in GAME_JS)
    data["build"] = hashlib.sha1((js + json.dumps({k: v for k, v in data.items() if k != "atlas"}, sort_keys=True))
                                 .encode("utf-8")).hexdigest()[:10]
    html = (HERE / "game" / "index.html").read_text(encoding="utf-8")
    html = html.replace("/*GAME_DATA*/null", json.dumps(data, separators=(",", ":")))
    html = html.replace("/*GAME_JS*/", js)
    (OUT / "index.html").write_text(html, encoding="utf-8")
    return {"pages": len(pages), "atlas_kb": round(sum((OUT / f"atlas{i}.png").stat().st_size for i in range(len(pages))) / 1024),
            "decoded_mb": round(sum(p.width * p.height * 4 for p in pages) / 1024 / 1024, 1)}


def main():
    compile_rt()
    with ThreadPoolExecutor(max_workers=os.cpu_count() or 4) as pool:
        futures = {k: pool.submit(render, *args) for k, args in jobs().items()}
        results = {k: f.result() for k, f in futures.items()}
    (OUT / "sprites.json").write_text(json.dumps({"ppm": PPM, "elevation_deg": 35, "dir0": "screen-right, counter-clockwise",
                                                  "sheets": results}, indent=1), encoding="utf-8")
    for k, v in sorted(results.items()):
        print(f"{k}: {v['w']}x{v['h']} x {v['ndir']} dirs")
    if (HERE / "game" / "index.html").exists():
        print("game:", json.dumps(build_game(results)))


if __name__ == "__main__":
    main()
