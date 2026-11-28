"""Convierte los modelos STEP de KiCad a GLB para la web.

Uso (requiere `pip install cascadio trimesh`):
    python tools/step_to_glb.py

Lee cada .step de "3d models/" y genera un .glb con el mismo nombre
(en minúsculas y sin espacios) en "3d models/web/". Conserva los colores
del STEP. Vuelve a ejecutarlo cada vez que cambies un .step.
"""
import re
import sys
from pathlib import Path

import cascadio
import trimesh

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "3d models"
DST = SRC / "web"

# Tolerancia de triangulación en mm: más alto = archivo más pequeño, curvas más facetadas.
TOL_LINEAR = 0.05
TOL_ANGULAR = 0.5


def web_name(path: Path) -> str:
    return re.sub(r"[^a-z0-9]+", "-", path.stem.lower()).strip("-") + ".glb"


def main() -> int:
    DST.mkdir(exist_ok=True)
    steps = sorted(SRC.glob("*.step")) + sorted(SRC.glob("*.stp"))
    if not steps:
        print(f"No hay archivos STEP en {SRC}")
        return 1
    for step in steps:
        out = DST / web_name(step)
        cascadio.step_to_glb(str(step), str(out), tol_linear=TOL_LINEAR, tol_angular=TOL_ANGULAR)
        scene = trimesh.load(out, force="scene")
        faces = sum(len(g.faces) for g in scene.geometry.values())
        print(f"{step.name} -> {out.relative_to(ROOT)}  "
              f"{out.stat().st_size / 1e6:.1f} MB, {len(scene.geometry)} mallas, {faces} triángulos")
    return 0


if __name__ == "__main__":
    sys.exit(main())
