"""Exact PlotPickle v0.5 arithmetic for six evidence-backed grades in rubric order."""
from decimal import Decimal, InvalidOperation
import json
import sys

WEIGHTS = dict(zip(("Character development", "Plot construction", "Dialogue",
                    "Originality", "Emotional engagement", "Theme"), (20,30,15,10,15,10)))
BANDS = ("DEVELOPING", "MIXED READ", "SOLID PICK", "STRONG PICK", "STANDOUT")

def score(grades):
    if len(grades) != 6:
        raise ValueError("Six grades required in rubric order")
    rows = []
    total = 0
    for (name, weight), value in zip(WEIGHTS.items(), grades):
        grade = Decimal(str(value))
        if not grade.is_finite() or grade not in [Decimal(i)/2 for i in range(2,21)]:
            raise ValueError(name + " requires a grade from 1 to 10 in half steps")
        units = int(grade * 2) * weight
        total += units
        rows.append([name, str(grade), weight, f"{Decimal(units)/200:.3f}"])
    band = BANDS[sum(total > cutoff for cutoff in (1585,1660,1715,1765))]
    return dict(headline=f"{(total+10)//20}/100 · {band}", exact=f"{Decimal(total)/200:.3f}",
                band=band, rows=rows, prompt="Ask “Show rubric” to see how your screenplay was assessed.")

if __name__ == "__main__":
    try:
        print(json.dumps(score(sys.argv[1:]), ensure_ascii=False))
    except (ValueError, InvalidOperation) as error:
        sys.exit("Not Rated — " + (str(error) if isinstance(error, ValueError) else "Invalid grade"))
