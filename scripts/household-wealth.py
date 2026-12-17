"""python3 scripts/household-wealth.py /path/to/pu2025_csv.zip
Census 2025 SIPP public data, https://www.census.gov/data/datasets/2025/demo/sipp/2025-data.html
Use December observations for householders at interview. Report only aggregate data.
"""
import sys
from collections import defaultdict
from statistics import mean
from zipfile import ZipFile

fields = "MONTHCODE ERELRPE WPFINWGT THNETWORTH THEQ_HOME SSUID ERESIDENCEID".split()
households = defaultdict(list)
total = above = 0
with ZipFile(sys.argv[1]) as archive, archive.open("pu2025.csv") as source:
    headers = source.readline().decode().strip().split("|")
    indices = [headers.index(field) for field in fields]
    for line in source:
        row = line.split(b"|", max(indices) + 1)
        if row[indices[0]] != b"12":
            continue
        _, _, weight, net, equity, unit, address = [row[i].strip() for i in indices]
        households[unit, address].append(
            (row[indices[1]] in (b"1", b"2"), float(weight), float(net), float(equity))
        )

# One observation per December residence. Follow Census weighting guidance
# for households with multiple or no reference persons. Drop conflicting values.
excluded = 0
for members in households.values():
    if len({person[2:] for person in members}) != 1:
        excluded += 1
        continue
    heads = [person for person in members if person[0]]
    weight = heads[0][1] if len(heads) == 1 else mean(person[1] for person in members)
    _, _, net, equity = members[0]
    total += weight
    if net - equity >= 1_000_000:
        above += weight
assert len(households) - excluded == 13893 and excluded == 39
assert round(100 * above / total) == 13
print(f"Weighted share of households with at least $1M excluding home equity: {above / total:.2%}")
