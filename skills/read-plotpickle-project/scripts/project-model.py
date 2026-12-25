"""Truth, mathematics and learning records for an explicitly pinned PlotPickle file.

No model/network calls. Schema checks validate relationships, not artistic truth.
Only adopt-proposal changes screenplay content, on an explicit adoption instruction.
"""
import argparse
import copy
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import importlib.util
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('story_workflow', HERE / 'story-workflow.py')
wf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wf)
CATEGORIES = {'known', 'inferred', 'unknown', 'proposed', 'adopted'}
KINDS = {'transition', 'scene-heading', 'action', 'character', 'dialogue', 'parenthetical', 'note'}


def model(project):
    ext = project['assetRegistry'].setdefault('extensions', {})
    return ext.setdefault('projectModel', {'version': 1, 'principles': ['truth', 'mathematics', 'learning'],
        'truths': [], 'assessments': [], 'proposals': [], 'decisions': [], 'feedback': [],
        'runtimePlan': None, 'reviewRequired': []})


def fingerprint(project):
    s = project.get('sourceEvidence', {}).get('screenplay')
    return wf.digest(json.dumps(s, ensure_ascii=False, sort_keys=True).encode())


def ids_for(project):
    s = project.get('sourceEvidence', {}).get('screenplay')
    return {p['id'] for p in s['passages']} if s else set()


def check_ids(values, allowed, required=False):
    if not isinstance(values, list) or any(not isinstance(x, str) for x in values) or len(values) != len(set(values)):
        wf.fail('INVALID_REFERENCE_LIST')
    if (required and not values) or not set(values) <= allowed:
        wf.fail('SOURCE_REFERENCE_UNRESOLVED')


def require_snapshot(payload, ident):
    if payload.get('project') != ident:
        wf.fail('PAYLOAD_SNAPSHOT_MISMATCH')


def validate_truth(t, source_ids):
    wf.nonblank(t.get('id'), 160)
    wf.nonblank(t.get('text'), 4000)
    if t.get('category') not in CATEGORIES - {'adopted'}:
        wf.fail('ADOPTED_TRUTH_REQUIRES_ADOPTION_EVENT')
    if t.get('scope') not in {'source-observation', 'story-world', 'character-belief', 'editorial-judgment', 'production'}:
        wf.fail('INVALID_TRUTH_SCOPE')
    if t.get('category') == 'known' and t['scope'] not in {'source-observation', 'production'}:
        wf.fail('WORLD_FACT_REQUIRES_REVIEW_NOT_AUTOMATIC_CERTAINTY')
    if t.get('origin') not in {'supplied-source', 'interpretation', 'synthetic', 'unresolved'}:
        wf.fail('INVALID_TRUTH_ORIGIN')
    if t['category'] == 'known' and t['origin'] != 'supplied-source':
        wf.fail('KNOWN_REQUIRES_SUPPLIED_SOURCE')
    if t['category'] == 'proposed' and t['origin'] != 'synthetic':
        wf.fail('PROPOSAL_REQUIRES_SYNTHETIC_ORIGIN')
    if t['category'] == 'unknown' and t['origin'] != 'unresolved':
        wf.fail('UNKNOWN_REQUIRES_UNRESOLVED_ORIGIN')
    if t['category'] == 'inferred' and t['origin'] != 'interpretation':
        wf.fail('INFERENCE_REQUIRES_INTERPRETATION_ORIGIN')
    check_ids(t.get('passageIds', []), source_ids, t['category'] in {'known', 'inferred'})
    if t['origin'] == 'supplied-source' and any(x.startswith('synthetic-') for x in t.get('passageIds', [])):
        wf.fail('SYNTHETIC_SOURCE_CANNOT_BECOME_ORIGINAL_EVIDENCE')
    wf.nonblank(t.get('reason'), 4000)
    if t.get('independentlyVerified', False) is not False:
        wf.fail('INDEPENDENT_VERIFICATION_NOT_ESTABLISHED_BY_THIS_COMMAND')
    t['independentlyVerified'] = False
    t['createdAt'] = wf.stamp()
    t['originalCategory'] = t['category']
    t['relations'] = t.get('relations', [])
    if not isinstance(t['relations'], list):
        wf.fail('INVALID_TRUTH_RELATION')
    for r in t['relations']:
        if r.get('kind') not in {'supports', 'contradicts', 'depends-on'}:
            wf.fail('INVALID_TRUTH_RELATION')
        wf.nonblank(r.get('truthId'), 160)
        wf.nonblank(r.get('reason'), 2000)
    return t


def assessment(args):
    project, ident = wf.pinned(args)
    payload = wf.read_json(args.file)
    require_snapshot(payload, ident)
    source_ids = ids_for(project)
    if not source_ids:
        wf.fail('SCREENPLAY_REQUIRED_FOR_ASSESSMENT')
    scope_ids = payload.get('scopePassageIds', sorted(source_ids))
    check_ids(scope_ids, source_ids, True)
    source_ids = set(scope_ids)
    supporting = payload.get('supportingSource')
    if supporting is not None:
        import re
        wf.nonblank(supporting.get('fileName'), 500)
        if not re.fullmatch(r'[a-f0-9]{64}', supporting.get('sha256', '')):
            wf.fail('INVALID_SUPPORTING_SOURCE_HASH')
        wf.nonblank(supporting.get('comparisonNote'), 5000)
    m = model(project)
    new_truths = [validate_truth(copy.deepcopy(t), source_ids) for t in payload.get('truths', [])]
    known = {t['id']: t for t in m['truths']}
    for t in new_truths:
        if t['id'] in known:
            wf.fail('TRUTH_ID_ALREADY_EXISTS')
        known[t['id']] = t
    for t in new_truths:
        for r in t['relations']:
            if r['truthId'] not in known or r['truthId'] == t['id']:
                wf.fail('TRUTH_RELATION_UNRESOLVED')
    summary = payload.get('storySummary', {})
    for part in ('beginning', 'middle', 'ending'):
        entry = summary.get(part, {})
        wf.nonblank(entry.get('text'), 5000)
        check_ids(entry.get('passageIds', []), source_ids, True)
    findings = payload.get('findings', [])
    finding_ids = set()
    for f in findings:
        fid = wf.nonblank(f.get('id'), 160)
        if fid in finding_ids or f.get('classification') not in {'supported', 'deliberate-ambiguity', 'candidate-gap', 'opportunity'}:
            wf.fail('INVALID_FINDING')
        finding_ids.add(fid)
        wf.nonblank(f.get('claim'), 5000)
        wf.nonblank(f.get('reason'), 5000)
        check_ids(f.get('passageIds', []), source_ids, True)
        # Deliberate ambiguity is an editorial reading, not certified author intent.
        f['status'] = 'editorial-assessment-not-independently-proved'
    proposal_ids = {p['id'] for p in m['proposals']}
    proposed = []
    for p in payload.get('proposals', []):
        pid = wf.nonblank(p.get('id'), 160)
        if pid in proposal_ids:
            wf.fail('PROPOSAL_ID_ALREADY_EXISTS')
        proposal_ids.add(pid)
        for field in ('title', 'diagnosis', 'rationale'):
            wf.nonblank(p.get(field), 6000)
        if p.get('findingId') not in finding_ids:
            wf.fail('PROPOSAL_FINDING_UNRESOLVED')
        check_ids(p.get('passageIds', []), source_ids, True)
        check_ids(p.get('truthIds', []), set(known))
        learning = p.get('learning', {})
        for field in ('principle', 'explanation', 'studentQuestion'):
            wf.nonblank(learning.get(field), 6000)
        if not isinstance(p.get('impacts'), list) or not p['impacts']:
            wf.fail('PROPOSAL_IMPACT_REQUIRED')
        for impact in p['impacts']:
            wf.nonblank(impact.get('area'), 160)
            wf.nonblank(impact.get('reason'), 3000)
        if p.get('recommendation') not in {'insert', 'retain'}:
            wf.fail('INVALID_RECOMMENDATION')
        if p['recommendation'] == 'insert':
            change = p.get('change', {})
            if change.get('afterPassageId') not in source_ids:
                wf.fail('INSERT_ANCHOR_UNRESOLVED')
            wf.address(change.get('blockNumber'), change.get('miniBlockNumber'))
            fragments = change.get('passages', [])
            if not isinstance(fragments, list) or not fragments:
                wf.fail('SYNTHETIC_PASSAGES_REQUIRED')
            for f in fragments:
                if f.get('type') not in KINDS:
                    wf.fail('INVALID_PASSAGE_TYPE')
                wf.nonblank(f.get('text'), 780)
        elif p.get('change'):
            wf.fail('RETAIN_RECOMMENDATION_CANNOT_INSERT')
        p.update({'status': 'proposed', 'origin': 'synthetic' if p['recommendation'] == 'insert' else 'editorial',
                  'createdAt': wf.stamp(), 'baseProject': ident, 'sourceFingerprint': fingerprint(project)})
        proposed.append(p)
    m['truths'].extend(new_truths)
    m['proposals'].extend(proposed)
    record = {'id': 'assessment-' + str(len(m['assessments']) + 1), 'at': wf.stamp(), 'baseProject': ident,
              'sourceFingerprint': fingerprint(project), 'storySummary': summary, 'findings': findings,
              'scopePassageIds': scope_ids, 'supportingSource': supporting,
              'proposalIds': [p['id'] for p in proposed], 'truthIds': [t['id'] for t in new_truths],
              'semanticVerification': 'editorial-review-required'}
    m['assessments'].append(record)
    project['revision'] += 1
    project['updatedAt'] = wf.stamp()
    return wf.save_snapshot(args, project, {'assessment.json': json.dumps(record, ensure_ascii=False, indent=2),
                                          'proposals.json': json.dumps(proposed, ensure_ascii=False, indent=2)})


def decision(args):
    project, ident = wf.pinned(args)
    payload = wf.read_json(args.file)
    require_snapshot(payload, ident)
    m = model(project)
    proposal = next((p for p in m['proposals'] if p['id'] == args.proposal), None)
    if not proposal or proposal['status'] != 'proposed':
        wf.fail('PENDING_PROPOSAL_REQUIRED')
    authority = wf.nonblank(payload.get('authority'), 3000)
    reason = wf.nonblank(payload.get('reason'), 6000)
    action = 'adopted' if args.operation == 'adopt-proposal' else 'rejected'
    if action == 'adopted' and proposal['sourceFingerprint'] != fingerprint(project):
        wf.fail('SOURCE_CHANGED_REASSESS_PROPOSAL')
    inserted = []
    if action == 'adopted' and proposal['recommendation'] == 'insert':
        source = wf.source(project)
        change = proposal['change']
        passages = source['passages']
        idx = next(i for i, p in enumerate(passages) if p['id'] == change['afterPassageId'])
        base = passages[idx]
        if len(passages) + len(change['passages']) > wf.MAX_PASSAGES:
            wf.fail('SOURCE_EXCEEDS_CANONICAL_CAPACITY')
        for number, fragment in enumerate(change['passages'], 1):
            pid = 'synthetic-' + proposal['id'] + '-' + str(number)
            if len(pid) > 240 or pid in ids_for(project):
                wf.fail('SYNTHETIC_PASSAGE_ID_COLLISION')
            inserted.append({'id': pid, 'type': fragment['type'], 'text': wf.clean(fragment['text']),
                             'blockNumber': change['blockNumber'], 'miniBlockNumber': change['miniBlockNumber'],
                             'sceneNumber': base['sceneNumber'], 'sceneId': base['sceneId']})
        # Retain every original passage, original ID and original source document.
        source['passages'] = passages[:idx + 1] + inserted + passages[idx + 1:]
        source['storedPassageCount'] = len(source['passages'])
        source['totalPassageCount'] = len(source['passages'])
        source['sourceFormat'] = 'imported-source+adopted-synthetic-revision'
        source['analysisStatus'] = 'suggested'
        m['reviewRequired'].append({'proposalId': proposal['id'], 'atRevision': project['revision'] + 1,
                                   'blockNumber': change['blockNumber'], 'miniBlockNumber': change['miniBlockNumber'],
                                   'areas': ['source-allocation', 'continuity', 'shot-plan', 'images', 'runtime'],
                                   'reason': 'Adopted story addition changes the source. Existing media approval is not approval of this revision.'})
    event = {'id': 'decision-' + str(len(m['decisions']) + 1), 'proposalId': proposal['id'],
             'action': action, 'authority': authority, 'reason': reason, 'at': wf.stamp(),
             'atRevision': project['revision'] + 1, 'insertedPassageIds': [x['id'] for x in inserted],
             'authorityIndependentlyVerified': False}
    proposal['status'] = action
    proposal['decisionId'] = event['id']
    m['decisions'].append(event)
    if action == 'adopted':
        for tid in proposal.get('truthIds', []):
            t = next(t for t in m['truths'] if t['id'] == tid)
            if t['category'] == 'proposed':
                t['category'] = 'adopted'
                t['adoptionDecisionId'] = event['id']
                t['adoptedAtRevision'] = project['revision'] + 1
    project['revision'] += 1
    project['updatedAt'] = wf.stamp()
    return wf.save_snapshot(args, project)


def decimal(value, allow_zero=False):
    if isinstance(value, bool):
        wf.fail('INVALID_DURATION')
    try:
        result = Decimal(str(value))
    except InvalidOperation:
        wf.fail('INVALID_DURATION')
    if not result.is_finite() or result < 0 or (not allow_zero and result == 0) or result > Decimal('10000000'):
        wf.fail('INVALID_DURATION')
    return result


def number(d):
    return int(d) if d == d.to_integral_value() else float(d)


def runtime(args):
    project, ident = wf.pinned(args)
    payload = wf.read_json(args.file)
    require_snapshot(payload, ident)
    if payload.get('intendedFormat') not in {'short', 'feature', 'episode', 'other', 'undecided'}:
        wf.fail('INVALID_PROJECT_FORMAT')
    target = payload.get('targetRuntimeSeconds')
    if target is not None:
        target = decimal(target)
        wf.nonblank(payload.get('targetBasis'), 3000)
    fps = payload.get('framesPerSecond', 24)
    if type(fps) is not int or not 1 <= fps <= 120:
        wf.fail('INTEGER_PLANNING_FPS_REQUIRED')
    shots = payload.get('physicalShots', [])
    if not isinstance(shots, list):
        wf.fail('INVALID_PHYSICAL_SHOTS')
    seen, covered, total = set(), set(), Decimal(0)
    for shot in shots:
        sid = wf.nonblank(shot.get('id'), 160)
        if sid in seen:
            wf.fail('DUPLICATE_PHYSICAL_SHOT')
        seen.add(sid)
        duration = decimal(shot.get('durationSeconds'))
        total += duration
        refs = shot.get('slotRefs', [])
        if not isinstance(refs, list) or not refs:
            wf.fail('CANONICAL_SLOT_REFERENCE_REQUIRED')
        local = set()
        for ref in refs:
            valid = wf.address(ref.get('blockNumber'), ref.get('miniBlockNumber'), ref.get('shotNumber'))
            if ref != valid:
                wf.fail('INVALID_CANONICAL_SLOT')
            key = (valid['blockNumber'], valid['miniBlockNumber'], valid['shotNumber'])
            if key in covered or key in local:
                wf.fail('SLOT_ASSIGNED_TO_MULTIPLE_PHYSICAL_SHOTS')
            local.add(key)
        covered.update(local)
        wf.nonblank(shot.get('coverageReason'), 3000)
    frames = total * fps
    result = {'physicalShotCount': len(shots), 'plannedRuntimeSeconds': number(total),
              'targetRuntimeSeconds': number(target) if target is not None else None,
              'differenceFromTargetSeconds': number(total - target) if target is not None else None,
              'coveredCanonicalSlots': len(covered), 'totalCanonicalSlots': 2400,
              'unassignedCanonicalSlots': 2400 - len(covered), 'framesPerSecond': fps,
              'plannedFramesExact': str(frames), 'integerFrameCount': frames == frames.to_integral_value(),
              'nearestFrameCount': int(frames.to_integral_value(rounding=ROUND_HALF_UP)),
              'actualMediaRuntimeVerified': False, 'structuralCoverageProved': False,
              'note': 'Assigned planning addresses are not proof of dramatic completeness or rendered duration.'}
    payload.update({'status': 'production-plan-proposal', 'computed': result, 'at': wf.stamp(),
                    'sourceFingerprint': fingerprint(project)})
    m = model(project)
    if m['runtimePlan']:
        m.setdefault('runtimePlanHistory', []).append(m['runtimePlan'])
    m['runtimePlan'] = payload
    project['revision'] += 1
    project['updatedAt'] = wf.stamp()
    return wf.save_snapshot(args, project, {'runtime-plan.json': json.dumps(payload, ensure_ascii=False, indent=2)})


def feedback(args):
    project, ident = wf.pinned(args)
    payload = wf.read_json(args.file)
    require_snapshot(payload, ident)
    m = model(project)
    if payload.get('proposalId') not in {p['id'] for p in m['proposals']}:
        wf.fail('FEEDBACK_PROPOSAL_UNRESOLVED')
    for field in ('observation', 'evidence', 'lesson', 'nextExperiment'):
        wf.nonblank(payload.get(field), 6000)
    if payload.get('reportedBy') not in {'user', 'agent'}:
        wf.fail('FEEDBACK_ORIGIN_REQUIRED')
    payload.update({'id': 'feedback-' + str(len(m['feedback']) + 1), 'at': wf.stamp(),
                    'independentlyVerified': False, 'modelWeightsUpdated': False})
    m['feedback'].append(payload)
    project['revision'] += 1
    project['updatedAt'] = wf.stamp()
    return wf.save_snapshot(args, project)


# Optional, explicitly authorized continuity notes in the existing PPF ledger.
# This is a portable snapshot helper, NOT a live Studio write or a semantic model.
INTEGRITY_LANES = {'event': 'storyTimeline', 'audience': 'audienceTimeline',
                   'character': 'characterStates', 'thread': 'openThreads'}
INTEGRITY_LABELS = {'observed', 'claim', 'interpretation', 'planned', 'unknown'}
THREAD_STATES = {'open', 'advanced', 'paid-off', 'intentionally-unresolved', 'unknown'}


def integrity_scope(project, payload):
    block, mini = payload.get('blockNumber'), payload.get('miniBlockNumber')
    if type(block) is not int or not 1 <= block <= 24:
        wf.fail('INVALID_INTEGRITY_BLOCK')
    if mini is not None and (type(mini) is not int or not 1 <= mini <= 4):
        wf.fail('INVALID_INTEGRITY_MINIBLOCK')
    rows = wf.source(project)['passages']
    if len({p['id'] for p in rows}) != len(rows):
        wf.fail('DUPLICATE_SOURCE_PASSAGE')
    selected = {p['id']: (i, p) for i, p in enumerate(rows, 1)
                if p.get('blockNumber') == block and
                (mini is None or p.get('miniBlockNumber') == mini)}
    if not selected:
        wf.fail('EMPTY_INTEGRITY_SCOPE')
    return block, mini, selected


def integrity_records(project):
    # Read without creating or mutating a ledger.
    return project.get('assetRegistry', {}).get('extensions', {}).get('projectModel', {}).get('integrityCheckpoints', [])


def record_integrity(args):
    project, ident = wf.pinned(args)
    payload = wf.read_json(args.file)
    require_snapshot(payload, ident)
    allowed = {'project', 'blockNumber', 'miniBlockNumber', 'checkpointId', 'authority', 'reason', 'rows'}
    if not isinstance(payload, dict) or set(payload) - allowed:
        wf.fail('UNKNOWN_INTEGRITY_FIELD')
    block, mini, selected = integrity_scope(project, payload)
    cid = wf.nonblank(payload.get('checkpointId'), 160)
    if any(x['id'] == cid for x in integrity_records(project)):
        wf.fail('INTEGRITY_CHECKPOINT_ALREADY_EXISTS')
    authority = wf.nonblank(payload.get('authority'), 2000)
    reason = wf.nonblank(payload.get('reason'), 3000)
    rows = payload.get('rows')
    if not isinstance(rows, list) or not 1 <= len(rows) <= 64:
        wf.fail('INVALID_INTEGRITY_ROWS')
    normalized, seen = [], set()
    for row in rows:
        if not isinstance(row, dict) or set(row) - {'id', 'lane', 'subject', 'statement', 'basis', 'passageIds', 'storyTime', 'threadState'}:
            wf.fail('INVALID_INTEGRITY_ROW')
        rid = wf.nonblank(row.get('id'), 160)
        if rid in seen:
            wf.fail('DUPLICATE_INTEGRITY_ROW')
        seen.add(rid)
        lane, basis = row.get('lane'), row.get('basis')
        if lane not in INTEGRITY_LANES or basis not in INTEGRITY_LABELS:
            wf.fail('INVALID_INTEGRITY_LANE_OR_BASIS')
        subject = wf.nonblank(row.get('subject'), 160)
        statement = wf.nonblank(row.get('statement'), 1500)
        refs = row.get('passageIds', [])
        # All rows, even unknown/planning observations, need a scoped anchor.
        check_ids(refs, set(selected), True)
        # Spoken claims cannot be mechanically certified as story-world events.
        if lane == 'event' and basis == 'observed' and not any(selected[x][1].get('type') == 'action' for x in refs):
            wf.fail('OBSERVED_EVENT_REQUIRES_ACTION_EVIDENCE')
        story_time = row.get('storyTime')
        if story_time is not None:
            if lane != 'event':
                wf.fail('STORY_TIME_ONLY_FOR_EVENT_LANE')
            story_time = wf.nonblank(story_time, 240)
        thread_state = row.get('threadState')
        if lane == 'thread':
            if thread_state not in THREAD_STATES:
                wf.fail('INVALID_THREAD_STATE')
            if thread_state == 'paid-off' and basis not in {'observed','interpretation'}:
                wf.fail('PAYOFF_REQUIRES_EVIDENCE_NOT_PLAN_OR_CLAIM')
        elif thread_state is not None:
            wf.fail('THREAD_STATE_ONLY_FOR_THREAD_LANE')
        normalized.append({'id': rid, 'lane': lane, 'subject': subject, 'statement': statement,
                           'basis': basis, 'passageIds': refs, 'presentationPositions': sorted(selected[x][0] for x in refs),
                           'storyTime': story_time, 'threadState': thread_state,
                           'semanticTruthIndependentlyVerified': False})
    record = {'id': cid, 'version': 1, 'baseProject': ident, 'sourceFingerprint': fingerprint(project),
              'blockNumber': block, 'miniBlockNumber': mini, 'rows': normalized,
              'authority': authority, 'reason': reason, 'createdAt': wf.stamp(),
              'status': 'creator-authorized-note-not-semantic-proof'}
    m = model(project)
    m.setdefault('integrityCheckpoints', []).append(record)
    project['revision'] += 1
    project['updatedAt'] = wf.stamp()
    return wf.save_snapshot(args, project)


def integrity_context(args):
    project, ident = wf.pinned(args)
    payload = wf.read_json(args.file)
    require_snapshot(payload, ident)
    allowed = {'project', 'blockNumber', 'miniBlockNumber', 'checkpointIds', 'subjects'}
    if not isinstance(payload, dict) or set(payload) - allowed:
        wf.fail('UNKNOWN_INTEGRITY_FIELD')
    block, mini, selected = integrity_scope(project, payload)
    all_records = integrity_records(project)
    by_id = {x['id']: x for x in all_records}
    if len(by_id) != len(all_records):
        wf.fail('DUPLICATE_INTEGRITY_CHECKPOINT')
    requested = payload.get('checkpointIds', [])
    subjects = payload.get('subjects', [])
    check_ids(requested, set(by_id))
    if len(requested) > 24 or not isinstance(subjects, list) or len(subjects) > 24:
        wf.fail('INTEGRITY_CONTEXT_TOO_WIDE')
    if any(not isinstance(x,str) or not x.strip() or len(x)>160 for x in subjects) or len(set(subjects)) != len(subjects):
        wf.fail('INVALID_INTEGRITY_SUBJECT')
    if requested and not subjects:
        wf.fail('FOCUSED_SUBJECTS_REQUIRED_FOR_CARRY_FORWARD')
    current_fingerprint = fingerprint(project)
    start_position = min(x[0] for x in selected.values())
    lanes = {v: [] for v in INTEGRITY_LANES.values()}
    current_notes = {v: [] for v in INTEGRITY_LANES.values()}
    stale, future = [], []
    for cid in requested:
        cp = by_id[cid]
        if cp.get('baseProject', {}).get('id') != ident['id']:
            wf.fail('INTEGRITY_CHECKPOINT_PROJECT_MISMATCH')
        if cp.get('sourceFingerprint') != current_fingerprint:
            # No stale note content is emitted. Re-anchor explicitly after script changes.
            stale.append(cid)
            continue
        _, _, cp_scope = integrity_scope(project, cp)
        if not isinstance(cp.get('rows'), list) or len(cp['rows']) > 64:
            wf.fail('INVALID_INTEGRITY_ROWS')
        for row in cp['rows']:
            if row.get('subject') not in subjects:
                continue
            refs = row.get('passageIds', [])
            check_ids(refs, set(cp_scope), True)
            pos = sorted(cp_scope[x][0] for x in refs)
            if row.get('presentationPositions') != pos or row.get('lane') not in INTEGRITY_LANES or row.get('basis') not in INTEGRITY_LABELS:
                wf.fail('INTEGRITY_STORED_EVIDENCE_MISMATCH')
            # Re-project known fields only; do not trust caller-provided confirmation.
            projected = {'checkpointId': cid, **{k: row.get(k) for k in ('id','lane','subject','statement','basis','passageIds','storyTime','threadState')},
                         'presentationPositions': pos, 'semanticTruthIndependentlyVerified': False}
            if all(x in selected for x in refs):
                current_notes[INTEGRITY_LANES[row['lane']]].append(projected)
                continue
            # Never carry a later reveal backwards into an earlier selected block.
            if any(x >= start_position for x in pos):
                future.append({'checkpointId': cid, 'rowId': row['id']})
                continue
            lanes[INTEGRITY_LANES[row['lane']]].append(projected)
    # Keep screenplay presentation order separate from creator-supplied storyTime.
    # No fabricated chronological sort for unknown/inexact storyTime.
    for lane in [*lanes.values(), *current_notes.values()]:
        lane.sort(key=lambda r: (r['presentationPositions'][0], r['checkpointId'], r['id']))
    if sum(len(x) for x in [*lanes.values(), *current_notes.values()]) > 128:
        wf.fail('INTEGRITY_CONTEXT_TOO_WIDE')
    return {'status': 'observed', 'project': ident, 'mode': 'read-only-focused-resume',
            'sourceFingerprint': current_fingerprint, 'blockNumber': block, 'miniBlockNumber': mini,
            'selectedPassages': [{'presentationPosition': i, 'id': p['id'], 'sceneId': p.get('sceneId'),
                                  'type': p['type'], 'text': p['text']} for i,p in selected.values()],
            'selectedCheckpointIds': requested, 'subjects': subjects, **lanes, 'selectedScopeNotes': current_notes,
            'staleCheckpointIds': stale, 'futureRowsWithheld': len(future),
            'worldTruthDerivedAutomatically': False, 'audienceKnowledgeDerivedAutomatically': False,
            'projectMutated': False, 'note': 'Only selected scope and explicitly requested relevant current/earlier notes. StoryTime is a supplied label, presentationPositions follow exact source order. Claims/plans remain labelled; unknown outside scope is not failure. Stale notes need explicit re-review.'}


def inspect(args):
    project, ident = wf.pinned(args)
    m = model(project)
    contradictions = [{'truthId': t['id'], **r} for t in m['truths'] for r in t.get('relations', []) if r['kind'] == 'contradicts']
    return {'status': 'observed', 'project': ident, 'sourceFingerprint': fingerprint(project),
            'projectModel': m, 'declaredContradictions': contradictions,
            'runtimePlanMatchesCurrentSource': m['runtimePlan'] is None or m['runtimePlan']['sourceFingerprint'] == fingerprint(project),
            'contradictionsAutomaticallyDetected': False, 'sourceMutated': False,
            'mathematicsVerifiedBy': 'explicit computation', 'semanticTruthIndependentlyVerified': False}


def parser():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='operation', required=True)
    for name in ('assess', 'adopt-proposal', 'reject-proposal', 'runtime-plan', 'record-feedback', 'record-integrity-checkpoint', 'integrity-context', 'inspect'):
        s = sub.add_parser(name)
        s.add_argument('--project', required=True)
        s.add_argument('--project-id', required=True)
        s.add_argument('--revision', required=True, type=int)
        s.add_argument('--sha256', required=True)
        if name != 'inspect':
            s.add_argument('--file', required=True)
            if name != 'integrity-context':
                s.add_argument('--out', required=True)
        if name in {'adopt-proposal', 'reject-proposal'}:
            s.add_argument('--proposal', required=True)
    return p


if __name__ == '__main__':
    try:
        args = parser().parse_args()
        handler = {'assess': assessment, 'adopt-proposal': decision, 'reject-proposal': decision,
                   'runtime-plan': runtime, 'record-feedback': feedback, 'record-integrity-checkpoint': record_integrity,
                   'integrity-context': integrity_context, 'inspect': inspect}[args.operation]
        print(json.dumps(handler(args), ensure_ascii=False))
    except (ValueError, KeyError, TypeError, OSError) as e:
        print(json.dumps({'status': 'blocked', 'code': str(e)[:600], 'inputFileMutated': False}), file=sys.stderr)
        sys.exit(1)
