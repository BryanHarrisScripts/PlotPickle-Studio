#!/usr/bin/env python3
"""Read-only search of the packaged educational link catalogue. No network."""
import argparse
import json
from pathlib import Path
import re
import unicodedata

CATALOGUE = Path(__file__).resolve().parents[1] / "data/screenplay-references.v1.json"

def words(value):
    text = unicodedata.normalize("NFKD", value.casefold())
    return set(re.findall(r"[^\W_]+", "".join(c for c in text if not unicodedata.combining(c))))

def search(catalogue, query):
    wanted = words(query)
    results = []
    for record in catalogue["references"]:
        title = words(record["title"])
        searchable = words(" ".join([record["title"], record["writer"], record["focus"], *record["tags"]]))
        if wanted <= searchable:
            results.append((len(wanted & title), record))
    return [r for _, r in sorted(results, key=lambda hit: (-hit[0], hit[1]["title"].casefold()))]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    command = parser.add_subparsers(dest="command", required=True)
    command.add_parser("browse")
    command.add_parser("search").add_argument("--query", required=True)
    args = parser.parse_args()
    catalogue = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    if args.command == "search" and not words(args.query):
        parser.error("search query must contain a word; use browse for all references")
    print(json.dumps({
        "directory": catalogue["directory"],
        "policy": catalogue["policy"],
        "references": search(catalogue, getattr(args, "query", "")),
    }, ensure_ascii=False))

if __name__ == "__main__":
    main()
