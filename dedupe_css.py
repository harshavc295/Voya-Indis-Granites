#!/usr/bin/env python3
"""
Voya Indis Co. — dedupe_css.py
Extracts genuinely duplicated inline CSS out of the 11 HTML pages into
shared stylesheets, following the same naming convention already used
by voya-catalog.css / voya-a11y.css / voya-partials.css.

WHAT GETS EXTRACTED (only rules that are byte-identical — after
stripping decorative comments — across every page in the relevant
group; nothing is extracted based on "looks similar"):

  1. Nav-dropdown rules (identical on all 11 pages, including
     index.html) -> appended to the EXISTING voya-partials.css
     (already linked on every page, already the "shared nav" file).
  2. Footer .vf3-* rules (identical on all 11 pages)
     -> new voya-footer.css, linked on all 11 pages.
  3. Reset + body + base nav rules (identical on the 10 pages OTHER
     than index.html — index.html's nav has its own scroll-
     transparency behaviour and is deliberately left alone)
     -> new voya-base.css, linked on those 10 pages only.
  4. Product-detail-page rules: gallery/specs/use-block/also-explore
     (identical across cobblestones/pavingslabs/kerbstones/palisades/
     graniteslabs) -> new voya-product-page.css, linked on those 5.
  5. Category-page rules: product-card layout (identical across
     kerbs-borders/granite-slabs-tiles/paving-stones)
     -> new voya-category-page.css, linked on those 3.

Deliberately NOT touched: a further ~60 rules (.page-hero, :root
variables, .cta-bar, .btn-gold, etc.) are shared across 8-9 pages but
have small per-page differences (e.g. about.html's .page-hero padding
differs from the product pages'). Merging these safely needs a human
visual check to confirm whether each difference is intentional design
or copy-paste drift — left for a future, separate pass.

The duplication is computed FRESH from your actual current files each
time this runs (not hardcoded), so it's correct even if your files
have since diverged from any earlier snapshot — a rule is only ever
extracted if it's still genuinely identical across every page in its
group at the moment you run this.

USAGE
  Dry run (default — shows what would change, writes nothing):
      python dedupe_css.py

  Apply (writes the 4 new CSS files, updates voya-partials.css,
  rewrites the 11 HTML files, backing up every modified file to
  <name>.bak first):
      python dedupe_css.py --apply

IDEMPOTENT: safe to re-run. Rules already extracted are skipped;
already-present <link> tags are not duplicated.
"""

import argparse
import difflib
import os
import re
import sys

ALL_PAGES = [
    "index.html", "about.html", "gallery.html",
    "cobblestones.html", "pavingslabs.html", "kerbstones.html",
    "palisades.html", "graniteslabs.html",
    "kerbs-borders.html", "granite-slabs-tiles.html", "paving-stones.html",
]
PRODUCT_PAGES = ["cobblestones.html", "pavingslabs.html", "kerbstones.html", "palisades.html", "graniteslabs.html"]
CATEGORY_PAGES = ["kerbs-borders.html", "granite-slabs-tiles.html", "paving-stones.html"]
NON_INDEX_PAGES = [p for p in ALL_PAGES if p != "index.html"]

LINK_ANCHOR = (
    '<link rel="stylesheet" href="voya-catalog.css"/>\n'
    '<link rel="stylesheet" href="voya-a11y.css"/>\n'
    '<link rel="stylesheet" href="voya-partials.css"/>'
)


def load_normalized(path):
    with open(path, "rb") as f:
        raw = f.read()
    text = raw.decode("utf-8")
    eol = "\r\n" if "\r\n" in text else "\n"
    return text.replace("\r\n", "\n"), eol


def write_restoring_eol(path, normalized_text, eol):
    out = normalized_text.replace("\n", eol) if eol != "\n" else normalized_text
    with open(path, "wb") as f:
        f.write(out.encode("utf-8"))


def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.DOTALL)


def get_style_css(raw_text):
    """Concatenate all <style>...</style> block contents, comments stripped."""
    blocks = re.findall(r"<style>(.*?)</style>", raw_text, re.DOTALL)
    return strip_comments("\n".join(blocks))


def split_rules(css):
    rules, depth, start = [], 0, 0
    for i, c in enumerate(css):
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0:
                r = css[start:i + 1].strip()
                if r:
                    rules.append(r)
                start = i + 1
    return rules


def common_rules(css_by_page, target_pages):
    """Rules whose CURRENT global set of containing pages (checked across
    ALL 11 pages, not just target_pages) is EXACTLY target_pages — not a
    superset. This deliberately excludes rules that are ALSO shared with
    pages outside this tier's scope (e.g. a rule identical across the 5
    product pages that ALSO happens to be identical on gallery.html) —
    that broader sharing pattern needs a human look, not a mechanical
    assignment to whichever tier's script logic happens to run first.
    This also makes tier membership mutually exclusive by construction,
    which is what makes repeated runs idempotent."""
    target_set = set(target_pages)
    rule_to_pages = {}
    for p, css in css_by_page.items():
        for r in split_rules(css):
            rule_to_pages.setdefault(r, set()).add(p)
    ordered = [r for r in split_rules(css_by_page[target_pages[0]]) if rule_to_pages.get(r) == target_set]
    return ordered


def remove_rule_from_text(text, rule):
    """Remove exactly one occurrence of `rule` from raw page text.
    Deliberately simple (a plain substring removal, not a regex with
    optional comment-swallowing) — an earlier version tried to also eat
    an immediately-preceding CSS comment, but a lazy-dot regex like
    that is prone to catastrophic backtracking across UNRELATED CSS
    when multiple comments exist in the file, silently deleting far
    more than intended. Verified during testing: this simple approach
    removes exactly the target rule and nothing else. Any decorative
    comment that was directly above the removed rule is deliberately
    left behind (harmless, purely cosmetic) rather than risk that."""
    if rule not in text:
        return text, False
    return text.replace(rule, "", 1), True


def ensure_link(text, href):
    tag = f'<link rel="stylesheet" href="{href}"/>'
    if tag in text:
        return text, False
    if LINK_ANCHOR not in text:
        raise RuntimeError(f"could not find the standard <link> anchor block to insert {href} after")
    return text.replace(LINK_ANCHOR, LINK_ANCHOR + "\n" + tag, 1), True


def main():
    parser = argparse.ArgumentParser(description="Extract duplicated inline CSS into shared stylesheets")
    parser.add_argument("--apply", action="store_true", help="Write changes (backs up every modified file first)")
    args = parser.parse_args()

    missing = [p for p in ALL_PAGES if not os.path.isfile(p)]
    if missing:
        print(f"ERROR: missing expected file(s): {missing}")
        print("Run this script from your site root, e.g.:")
        print(r"  cd D:\voyaindisgranites\Application")
        sys.exit(1)

    raw = {}
    eol = {}
    for p in ALL_PAGES:
        raw[p], eol[p] = load_normalized(p)

    css_by_page = {p: get_style_css(raw[p]) for p in ALL_PAGES}

    # ── Compute the 5 groups, in priority order, excluding already-claimed rules ──
    claimed = set()

    dropdown_rules_all = common_rules(css_by_page, ALL_PAGES)
    dropdown_rules = [r for r in dropdown_rules_all if r.startswith(".nav-dropdown")]
    claimed.update(dropdown_rules)

    footer_rules = [r for r in dropdown_rules_all if r not in claimed]
    claimed.update(footer_rules)

    base_rules_all = common_rules(css_by_page, NON_INDEX_PAGES)
    base_rules = [r for r in base_rules_all if r not in claimed]
    claimed.update(base_rules)

    product_rules_all = common_rules(css_by_page, PRODUCT_PAGES)
    product_rules = [r for r in product_rules_all if r not in claimed]
    claimed.update(product_rules)

    category_rules_all = common_rules(css_by_page, CATEGORY_PAGES)
    category_rules = [r for r in category_rules_all if r not in claimed]
    claimed.update(category_rules)

    print("=" * 72)
    print("DUPLICATION FOUND (computed fresh from your current files)")
    print("=" * 72)
    print(f"  nav-dropdown rules (-> voya-partials.css, all 11 pages) : {len(dropdown_rules)} rules")
    print(f"  footer .vf3-* rules (-> voya-footer.css, all 11 pages)  : {len(footer_rules)} rules")
    print(f"  base reset/body/nav (-> voya-base.css, 10 non-index)    : {len(base_rules)} rules")
    print(f"  product-detail rules (-> voya-product-page.css, 5)      : {len(product_rules)} rules")
    print(f"  category-page rules (-> voya-category-page.css, 3)      : {len(category_rules)} rules")

    if not any([dropdown_rules, footer_rules, base_rules, product_rules, category_rules]):
        print("\nNothing left to extract — already fully deduped, or no duplication found. Nothing to do.")
        return

    # ── Build new file contents ──
    new_files = {}
    if footer_rules:
        new_files["voya-footer.css"] = (
            "/* Voya Indis Co. — voya-footer.css\n"
            "   Auto-extracted footer (.vf3-*) rules, identical across all pages.\n"
            "   Generated by dedupe_css.py. */\n\n" + "\n".join(footer_rules) + "\n"
        )
    if base_rules:
        new_files["voya-base.css"] = (
            "/* Voya Indis Co. — voya-base.css\n"
            "   Auto-extracted reset/body/base-nav rules shared by every page\n"
            "   EXCEPT index.html (its nav has unique scroll-transparency behaviour).\n"
            "   Generated by dedupe_css.py. */\n\n" + "\n".join(base_rules) + "\n"
        )
    if product_rules:
        new_files["voya-product-page.css"] = (
            "/* Voya Indis Co. — voya-product-page.css\n"
            "   Auto-extracted rules shared by the 5 product-detail pages\n"
            "   (cobblestones, pavingslabs, kerbstones, palisades, graniteslabs).\n"
            "   Generated by dedupe_css.py. */\n\n" + "\n".join(product_rules) + "\n"
        )
    if category_rules:
        new_files["voya-category-page.css"] = (
            "/* Voya Indis Co. — voya-category-page.css\n"
            "   Auto-extracted rules shared by the 3 category pages\n"
            "   (kerbs-borders, granite-slabs-tiles, paving-stones).\n"
            "   Generated by dedupe_css.py. */\n\n" + "\n".join(category_rules) + "\n"
        )

    # ── Compute modified HTML text per page ──
    page_groups = {p: [] for p in ALL_PAGES}
    for p in ALL_PAGES:
        page_groups[p].append(("voya-partials.css", dropdown_rules, False))  # append, no new link (already linked)
        page_groups[p].append(("voya-footer.css", footer_rules, True))
        if p != "index.html":
            page_groups[p].append(("voya-base.css", base_rules, True))
        if p in PRODUCT_PAGES:
            page_groups[p].append(("voya-product-page.css", product_rules, True))
        if p in CATEGORY_PAGES:
            page_groups[p].append(("voya-category-page.css", category_rules, True))

    new_html = {}
    reports = {}
    for p in ALL_PAGES:
        text = raw[p]
        removed_count = 0
        for href, rules, need_link in page_groups[p]:
            for r in rules:
                text, ok = remove_rule_from_text(text, r)
                if ok:
                    removed_count += 1
            if need_link and rules:
                text, added = ensure_link(text, href)
        new_html[p] = text
        reports[p] = removed_count

    # ── voya-partials.css update (append dropdown rules if not already there) ──
    partials_path = "voya-partials.css"
    partials_text, partials_eol = load_normalized(partials_path)
    partials_new = partials_text
    appended = []
    for r in dropdown_rules:
        if r not in partials_new:
            appended.append(r)
    if appended:
        addition = (
            "\n/* ── Products dropdown menu (auto-extracted by dedupe_css.py — \n"
            "   identical across all 11 pages, including index.html) ──────────── */\n"
            + "\n".join(appended) + "\n"
        )
        partials_new = partials_text + addition

    # ── Report ──
    print("\n" + "=" * 72)
    print("PER-PAGE RULE REMOVAL COUNTS")
    print("=" * 72)
    for p in ALL_PAGES:
        print(f"  {p}: {reports[p]} rule(s) removed from inline <style>")

    print("\n" + "=" * 72)
    print("NEW / MODIFIED SHARED CSS FILES")
    print("=" * 72)
    for fname, content in new_files.items():
        print(f"  {fname}: {len(content)} chars ({'NEW file' if not os.path.isfile(fname) else 'would overwrite existing'})")
    if appended:
        print(f"  voya-partials.css: +{len(appended)} rule(s) appended ({sum(len(r) for r in appended)} chars)")

    if not args.apply:
        print("\n" + "=" * 72)
        print("SAMPLE DIFF (index.html) — dry run, nothing written")
        print("=" * 72)
        diff = list(difflib.unified_diff(
            raw["index.html"].splitlines(keepends=True),
            new_html["index.html"].splitlines(keepends=True),
            fromfile="index.html (current)", tofile="index.html (proposed)",
        ))
        print("".join(diff[:120]))
        if len(diff) > 120:
            print(f"... ({len(diff) - 120} more diff lines not shown; full diff applies to all 11 pages)")
        print("\n(This was a dry run — no files were written. Re-run with --apply to write the change.)")
        return

    # ── Apply: write new CSS files ──
    for fname, content in new_files.items():
        if os.path.isfile(fname):
            with open(fname, "rb") as f:
                old = f.read()
            with open(fname + ".bak", "wb") as f:
                f.write(old)
            print(f"Backed up existing {fname} -> {fname}.bak")
        with open(fname, "w", encoding="utf-8", newline="\n") as f:
            f.write(content)
        print(f"Wrote {fname}")

    if appended:
        with open(partials_path, "rb") as f:
            old = f.read()
        with open(partials_path + ".bak", "wb") as f:
            f.write(old)
        write_restoring_eol(partials_path, partials_new, partials_eol)
        print(f"Backed up and updated {partials_path}")

    # ── Apply: rewrite HTML pages ──
    for p in ALL_PAGES:
        if new_html[p] == raw[p]:
            continue
        with open(p, "rb") as f:
            old_bytes = f.read()
        with open(p + ".bak", "wb") as f:
            f.write(old_bytes)
        write_restoring_eol(p, new_html[p], eol[p])
        print(f"Backed up and updated {p}")

    print("\nDone. Reload each page and spot-check nav, footer, and product galleries")
    print("look identical to before — this only moves CSS, it should change nothing visually.")


if __name__ == "__main__":
    main()
