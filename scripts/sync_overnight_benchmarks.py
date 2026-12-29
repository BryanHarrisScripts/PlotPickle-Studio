"""Project reviewed, original benchmark Markdown into the native Learn archive.
Run --check in CI; run without flags after adding a dated reviewed report.
Never places source screenplay bytes or private evidence links into a release.
"""
import argparse
from datetime import date
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
REFS = ROOT / "skills/plotpickle-creative/references"
TARGET = ROOT / "web-components/native-studio/integrated-learn-lessons.mjs"
INDEX = REFS / "overnight-benchmark-index.md"
MARKER = "export const OVERNIGHT_BENCHMARK_REPORTS = "
PRIVATE = re.compile(r"libfile_|chatgpt\.com/library|Bryan Harris|appgprj_|asdk_app_sites_|<script\b", re.I)

def record(path):
    match_id = re.fullmatch(r"overnight-benchmark-(\d{4}-\d{2}-\d{2})(-evening)?", path.stem)
    if not match_id: raise ValueError(f"Invalid archive identity: {path.name}")
    day = date.fromisoformat(match_id.group(1))
    evening_label = " (evening)" if match_id.group(2) else ""
    md = path.read_text(encoding="utf-8")
    if PRIVATE.search(md):
        raise ValueError(f"Private or unsafe content in {path.name}")
    match = re.search(r"^## (?:Ranked|Complete) scorecard\s*\n(.*?)(?=^## |\Z)", md, re.M | re.S)
    if not match:
        raise ValueError(f"Missing scorecard in {path.name}")
    rows = re.findall(r"^\|\s*\d+\s*\|\s*([^|]+?)\s*\|", match.group(1), re.M)
    if not rows or len({s.casefold() for s in rows}) != len(rows):
        raise ValueError(f"No unique scored drafts in {path.name}")
    count = len(rows)
    report = dict(id=path.stem, date=day.isoformat(), title=f"{day:%B} {day.day}, {day.year}{evening_label} \u00b7 {count} screenplay {'study' if count == 1 else 'studies'}", scoredDrafts=count, markdown=md)
    studies_dir = path.with_name(path.stem + "-studies")
    if studies_dir.is_dir():
        studies = []
        for study in sorted(studies_dir.glob("*.md")):
            content = study.read_text(encoding="utf-8")
            if PRIVATE.search(content):
                raise ValueError(f"Private or unsafe content in {study.name}")
            heading = re.match(r"^# (.+) [-–—] (?:Overnight|Evening) Benchmark", content)
            if not heading:
                raise ValueError(f"Study heading missing {study.name}")
            studies.append(dict(id=study.stem, title=heading.group(1), markdown=content))
        if {r["title"].casefold() for r in studies} != {t.casefold() for t in rows} or len(studies) != count:
            raise ValueError(f"Individual studies do not match scorecard: {path.name}")
        report["studies"] = studies
    return report, rows

def project():
    reports, seen = [], set()
    for path in sorted((p for p in REFS.glob("overnight-benchmark-*.md") if re.fullmatch(r"overnight-benchmark-\d{4}-\d{2}-\d{2}(?:-evening)?\.md", p.name)), key=lambda p: (p.stem[20:30], p.stem.endswith("-evening"))):
        report, titles = record(path)
        keys = {v.strip().casefold() for v in titles}
        if keys & seen:
            raise ValueError(f"Repeated screenplay title(s): {keys & seen}")
        seen |= keys
        reports.append(report)
    if not reports:
        raise ValueError("No benchmark reports")
    base = TARGET.read_text(encoding="utf-8").split(MARKER)[0]
    js = base + MARKER + json.dumps(reports, ensure_ascii=False, indent=2) + ";\n"
    index = "# PlotPickle screenplay benchmark archive\n\n"
    index += f"{sum(r['scoredDrafts'] for r in reports)} distinct scored drafts in {len(reports)} dated studies. Original craft analysis only; familiar-reader calibration, not evidence of model superiority or commercial ratings.\n\n"
    for report in reports:
        index += f"- [{report['title']}]({report['id']}.md)\n"
        for study in report.get("studies", []):
            index += f"  - [{study['title']}]({report['id']}-studies/{study['id']}.md)\n"
    return {TARGET: js, INDEX: index}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for path, content in project().items():
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                raise SystemExit(f"Stale benchmark projection: {path.relative_to(ROOT)}")
        else:
            path.write_bytes(content.encode("utf-8"))
    print("Benchmark Markdown, index and Learn projection synchronized.")

if __name__ == "__main__":
    main()
