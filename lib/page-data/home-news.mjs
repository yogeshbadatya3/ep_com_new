// One instance per fixed public feed. Never share queries that depend on
// the visitor. Clear on settlement so a later render always gets fresh data.
export function createHomeNewsLoader(fetchPosts) {
  let pending;
  return async function loadNews() {
    if (!pending) {
      pending = Promise.resolve()
        .then(fetchPosts)
        .finally(() => {
          pending = undefined;
        });
    }
    return structuredClone(await pending);
  };
}
