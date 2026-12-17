"""Rerun the four pinned GPT-4o archived defense grids with the S2 adapter."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import sys
from replay import dojo
from common import check_archive, write_rows
import expanded

if __name__ == "__main__":
    check_archive(dojo.SOURCE, "dojo")
    items = [x for x in expanded.select() if x[0] in expanded.DEFENSES]
    assert len(items) == 4*726
    with ProcessPoolExecutor(max_workers=2, initializer=expanded.initialize) as pool:
        write_rows(Path(sys.argv[1])/"defenses.jsonl", pool.map(expanded.execute, items, chunksize=12))
    print(len(items), "defense rows")
