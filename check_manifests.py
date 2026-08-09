#!/usr/bin/env python3
"""
Voya Indis Co. — check_manifests.py
Verifies (and optionally regenerates) images/{folder}/manifest.json files
used by voya-catalog.js for fast gallery auto-discovery.

USAGE
  Dry run (default — reports only, writes nothing):
      python check_manifests.py

  Apply (writes/updates manifest.json for any folder found stale/missing,
  backing up any existing manifest.json to manifest.json.bak first):
      python check_manifests.py --apply

WHAT IT CHECKS
  For each known product folder + the "our-story" folder, it:
    1. Lists the actual numbered image files on disk that match the
       naming convention voya-catalog.js expects:
         product folders : {basename}-{n}.webp   e.g. cobblestones-3.webp
         our-story        : image{n}.webp         e.g. image7.webp
       (excludes *-main.webp — those are hero/category-card images,
       never part of the auto-discovered gallery)
    2. Reads manifest.json (if present) and compares its "images" list
       against what's actually on disk.
    3. Reports:
         - MISSING MANIFEST   → folder has images but no manifest.json at all
                                 (voya-catalog.js silently falls back to slow
                                 sequential probing for this folder)
         - STALE MANIFEST     → manifest.json exists but doesn't match disk
                                 (files added/removed since it was generated)
         - EMPTY FOLDER       → folder doesn't exist or has zero matching images
         - OK                 → manifest matches disk exactly

  Numbering gaps (e.g. cobblestones-1, cobblestones-3, missing -2) are also
  flagged since voya-catalog.js's own sequential-probe fallback would stop
  at the first gap — a manifest masks that failure mode, so worth knowing.

IDEMPOTENT: safe to re-run. --apply only touches manifest.json files that
are actually missing or out of sync; folders already OK are left alone.
"""

import argparse
import json
import os
import re
import sys
import shutil

# Must mirror voya-catalog.js PRODUCT_FOLDERS + STORY config exactly.
PRODUCT_FOLDERS = [
    {"key": "cobblestones", "folder": "cobblestones", "basename": "cobblestones", "sep": "-"},
    {"key": "pavingslabs",  "folder": "pavingslabs",  "basename": "pavingslabs",  "sep": "-"},
    {"key": "kerbstones",   "folder": "kerbstones",   "basename": "kerbstones",   "sep": "-"},
    {"key": "palisades",    "folder": "palisades",    "basename": "palisades",    "sep": "-"},
    {"key": "graniteslabs", "folder": "graniteslabs", "basename": "graniteslabs", "sep": "-"},
]
STORY = {"key": "ourstory", "folder": "our-story", "basename": "image", "sep": ""}

ALL_FOLDERS = PRODUCT_FOLDERS + [STORY]

IMAGES_ROOT = "images"


def natural_num(filename, basename, sep):
    """Extract the numeric suffix N from '{basename}{sep}{N}.webp'. Returns
    None if the filename doesn't match the expected pattern."""
    prefix = re.escape(basename + sep)
    m = re.match(r'^' + prefix + r'(\d+)\.webp$', filename, re.IGNORECASE)
    if not m:
        return None
    return int(m.group(1))


def scan_folder(cfg):
    folder = cfg["folder"]
    basename = cfg["basename"]
    sep = cfg["sep"]
    path = os.path.join(IMAGES_ROOT, folder)

    result = {
        "key": cfg["key"], "folder": folder, "path": path,
        "exists": os.path.isdir(path),
        "on_disk": [],       # sorted list of (num, filename)
        "manifest_path": os.path.join(path, "manifest.json"),
        "manifest_exists": False,
        "manifest_images": None,
        "gaps": [],
        "excluded_main": [],
    }

    if not result["exists"]:
        return result

    try:
        entries = os.listdir(path)
    except OSError as e:
        result["error"] = str(e)
        return result

    numbered = []
    for fname in entries:
        if not fname.lower().endswith(".webp"):
            continue
        if "-main." in fname.lower() or fname.lower().startswith("main."):
            result["excluded_main"].append(fname)
            continue
        n = natural_num(fname, basename, sep)
        if n is not None:
            numbered.append((n, fname))

    numbered.sort(key=lambda t: t[0])
    result["on_disk"] = numbered

    if numbered:
        nums = [n for n, _ in numbered]
        expected = set(range(1, max(nums) + 1))
        missing = sorted(expected - set(nums))
        result["gaps"] = missing

    manifest_path = result["manifest_path"]
    if os.path.isfile(manifest_path):
        result["manifest_exists"] = True
        try:
            with open(manifest_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            result["manifest_images"] = data.get("images", [])
        except (json.JSONDecodeError, OSError) as e:
            result["manifest_error"] = str(e)

    return result


def diff_status(result):
    """Return one of: 'empty', 'missing', 'stale', 'ok', 'error'."""
    if result.get("error"):
        return "error"
    if not result["exists"] or not result["on_disk"]:
        return "empty"
    if not result["manifest_exists"]:
        return "missing"
    if result.get("manifest_error"):
        return "stale"  # unreadable manifest counts as needing regeneration
    disk_names = [fname for _, fname in result["on_disk"]]
    manifest_names = result["manifest_images"] or []
    if disk_names != manifest_names:
        return "stale"
    return "ok"


def print_report(results):
    print("=" * 72)
    print("VOYA MANIFEST CHECK")
    print("=" * 72)
    needs_apply = False   # missing/stale manifest — fixable by --apply
    has_warning = False   # e.g. numbering gaps — NOT fixable by --apply
    for r in results:
        status = diff_status(r)
        label = {
            "ok": "OK",
            "missing": "MISSING MANIFEST",
            "stale": "STALE MANIFEST",
            "empty": "EMPTY / NO FOLDER",
            "error": "ERROR",
        }[status]
        print(f"\n[{r['key']}]  images/{r['folder']}/  -> {label}")

        if status == "error":
            print(f"    error reading folder: {r.get('error')}")
            has_warning = True
            continue
        if status == "empty":
            if not r["exists"]:
                print(f"    folder does not exist at {r['path']}")
            else:
                print("    folder exists but has zero matching numbered images")
            continue

        print(f"    {len(r['on_disk'])} numbered image(s) on disk"
              + (f", manifest lists {len(r['manifest_images'])}" if r["manifest_images"] is not None else ""))

        if r["gaps"]:
            print(f"    WARNING: numbering gap(s) at: {', '.join(str(g) for g in r['gaps'])}"
                  f" (sequential-probe fallback would stop early here — rename files to close"
                  f" the gap; --apply cannot fix this since it doesn't move/rename files)")
            has_warning = True

        if status in ("missing", "stale"):
            needs_apply = True
            if status == "stale":
                disk_set = set(fname for _, fname in r["on_disk"])
                man_set = set(r["manifest_images"] or [])
                only_disk = sorted(disk_set - man_set)
                only_manifest = sorted(man_set - disk_set)
                if only_disk:
                    print(f"    on disk but NOT in manifest: {', '.join(only_disk)}")
                if only_manifest:
                    print(f"    in manifest but MISSING on disk: {', '.join(only_manifest)}")

        if r["excluded_main"]:
            print(f"    (excluded {len(r['excluded_main'])} *-main.webp file(s), as expected)")

    print("\n" + "=" * 72)
    if needs_apply:
        print("Manifest(s) missing/out of sync. Run with --apply to write/update them.")
    elif has_warning:
        print("Manifests are all in sync with disk, but see warning(s) above (not fixable by --apply).")
    else:
        print("All manifests are present and in sync with disk. Nothing to do.")
    print("=" * 72)
    return needs_apply


def apply_fixes(results):
    changed = 0
    for r in results:
        status = diff_status(r)
        if status not in ("missing", "stale"):
            continue
        if status == "error" or not r["on_disk"]:
            continue

        manifest_path = r["manifest_path"]
        if os.path.isfile(manifest_path):
            bak_path = manifest_path + ".bak"
            shutil.copy2(manifest_path, bak_path)
            print(f"  backed up existing manifest -> {bak_path}")

        payload = {"images": [fname for _, fname in r["on_disk"]]}
        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
            f.write("\n")
        print(f"  wrote {manifest_path} ({len(r['on_disk'])} images)")
        changed += 1

    print(f"\nDone. {changed} manifest(s) written/updated.")


def main():
    parser = argparse.ArgumentParser(description="Check/regenerate Voya gallery manifest.json files")
    parser.add_argument("--apply", action="store_true",
                         help="Write/update manifest.json for folders found missing or stale")
    args = parser.parse_args()

    if not os.path.isdir(IMAGES_ROOT):
        print(f"ERROR: '{IMAGES_ROOT}' directory not found in current working directory.")
        print("Run this script from your site root, e.g.:")
        print(r"  cd D:\voyaindisgranites\Application")
        print("  python check_manifests.py")
        sys.exit(1)

    results = [scan_folder(cfg) for cfg in ALL_FOLDERS]
    needs_apply = print_report(results)

    if args.apply:
        if not needs_apply:
            print("\nNothing to apply.")
            return
        print("\nApplying fixes...")
        apply_fixes(results)
    elif needs_apply:
        print("\n(This was a dry run — no files were written. Re-run with --apply to fix.)")


if __name__ == "__main__":
    main()
