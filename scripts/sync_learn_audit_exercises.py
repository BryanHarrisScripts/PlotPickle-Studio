"""Stage canonical LEARN exercise sections in an existing hosted Studio worker.

This writes a local worker file only. It does not build, deploy, or change a Site.
Run from the candidate Studio repo with the existing hosted worker path.
"""
import argparse
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "skills/plotpickle-creative/data/learn"
TARGETS = {
    ("structure", "24b-dynamic-scenes"): "Studio exercise: Audit one saved Story Map Block",
    ("character", "characters-choice-proof"): "Studio exercise: Trace a goal and a turning point",
    ("audience-psychology", "audience-information-gap"): "Studio exercise: Track what the audience learns, and when",
}
ANCHOR = "const CURRICULUM_TOPICS = [...CURRICULUM.topics, screenplayStudy, evolutionOfStorytelling, audiencePsychology];"
START = "// SYNCED STUDIO LEARN AUDIT EXERCISES START"
END = "// SYNCED STUDIO LEARN AUDIT EXERCISES END"


def sections():
    output = {}
    for (topic, lesson_id), heading in TARGETS.items():
        book = json.loads((DATA / f"{topic}.json").read_text(encoding="utf-8"))
        lesson = next(row for row in book["lessons"] if row["id"] == lesson_id)
        matches = [section for section in lesson["sections"] if section["heading"] == heading]
        if len(matches) != 1:
            raise ValueError(f"Canonical exercise missing or repeated: {heading}")
        output[f"{topic}/{lesson_id}"] = matches[0]
    return output


def sync(source):
    payload = json.dumps(sections(), ensure_ascii=False, separators=(",", ":"))
    region = (START + "\nconst STUDIO_LEARN_EXERCISES = " + payload + ";\n"
              "const CURRICULUM_TOPICS = [...CURRICULUM.topics, screenplayStudy, evolutionOfStorytelling, audiencePsychology].map(topic => ({\n"
              "  ...topic, lessons: topic.lessons.map(lesson => {\n"
              "    const section = STUDIO_LEARN_EXERCISES[topic.topic.id + '/' + lesson.id];\n"
              "    return section ? {...lesson, sections: [...lesson.sections.filter(row => row.heading !== section.heading), section]} : lesson;\n"
              "  }),\n}));\n" + END)
    if START in source or END in source:
        if source.count(START) != 1 or source.count(END) != 1 or source.index(START) >= source.index(END):
            raise ValueError("Invalid hosted exercise region")
        a, b = source.index(START), source.index(END) + len(END)
        return source[:a] + region + source[b:]
    if source.count(ANCHOR) != 1:
        raise ValueError("Hosted curriculum declaration changed; review it before applying")
    return source.replace(ANCHOR, region, 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("studio_worker", type=Path)
    worker = parser.parse_args().studio_worker
    old = worker.read_text(encoding="utf-8")
    new = sync(old)
    if new != old:
        worker.write_text(new, encoding="utf-8")
    print(f"Verified {len(TARGETS)} canonical exercise sections for the local hosted worker")


if __name__ == "__main__":
    main()
