"""Import a manually reviewed A-Z selection from the pinned CC0 RealSign archive."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile
from io import BytesIO
from PIL import Image

SHA = "008cae248e346b8c31fbbea057fcc3f69c6909d29a88e6bb1fb0369f528de2b5"
SOURCE = "RealSign62/RealSign-Indian-Sign-Language-Dataset"
LETTERS = set("ABCDEFGHIJKLMNOPQRSTUVWXYZ")

def import_bank(archive, selection, output):
    hasher = hashlib.sha256()
    with archive.open("rb") as stream:
        for chunk in iter(lambda: stream.read(65536), b""):
            hasher.update(chunk)
    digest = hasher.hexdigest()
    if digest != SHA:
        raise ValueError("Archive does not match the pinned SHA-256.")
    mapping = json.loads(selection.read_text())
    if not isinstance(mapping, dict) or set(mapping) != LETTERS or not all(isinstance(v, str) for v in mapping.values()) or len(set(mapping.values())) != 26:
        raise ValueError("Select exactly one distinct, human-reviewed file for each A-Z letter.")
    files = {}
    with ZipFile(archive) as zipped:
        for letter, entry in sorted(mapping.items()):
            try:
                info = zipped.getinfo(entry)
            except KeyError as error:
                raise ValueError("Selected entry was not found: " + entry) from error
            if not re.search(r"/(?:letters[^/]*|alphabet[^/]*)/", "/" + entry, re.I):
                raise ValueError("Selected image must be in the alphabet/letters directory: " + entry)
            if info.file_size > 1024 * 1024:
                raise ValueError("Selected file is too large: " + entry)
            raw = zipped.read(info)
            with Image.open(BytesIO(raw)) as image:
                extension = {"JPEG":"jpg", "PNG":"png", "WEBP":"webp"}.get(image.format)
                if not extension or max(image.size) > 4096 or min(image.size) < 64:
                    raise ValueError("Unsupported or incorrectly sized image: " + entry)
                image.verify()
            files[letter+"."+extension] = raw
    output.mkdir(parents=True, exist_ok=True)
    for name, raw in files.items():
        (output/name).write_bytes(raw)
    manifest = {"version":1, "source":SOURCE, "license":"CC0-1.0",
                "images":[{"letter":name[0], "path":"/isl-bank/"+name} for name in files]}
    (output/"manifest.json").write_text(json.dumps(manifest, indent=2)+"\n")
    print("Imported 26 reviewed photos; review the resulting quiz before committing.")
if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    p.add_argument("selection",type=Path)
    p.add_argument("--output",type=Path,default=Path("public/isl-bank"))
    args=p.parse_args()
    import_bank(args.archive,args.selection,args.output)
