"""A read-only structural report card, not a prediction of story quality."""

PANELS = ("observed-links", "scene-contributions", "reviewed-information")
LENSES = ("cause-and-effect", "observational", "nonlinear", "reveal-first")
AUTHORITIES = ("creator-confirmed", "provisional")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def fraction(n, d):
    return {"numerator": n, "denominator": d, "percent": round(100 * n / d, 1) if d else None}


def text_label(s):
    require(isinstance(s, str) and 0 < len(s.strip()) <= 400, "Invalid evidence label")
    return s.strip()


def preview_evidence_dashboard(document, notes):
    require(isinstance(notes, dict) and set(notes) <= {"lens", "panels", "blockReviews", "miniBlockReviews", "plannedPages", "findings"},
            "Invalid evidence dashboard notes")
    target = notes.get("plannedPages", 120)
    require(type(target) is int and 1 <= target <= 10000, "Planned page target must be a positive integer")
    lens = notes.get("lens", "cause-and-effect")
    require(lens in LENSES, "Unsupported evidence dashboard lens")
    panels = notes.get("panels", list(PANELS))
    require(isinstance(panels, list) and len(panels) <= len(PANELS)
            and all(isinstance(p, str) and p in PANELS for p in panels)
            and len(set(panels)) == len(panels), "Invalid or repeated evidence panel")
    mapped = {i: [] for i in range(1, 25)}
    minis = set()
    by_id = {}
    unmapped = 0
    rows = document.get("sourceEvidence", {}).get("screenplay", {}).get("passages")
    require(isinstance(rows, list), "No saved screenplay passage inventory")
    for row in rows:
        require(isinstance(row, dict), "Invalid saved screenplay passage")
        ref, block, mini = (row.get(k) for k in ("id", "blockNumber", "miniBlockNumber"))
        require(isinstance(ref, str) and ref and ref not in by_id, "Invalid or repeated saved passage ID")
        by_id[ref] = row
        # The grid is a guide: headings, transitions and unscened front matter
        # alone cannot count as a drafted Block or Mini-Block.
        if not isinstance(row.get("text"), str) or not row["text"].strip():
            continue
        if row.get("type") in ("scene-heading", "transition", "character", "parenthetical", "section", "title"):
            continue
        if type(row.get("sceneNumber")) is not int or row["sceneNumber"] < 1:
            continue
        if type(block) is not int or not 1 <= block <= 24:
            unmapped += 1
            continue
        mapped[block].append(ref)
        if type(mini) is int and 1 <= mini <= 4:
            minis.add((block, mini))

    def evidence(refs, blocks, required):
        require(isinstance(refs, list) and (1 if required else 0) <= len(refs) <= 12
                and all(isinstance(r, str) and r in by_id for r in refs),
                "Evidence requires exact saved passage IDs")
        require(len(set(refs)) == len(refs), "Repeated evidence citation")
        result = []
        for ref in refs:
            r = by_id[ref]
            b = r.get("blockNumber")
            require(type(b) is int and b in blocks, "Dashboard citation is outside the reviewed Blocks")
            result.append({"passageId": ref, "block": b, "sceneNumber": r.get("sceneNumber"),
                           "miniBlock": r.get("miniBlockNumber")})
        return result

    block_reviews = notes.get("blockReviews", [])
    require(isinstance(block_reviews, list) and len(block_reviews) <= 24, "Invalid Block review list")
    reviews = {}
    for r in block_reviews:
        require(isinstance(r, dict) and set(r) == {"block", "status", "authority", "passageIds", "label"},
                "Block reviews need explicit status, authority, and evidence")
        b, status, authority = r["block"], r["status"], r["authority"]
        require(type(b) is int and b in mapped and b not in reviews, "Invalid or repeated Block review")
        require(status in ("complete", "needs-work") and authority in AUTHORITIES, "Invalid Block review decision")
        refs = evidence(r["passageIds"], {b}, True)
        if status == "complete":
            require(any(x["passageId"] in mapped[b] for x in refs),
                    "Completion needs drafted screenplay evidence in the same Block")
        reviews[b] = {"status": status, "authority": authority, "evidence": refs, "label": text_label(r["label"])}

    # Four equal Mini-Block checks make one Block. Never treat unreviewed
    # work or screenplay occupancy as a completion decision.
    mini_reviews = notes.get("miniBlockReviews", [])
    require(isinstance(mini_reviews, list) and len(mini_reviews) <= 96, "Invalid Mini-Block review list")
    by_mini = {}
    for r in mini_reviews:
        require(isinstance(r, dict) and set(r) == {"block", "miniBlock", "status", "authority", "passageIds", "label"},
                "Mini-Block reviews need a precise address, status, authority, and evidence")
        b, m, status, authority = (r[k] for k in ("block", "miniBlock", "status", "authority"))
        require(type(b) is int and b in mapped and type(m) is int and 1 <= m <= 4
                and (b, m) not in by_mini, "Invalid or repeated Mini-Block review")
        require(status in ("complete", "needs-work") and authority in AUTHORITIES, "Invalid Mini-Block review decision")
        refs = evidence(r["passageIds"], {b}, status == "complete" or (b, m) in minis)
        require(all(type(x["miniBlock"]) is int and x["miniBlock"] == m for x in refs),
                "Progress citation is outside the reviewed Mini-Block")
        if status == "complete":
            require(any(x["passageId"] in mapped[b] for x in refs), "Completion needs drafted evidence in the same Mini-Block")
        by_mini[b, m] = {"miniBlock": m, "status": status, "authority": authority,
                         "evidence": refs, "label": text_label(r["label"])}
    progress_by_block = {}
    for b in mapped:
        entries = [by_mini[b, m] for m in range(1, 5) if (b, m) in by_mini]
        known = [r for r in entries if r["authority"] == "creator-confirmed"]
        done = sum(r["status"] == "complete" for r in known)
        needs = sum(r["status"] == "needs-work" for r in known)
        blk = reviews.get(b)
        whole_done = bool(blk and blk["authority"] == "creator-confirmed" and blk["status"] == "complete")
        whole_needs = bool(blk and blk["authority"] == "creator-confirmed" and blk["status"] == "needs-work")
        require(not (whole_done and needs) and not (whole_needs and done == 4),
                "Whole-Block completion conflicts with confirmed Mini-Block decisions")
        if whole_done:
            done = 4
        # A whole-Block needs-work flag establishes at least one incomplete
        # quarter but does not say which Mini-Block still needs attention.
        upper = min(4 - needs, 3 if whole_needs else 4)
        progress_by_block[b] = {
            "percent": 25 * done if done == upper else None,
            "confirmedMinimumPercent": 25 * done, "possibleMaximumPercent": 25 * upper,
            "creatorReviewedMiniBlocks": len(known), "wholeBlockConfirmedComplete": whole_done,
            "miniBlockReviews": entries,
        }
    # Each Block contributes equally; total quarters divided by 96 gives
    # exactly the mean of 24 equal Blocks without averaging rounded display values.
    minimum = sum(row["confirmedMinimumPercent"] for row in progress_by_block.values()) / 24
    maximum = sum(row["possibleMaximumPercent"] for row in progress_by_block.values()) / 24
    exact = minimum == maximum
    script_progress = {
        "status": "assessed" if exact else "not-assessed" if minimum == 0 and maximum == 100 else "partial-review",
        "averagePercent": round(minimum, 1) if exact else None,
        "confirmedMinimumPercent": round(minimum, 1), "possibleMaximumPercent": round(maximum, 1),
        "exactBlockCount": sum(row["percent"] is not None for row in progress_by_block.values()),
        "blockDenominator": 24, "plannedPages": target,
        "plannedPageEquivalent": round(target * minimum / 100, 1) if exact else None,
        "confirmedMinimumPageEquivalent": round(target * minimum / 100, 1),
        "possibleMaximumPageEquivalent": round(target * maximum / 100, 1),
        "basis": "Equal-weight Block average; planned-page equivalents are not measured screenplay pages.",
    }

    findings = notes.get("findings", [])
    require(isinstance(findings, list) and len(findings) <= 200, "Invalid evidence finding list")
    checks = {p: [] for p in panels}
    seen = set()
    seen_evidence = set()
    for row in findings:
        require(isinstance(row, dict) and set(row) == {"panel", "id", "blocks", "status", "authority", "passageIds", "label"},
                "Invalid evidence finding")
        p, i, bs, status, auth = (row[k] for k in ("panel", "id", "blocks", "status", "authority"))
        require(isinstance(p, str) and p in checks, "Finding belongs to a disabled or unknown panel")
        require(isinstance(i, str) and 0 < len(i.strip()) <= 80 and (p, i.strip()) not in seen,
                "Invalid or repeated evidence check ID")
        require(isinstance(bs, list) and 1 <= len(bs) <= 2 and all(type(b) is int and b in mapped for b in bs)
                and len(set(bs)) == len(bs), "Use one or two explicit saved Blocks per check")
        require(status in ("supported", "gap", "unknown") and auth in AUTHORITIES, "Invalid check status or authority")
        refs = evidence(row["passageIds"], set(bs), status != "unknown")
        key = (p, tuple(sorted(row["passageIds"])))
        if refs:
            require(key not in seen_evidence, "The same evidence cannot be counted twice in one panel")
            seen_evidence.add(key)
        seen.add((p, i.strip()))
        checks[p].append({"id": i.strip(), "blocks": sorted(bs), "status": status, "authority": auth,
                          "label": text_label(row["label"]), "evidence": refs})

    summaries = {}
    for p, rows in checks.items():
        supported = sum(r["status"] == "supported" for r in rows)
        gaps = sum(r["status"] == "gap" for r in rows)
        unknown = len(rows) - supported - gaps
        resolved = supported + gaps
        summaries[p] = {
            "submittedChecks": len(rows), "resolvedChecks": resolved,
            "supported": supported, "gaps": gaps, "unknown": unknown,
            "creatorConfirmed": sum(r["authority"] == "creator-confirmed" for r in rows),
            "provisional": sum(r["authority"] == "provisional" for r in rows),
            "supportAmongResolved": fraction(supported, resolved),
            "reportCardRate": fraction(supported, len(rows)) if rows and not unknown else None,
            "status": "not-reviewed" if not rows else "incomplete" if unknown else "reviewed-sample",
            "reviewedBlocks": sorted({b for r in rows for b in r["blocks"]}),
            "checks": rows,
        }

    confirmed = sorted({b for b, r in reviews.items() if r["authority"] == "creator-confirmed"}
                       | {b for b, r in progress_by_block.items() if r["creatorReviewedMiniBlocks"] == 4})
    complete = [b for b in confirmed if progress_by_block[b]["percent"] == 100]
    pending = sorted(b for b, r in reviews.items() if b not in complete
                     and r["authority"] == "provisional" and r["status"] == "complete")
    completed = fraction(len(complete), 24)
    if not confirmed:
        completed["percent"] = None
    return {
        "lens": lens,
        "blockCompletion": {"confirmedComplete": completed,
                            "status": "not-assessed" if not confirmed else "all-Blocks-reviewed" if len(confirmed) == 24 else "partial-review",
                            "creatorReviewed": fraction(len(confirmed), 24),
                            "confirmedCompleteBlockIds": complete,
                            "confirmedNeedsWorkBlockIds": sorted(set(confirmed) - set(complete)),
                            "provisionalCompleteBlockIds": pending,
                            "notCreatorReviewedBlockIds": sorted(set(mapped) - set(confirmed))},
        "scriptProgress": script_progress,
        "mappedDraftCoverage": {"blocks": fraction(sum(bool(x) for x in mapped.values()), 24),
                                "miniBlocks": fraction(len(minis), 96),
                                "emptyOnSavedMap": [b for b, ids in mapped.items() if not ids],
                                "draftPassagesWithoutBlock": unmapped},
        "blocks": [{"block": b, "draftPassageCount": len(ids),
                    "mappedMiniBlocks": sorted(m for n, m in minis if n == b),
                    "examplePassageId": ids[0] if ids else None,
                    "review": reviews.get(b), "progress": progress_by_block[b]} for b, ids in mapped.items()],
        "evidencePanels": summaries,
        "projectMutated": False, "timelineMutated": False,
        "limits": ["Completion is creator-confirmed for these notes and this revision, not inferred or saved by the tool.",
                   "Mapped draft coverage is not completion, locked media, or a quality score.",
                   "Each evidence rate is for the resolved checks in its own sample, not a total grade; unknowns stay visible."],
    }


def render_dashboard(report):
    """Small, deterministic report card for a Studio conversation."""
    def raw_fraction(f):
        pct = "not assessed" if f["percent"] is None else f'{f["percent"]}%'
        return f'{f["numerator"]}/{f["denominator"]} ({pct})'

    def safe(s):
        import re
        return re.sub(r"([\\`*_<>\[\]#|])", r"\\\1", " ".join(s.split()))

    complete, coverage = report["blockCompletion"], report["mappedDraftCoverage"]
    lines = [
        "## PlotPickle structural report card",
        f'**Creator-confirmed complete:** {raw_fraction(complete["confirmedComplete"])} Blocks.',
        f'**Creator-reviewed:** {raw_fraction(complete["creatorReviewed"])} Blocks.',
        f'**Draft on the saved map:** {raw_fraction(coverage["blocks"])} Blocks; '
        f'{raw_fraction(coverage["miniBlocks"])} Mini-Blocks. Coverage is not completion.',
    ]
    progress = report["scriptProgress"]
    if progress["averagePercent"] is not None:
        lines.append(f'**Overall script progress:** {progress["averagePercent"]}% '
                     f'({progress["plannedPageEquivalent"]} of {progress["plannedPages"]} planned-page equivalents).')
    elif progress["status"] == "not-assessed":
        lines.append(f'**Overall script progress:** not assessed. Planning target: {progress["plannedPages"]} pages.')
    else:
        lines.append(f'**Overall script progress:** {progress["confirmedMinimumPercent"]}% confirmed minimum; '
                     f'{progress["possibleMaximumPercent"]}% upper bound pending review. This is not a final average. '
                     f'Page equivalents on the {progress["plannedPages"]}-page plan: '
                     f'{progress["confirmedMinimumPageEquivalent"]}–{progress["possibleMaximumPageEquivalent"]}.')
    table = ["| Block | Completion |", "| --- | --- |"]
    for b in report["blocks"]:
        p = b["progress"]
        if p["percent"] is not None:
            display = f'{p["percent"]}%'
        elif p["confirmedMinimumPercent"] == 0 and p["possibleMaximumPercent"] == 100:
            display = "Not assessed"
        else:
            display = f'{p["confirmedMinimumPercent"]}–{p["possibleMaximumPercent"]}% pending review'
        table.append(f'| {b["block"]} | {display} |')
    lines.extend(["### Block-by-Block progress", "\n".join(table)])
    if complete["status"] == "partial-review":
        lines.append("This is the confirmed minimum; the unreviewed Blocks are not marked unfinished.")
    if complete["provisionalCompleteBlockIds"]:
        lines.append("Provisionally complete, not counted above: " +
                     ", ".join(map(str, complete["provisionalCompleteBlockIds"])) + ".")
    if complete["confirmedNeedsWorkBlockIds"]:
        lines.append("Creator marked for more work: " +
                     ", ".join(map(str, complete["confirmedNeedsWorkBlockIds"])) + ".")
    if coverage["emptyOnSavedMap"]:
        lines.append("No drafted material mapped in Blocks: " +
                     ", ".join(map(str, coverage["emptyOnSavedMap"])) + ".")
    if coverage["draftPassagesWithoutBlock"]:
        lines.append(f'Drafted passages with no Block assignment: {coverage["draftPassagesWithoutBlock"]}.')
    headings = {"observed-links": "Observed links", "scene-contributions": "Scene contributions",
                "reviewed-information": "Audience information"}
    for panel, p in report["evidencePanels"].items():
        lines.append(f'### {headings[panel]}')
        if not p["submittedChecks"]:
            lines.append("Not reviewed.")
            continue
        lines.append(f'{p["supported"]} supported · {p["gaps"]} gaps · {p["unknown"]} unknown '
                     f'out of {p["submittedChecks"]} submitted checks. '
                     f'{p["creatorConfirmed"]} creator-confirmed, {p["provisional"]} provisional.')
        if p["reportCardRate"] is not None:
            lines.append(f'Reviewed-sample support: {raw_fraction(p["reportCardRate"])}.')
        else:
            lines.append("No panel grade while checks remain unknown.")
        for row in p["checks"]:
            if row["status"] not in ("gap", "unknown"):
                continue
            refs = ", ".join(f'Block {x["block"]} / {safe(x["passageId"])}' for x in row["evidence"])
            suffix = f' ({refs})' if refs else " (no citation yet)"
            lines.append(f'- {row["status"].title()}, {row["authority"]}: {safe(row["label"])}{suffix}')
    lines.append("No combined grade. Nothing was written to the story or cut.")
    return "\n\n".join(lines)
