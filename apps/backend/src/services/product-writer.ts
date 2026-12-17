import { AppError } from "./errors";

// Process-local scheduling only. MongoDB still arbitrates other processes and
// catalog writers. Never carry a snapshot or an authorization across this wait.
type Lane = { tail: Promise<void>; size: number };
const lanes = new Map<string, Lane>();
let admitted = 0;

export async function withProductTurn<T>(key: string, write: () => Promise<T>): Promise<T> {
  const lane = lanes.get(key) ?? { tail: Promise.resolve(), size: 0 };
  if (lane.size >= 32 || admitted >= 1024) {
    throw new AppError("release_busy", "Cart approval busy. Retry the same action ID.", 503);
  }
  const previous = lane.tail;
  let done!: () => void;
  lane.tail = new Promise<void>(resolve => { done = resolve; });
  lane.size++;
  admitted++;
  lanes.set(key, lane);
  await previous;
  try {
    return await write();
  } finally {
    admitted--;
    if (--lane.size === 0) lanes.delete(key);
    done();
  }
}
