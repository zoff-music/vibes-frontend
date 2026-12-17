"""Prepare a standalone project for Raycast's folder-based Import Extension command."""

import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile


def package(archive: Path, output: Path, version: str) -> None:
    with ZipFile(archive) as bundle, ZipFile(output, "w", compression=ZIP_DEFLATED) as project:
        manifest = json.loads(bundle.read("package.json"))
        if manifest["version"] != version:
            raise ValueError("Raycast and Desktop versions must match")
        # The CLI has already inlined the workspace packages. Reuse its exact
        # code and keep only the dependencies needed by Raycast's local build.
        manifest["dependencies"] = {
            name: manifest["dependencies"][name] for name in ("@raycast/api", "react")
        }
        manifest["scripts"] = {"dev": "ray develop", "build": "ray build"}
        project.writestr("Zoff/package.json", json.dumps(manifest, indent=2))
        icon = "assets/" + manifest["icon"]
        project.writestr("Zoff/" + icon, bundle.read(icon))
        for command in manifest["commands"]:
            entry = command["name"] + ".js"
            project.writestr("Zoff/src/" + entry, bundle.read(entry))
        project.writestr("Zoff/tsconfig.json", json.dumps({
            "compilerOptions": {"allowJs": True, "skipLibCheck": True, "noEmit": True,
                                "module": "commonjs", "target": "ES2022"},
            "include": ["src"],
        }, indent=2))


if __name__ == "__main__":
    package(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
