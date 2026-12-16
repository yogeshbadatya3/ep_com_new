// One instance per fixed public feed. Never share queries that depend on
// the visitor. Clear on settlement so a later render always gets fresh data.
export function createHomeNewsLoader(fetchPosts) {
  let pending;
  return async function loadNews(onHeroImage) {
    if (!pending) {
      // React associates a preload with the rendering request that calls it.
      // Share the URL, then let each render issue its own hint, including
      // renders that join while media and category details are still loading.
      let publishHero;
      const hero = new Promise((resolve) => {
        publishHero = resolve;
      });
      const posts = Promise.resolve()
        .then(() => fetchPosts(publishHero))
        .finally(() => {
          publishHero(null);
          pending = undefined;
        });
      pending = { hero, posts };
    }
    const { hero, posts } = pending;
    if (onHeroImage) {
      const src = await hero;
      if (src) onHeroImage(src);
    }
    return structuredClone(await posts);
  };
}
