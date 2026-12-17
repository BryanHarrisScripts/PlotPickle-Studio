"""Stage Lesson 100 in an existing Studio worker checkout; never deploy."""
import argparse
import json
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[1] / "skills/plotpickle-creative/data/learn/visual-storytelling.json"
LESSON_ID = "stage-the-shot-check-the-clip"
IMPORT = "import dialoguePracticeLesson from './learn-dialogue-practice.mjs';"
NEW_IMPORT = "import stageTheShotLesson from './learn-stage-the-shot.mjs';"
ADDITIONS = "const LEARN_ADDITIONS = { structure: capstoneLesson, dialogue: dialoguePracticeLesson };"
NEW_ADDITIONS = ADDITIONS.replace(" };", ", 'visual-storytelling': stageTheShotLesson };")

def stage(worker):
    topic = json.loads(SOURCE.read_text(encoding="utf-8"))
    lesson, = [row for row in topic["lessons"] if row["id"] == LESSON_ID]
    if lesson["number"] != 100:
        raise ValueError("Lesson number changed")
    source = worker.read_text(encoding="utf-8")
    target = worker.with_name("learn-stage-the-shot.mjs")
    module = "export default " + json.dumps(lesson, ensure_ascii=False, indent=2) + ";\n"
    if source.count(NEW_IMPORT) == source.count(NEW_ADDITIONS) == 1:
        if target.read_text(encoding="utf-8") != module:
            raise ValueError("Existing hosted lesson is not byte-identical")
        return
    if source.count(IMPORT) != 1 or source.count(ADDITIONS) != 1 or NEW_IMPORT in source or target.exists():
        raise ValueError("Studio worker or existing lesson changed; review checkout before staging")
    target.write_text(module, encoding="utf-8")
    worker.write_text(source.replace(IMPORT, IMPORT + "\n" + NEW_IMPORT).replace(ADDITIONS, NEW_ADDITIONS), encoding="utf-8")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("studio_worker", type=Path)
    args = parser.parse_args()
    stage(args.studio_worker)
    print("Staged canonical Lesson 100 in the existing Visual Storytelling topic (no deployment).")
