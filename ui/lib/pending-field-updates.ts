type PendingUpdate = {
  timer: ReturnType<typeof setTimeout>
  run: () => Promise<unknown>
}

const pending = new Map<string, PendingUpdate>()
const running = new Map<string, Set<Promise<unknown>>>()
const lastByField = new Map<string, Promise<unknown>>()

function start(formId: string, key: string) {
  const update = pending.get(key)
  if (!update) return
  clearTimeout(update.timer)
  pending.delete(key)
  const tasks = running.get(formId) ?? new Set<Promise<unknown>>()
  running.set(formId, tasks)
  const previous = lastByField.get(key)
  const task = previous
    ? previous.catch(() => undefined).then(update.run)
    : update.run()
  lastByField.set(key, task)
  tasks.add(task)
  const complete = () => {
    tasks.delete(task)
    if (lastByField.get(key) === task) lastByField.delete(key)
    if (!tasks.size) running.delete(formId)
  }
  void task.then(complete, complete)
}

export function scheduleFieldUpdate(
  formId: string,
  fieldId: string,
  run: () => Promise<unknown>
) {
  const key = JSON.stringify([formId, fieldId])
  const previous = pending.get(key)
  if (previous) clearTimeout(previous.timer)
  pending.set(key, { run, timer: setTimeout(() => start(formId, key), 500) })
}

export async function flushFieldUpdates(formId: string) {
  for (const key of pending.keys()) {
    if (JSON.parse(key)[0] === formId) start(formId, key)
  }
  await Promise.all(running.get(formId) ?? [])
}
