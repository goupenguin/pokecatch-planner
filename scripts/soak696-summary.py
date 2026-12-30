"""Read a single, complete soak696-real run without merging partial sessions."""
import argparse
import datetime as dt
import json
import pathlib
import sqlite3


def hourly(db, run):
    records = {}
    for arm, version, step, wall, mode, raw in db.execute(
        "SELECT arm,version,step,wall,mode,metrics FROM samples WHERE run=? ORDER BY arm,step",
        (run,),
    ):
        rows = records.setdefault(arm, [])
        m = json.loads(raw)
        if (step != len(rows) or mode != ("start" if not step else "idle" if (step-1) % 12 < 6 else "xp")
                or m["late"] or not m["visible"] or m["screen"] != "team"
                or (step % 12 == 0 and not m["collect"])):
            raise ValueError(f"invalid sample {arm} at step {step}")
        if rows and (version != rows[0]["version"] or not 295000 <= wall-rows[-1]["wall"] <= 305000
                     or m["saves"]-rows[-1]["saves"] != (120 if mode == "xp" else 0)):
            raise ValueError(f"changed version, interval or save count at {arm} step {step}")
        rows.append(dict(m, version=version, wall=wall, mode=mode))
    if (set(records) != {"off", "base", "candidate"} or {len(v) for v in records.values()} != {97}
            or len({m["box"] for rows in records.values() for m in rows}) != 1):
        raise ValueError("expected three matching 8-hour runs, each with 97 five-minute samples")

    def compare(a, b):
        return {**{k: round(b[k]-a[k], 6) for k in
                   ("TaskDuration", "ScriptDuration", "long", "saves", "interval", "timeout", "frame")},
                "heapMiB": round(b["JSHeapUsedSize"]/1048576, 2),
                **{k: b[k] for k in ("Nodes", "JSEventListeners", "workers")}}

    def local(ms):
        return dt.datetime.fromtimestamp(ms/1000, dt.timezone(dt.timedelta(hours=8))).isoformat(timespec="seconds")

    for arm, rows in records.items():
        yield dict(arm=arm, version="off" if arm == "off" else rows[0]["version"], box=rows[0]["box"],
                   start=local(rows[0]["wall"]), end=local(rows[-1]["wall"]), total=compare(rows[0], rows[-1]),
                   hourly=[compare(rows[i-12], rows[i]) for i in range(12, 97, 12)],
                   byMode={mode: {key: round(sum(b[key]-a[key] for a, b in zip(rows, rows[1:]) if b["mode"] == mode), 6)
                                  for key in ("TaskDuration", "ScriptDuration")} for mode in ("idle", "xp")})


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("run", type=int)
    cli.add_argument("--db", type=pathlib.Path, default=pathlib.Path("dist/soak696.sqlite"))
    args = cli.parse_args()
    with sqlite3.connect(args.db.resolve().as_uri()+"?mode=ro", uri=True) as connection:
        print(json.dumps(list(hourly(connection, args.run)), ensure_ascii=False))
