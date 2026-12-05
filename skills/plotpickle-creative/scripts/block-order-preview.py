"""Compare one adjacent whole-Block move without modifying any saved material."""

RELATIONS = ("setup-payoff", "reveal-reaction", "continuity", "independent")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def label(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 400, "Invalid editorial review note")
    return value.strip()


def preview_block_order(document, proposed, request):
    require(len(proposed) == 2 and all(type(i) is int and 1 <= i <= 24 for i in proposed)
            and abs(proposed[0] - proposed[1]) == 1, "Compare two adjacent saved Story Map Blocks (1–24)")
    baseline = sorted(proposed)
    lo, hi = baseline
    require(list(proposed) != baseline, "Specify the alternate Block order, not the saved order")
    require(isinstance(request, dict) and set(request) <= {"lens", "dependencies", "hypotheses"},
            "Invalid Block order review")
    lens = request.get("lens", "linear")
    require(lens in ("linear", "nonlinear", "reveal-first"), "Invalid presentation lens")
    original = list(range(1, 25))
    alternate = original[:]
    alternate[lo - 1:hi] = proposed
    ranks = {i: n for n, i in enumerate(alternate)}

    by_block, by_scene, by_id = {}, {}, {}
    for p in document["sourceEvidence"]["screenplay"]["passages"]:
        block = p.get("blockNumber")
        if type(block) is not int or not 1 <= block <= 24:
            continue
        scene, ref = p.get("sceneNumber"), p.get("id")
        require(type(scene) is int and scene >= 0 and isinstance(ref, str) and ref and ref not in by_id,
                "Invalid or repeated saved passage mapping")
        by_id[ref] = p
        by_block.setdefault(block, []).append(p)
        if scene != 0:  # Real Studio sources can have front matter before scene 1.
            by_scene.setdefault(scene, {}).setdefault(block, []).append(ref)
    require(all(by_block.get(i) for i in baseline), "Both selected Blocks need saved screenplay passages")

    # A Block is a saved grouping, not necessarily a cut point.
    # Detect newly reversed scene fragments or new material inserted between them.
    boundaries = []
    for scene, segments in sorted(by_scene.items()):
        blocks = sorted(segments)
        if len(blocks) < 2 or not set(blocks).intersection(baseline):
            continue
        proposed_order = sorted(blocks, key=ranks.get)
        old_gaps = {j - i - 1 for i, j in zip(blocks, blocks[1:])}
        new_gaps = {ranks[j] - ranks[i] - 1 for i, j in zip(proposed_order, proposed_order[1:])}
        reversed_parts = proposed_order != blocks
        separated = any(ranks[j] - ranks[i] > j - i for i, j in zip(blocks, blocks[1:]))
        if reversed_parts or separated or old_gaps != new_gaps:
            boundaries.append({"sceneId": f"scene-{scene}", "savedBlocks": blocks,
                               "alternateBlocks": proposed_order,
                               "reversedFragments": reversed_parts, "widerGap": separated,
                               "fragments": [{"block": i, "firstPassageId": segments[i][0],
                                              "lastPassageId": segments[i][-1]} for i in blocks]})

    def endpoint(row):
        require(isinstance(row, dict) and set(row) == {"block", "passageId"},
                "Dependency needs an exact saved passage and its Block")
        block, ref = row["block"], row["passageId"]
        p = by_id.get(ref) if isinstance(ref, str) else None
        require(type(block) is int and block in baseline and p is not None and p["blockNumber"] == block and p["sceneNumber"] > 0,
                "Dependency citation does not belong to its selected Block")
        return {**row, "sceneId": f"scene-{p['sceneNumber']}"}

    rows = request.get("dependencies", [])
    require(isinstance(rows, list) and len(rows) <= 40, "Invalid dependency list")
    dependencies = []
    for row in rows:
        require(isinstance(row, dict) and set(row) == {"relation", "first", "second", "label", "confirmed"}
                and row["confirmed"] is False and row["relation"] in RELATIONS,
                "Dependencies must be provisional and source-cited")
        first, second = endpoint(row["first"]), endpoint(row["second"])
        require(first["block"] < second["block"], "Cite both Blocks in saved order")
        relation = row["relation"]
        dependencies.append({"relation": relation, "first": first, "second": second, "label": label(row["label"]),
                             "status": "independent-as-reviewed" if relation == "independent" else "order-reversed"})
    hypotheses = request.get("hypotheses", [])
    require(isinstance(hypotheses, list) and len(hypotheses) <= 10, "Invalid editorial hypothesis list")
    effects = []
    for row in hypotheses:
        require(isinstance(row, dict) and set(row) == {"direction", "evidence", "label"}
                and row["direction"] in ("possible-gain", "possible-loss"), "Invalid editorial hypothesis")
        effects.append({"direction": row["direction"], "evidence": endpoint(row["evidence"]),
                        "label": label(row["label"]), "status": "hypothesis"})
    return {
        "lens": lens, "savedOrder": baseline, "alternateOrder": list(proposed),
        "savedLocalWindow": original[max(0, lo - 2):min(24, hi + 1)],
        "alternateLocalWindow": alternate[max(0, lo - 2):min(24, hi + 1)],
        "blocks": [{"block": i, "sceneIds": list(dict.fromkeys(f"scene-{p['sceneNumber']}" for p in by_block[i] if p["sceneNumber"] > 0)),
                    "passageCount": len(by_block[i]),
                    "unscenedPassageCount": sum(p["sceneNumber"] == 0 for p in by_block[i])} for i in baseline],
        "sceneBoundaryChanges": boundaries, "reviewedDependencies": dependencies, "hypotheses": effects,
        "projectMutated": False, "timelineMutated": False,
        "limits": ["This compares presentation order, not story chronology or the edit.",
                   "An intentional reveal-first lens does not erase reversed dependencies or split scenes.",
                   "Unreviewed links outside the pair are unknown. No detected dependency is not proof the cut is safe."],
    }
