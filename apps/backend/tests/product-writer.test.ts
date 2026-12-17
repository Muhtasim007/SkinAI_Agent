import { expect, test } from "bun:test";
import { AsyncLocalStorage } from "node:async_hooks";
import { withProductTurn } from "../src/services/product-writer";

test("same product runs FIFO after errors without inheriting the previous request", async () => {
  const context = new AsyncLocalStorage<number>();
  let active = 0;
  const started: number[] = [];
  const calls = Array.from({length:12}, (_,i) => context.run(i, () =>
    withProductTurn("key", async () => {
      expect(++active).toBe(1);
      started.push(i);
      await Bun.sleep(2);
      expect(context.getStore()).toBe(i);
      active--;
      if (i === 2) throw Error("rollback");
      return i;
    })));
  const results = await Promise.allSettled(calls);
  expect(results.filter(r=>r.status === "rejected")).toHaveLength(1);
  expect(results[2].status).toBe("rejected");
  expect(started).toEqual(Array.from({length:12},(_,i)=>i));
});

test("a full product lane refuses excess work and leaves other keys independent", async () => {
  let unlock!: () => void;
  const pause = new Promise<void>(resolve=>{unlock=resolve;});
  const jobs = Array.from({length:32},()=>withProductTurn("hot",()=>pause));
  try {
    await expect(withProductTurn("hot",async()=>1)).rejects.toThrow("busy");
    expect(await withProductTurn("other",async()=>2)).toBe(2);
  } finally {
    unlock();
    await Promise.all(jobs);
  }
  expect(await withProductTurn("hot",async()=>3)).toBe(3);
});

test("aggregate admission is bounded and capacity returns after failure", async () => {
  const jobs = Array.from({length:1024},(_,i)=>withProductTurn("p"+i,async()=>i));
  const extra = withProductTurn("extra",async()=>1);
  await expect(extra).rejects.toThrow("busy");
  await Promise.all(jobs);
  expect(await withProductTurn("extra",async()=>2)).toBe(2);
});
