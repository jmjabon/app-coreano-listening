export async function fetchManifest() {
  const response = await fetch(`./data/manifest.json?t=${Date.now()}`, {
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`No se pudo cargar data/manifest.json (HTTP ${response.status})`);
  }

  return response.json();
}

export async function loadAllData() {
  const manifest = await fetchManifest();
  const version = encodeURIComponent(manifest.appVersion || Date.now());
  const categories = manifest.categories || [];

  const categoryPromises = categories.map(async (cat) => {
    try {
      const res = await fetch(`./${cat.file}?v=${version}`, {
        cache: 'no-store'
      });
      if (!res.ok) return [];
      const items = await res.json();
      if (!Array.isArray(items)) return [];

      return items.map((item) => ({
        ...item,
        categoryId: cat.id,
        category: item.category || cat.name
      }));
    } catch (_) {
      // Si el JSON de la categoría aún no existe, continúa sin bloquear el catálogo
      return [];
    }
  });

  const results = await Promise.all(categoryPromises);
  const conversations = results.flat();

  return { manifest, conversations };
}