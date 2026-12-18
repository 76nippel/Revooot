"""Vercel build step for the backend: bundle the built frontend into backend/static.

Then the app also loads when "/" reaches this service (e.g. Root Directory set to backend/).
Non-fatal: in services mode the frontend service serves "/" anyway.
"""
import shutil
import subprocess
from pathlib import Path

here = Path(__file__).resolve().parent
front = here.parent / "frontend"
try:
    subprocess.run("npm ci && npm run build", shell=True, cwd=front, check=True)
    shutil.rmtree(here / "static", ignore_errors=True)
    shutil.copytree(front / "dist", here / "static")
    print("frontend bundled into backend/static")
except Exception as e:  # keep the API deployable even without Node
    print(f"WARNING: frontend not bundled ({e})")
