"""Run every test: tests/test_*.py with this Python, tests/*.test.js with node.

Usage: py tests/run_all.py    Exit code 0 only if every test file passes.
"""
import shutil, subprocess, sys, time
from pathlib import Path

TESTS = Path(__file__).parent
ROOT = TESTS.parent


def main():
    runs = [[sys.executable, str(p)] for p in sorted(TESTS.glob("test_*.py"))]
    js = sorted(TESTS.glob("*.test.js"))
    node = shutil.which("node")
    if js and not node:
        print("FAIL  node not found, cannot run: " + ", ".join(p.name for p in js))
        return 1
    runs += [[node, str(p)] for p in js]

    failed = []
    for cmd in runs:
        name = Path(cmd[1]).name
        t = time.perf_counter()
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        status = "PASS" if r.returncode == 0 else "FAIL"
        print(f"{status}  {name} ({time.perf_counter() - t:.1f}s)")
        if r.returncode:
            failed.append(name)
            print("      " + (r.stdout + r.stderr).strip().replace("\n", "\n      "))
    print(f"\n{len(runs) - len(failed)}/{len(runs)} test files passed")
    return 1 if failed or not runs else 0


if __name__ == "__main__":
    sys.exit(main())
