// This module is shared by the browser and the validation tests.
const fields = ['GitHub', 'Stars', 'Category', 'Tech', 'License', 'Description', 'Assessment', 'Source'];

export function safeUrl(value) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function applyMetadata(projects, metadata = {}) {
  return projects.map(project => {
    const avatar = safeUrl(String(metadata[project.id]?.avatar || ''));
    if (!avatar || new URL(avatar).hostname !== 'avatars.githubusercontent.com') return project;
    return {...project, avatar};
  });
}

export function parseProjects(text) {
  const entries = [];
  const errors = [];
  const records = [];
  let current;
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const title = line.match(/^\s*(\d+)\.\s+(.+?)\s*$/);
    if (title) {
      current = { number: Number(title[1]), name: title[2], fields: {} };
      records.push(current);
      continue;
    }
    const field = line.match(/^\s*(GitHub|Stars|Category|Tech|License|Description|Assessment|Source)\s*:\s*(.*)$/i);
    if (field && current) {
      const key = fields.find(f => f.toLowerCase() === field[1].toLowerCase());
      if (current.fields[key]) errors.push(`${current.name}: duplicate ${key}.`);
      current.fields[key] = field[2].trim();
    } else if (line.trim() && current) {
      errors.push(`${current.name}: unrecognized line: ${line.trim()}`);
    } else if (line.trim()) {
      errors.push(`Unexpected line before first project: ${line.trim()}`);
    }
  }
  const slugs = new Set();
  for (const record of records) {
    const f = record.fields;
    const missing = fields.filter(name => !f[name]);
    if (missing.length) {
      errors.push(`${record.name}: missing ${missing.join(', ')}.`);
      continue;
    }
    const url = safeUrl(f.GitHub);
    const match = url && new URL(url).pathname.match(/^\/([\w.-]+)\/([\w.-]+)\/?$/);
    if (!match || new URL(url).hostname !== 'github.com') {
      errors.push(`${record.name}: invalid GitHub repository URL.`);
      continue;
    }
    const metrics = f.Stars.match(/^([\d,]+)\s*\|\s*(Active contributors\s*\(12 months\)|Contributors)\s*:\s*([\d,]+)(?:\s*\(([^)]+)\))?$/i);
    if (!metrics) {
      errors.push(`${record.name}: invalid Stars or contributor format.`);
      continue;
    }
    const stars = Number(metrics[1].replaceAll(',', ''));
    const contributors = Number(metrics[3].replaceAll(',', ''));
    if (!Number.isSafeInteger(stars) || !Number.isSafeInteger(contributors) || stars < 0 || contributors < 0) {
      errors.push(`${record.name}: metrics must be nonnegative integers.`);
      continue;
    }
    const slug = match.slice(1).join('/');
    if (slugs.has(slug.toLowerCase())) {
      errors.push(`${record.name}: duplicate repository ${slug}.`);
      continue;
    }
    slugs.add(slug.toLowerCase());
    const sources = f.Source.split(/\s*;\s*/).map(safeUrl).filter(Boolean);
    if (!sources.length) errors.push(`${record.name}: missing valid HTTPS source.`);
    entries.push({
      id: slug.toLowerCase(),
      name: record.name,
      github: `https://github.com/${slug}`,
      slug, stars, contributors,
      scope: metrics[2].toLowerCase().startsWith('active') ? 'active' : 'lifetime',
      verification: metrics[4] || 'Source-reported',
      category: f.Category,
      tech: f.Tech.split(',').map(s => s.trim()).filter(Boolean),
      license: f.License,
      description: f.Description,
      assessment: f.Assessment,
      sources,
    });
  }
  if (!records.length) errors.push('No numbered project entries found.');
  return { projects: entries, errors };
}

export function selectProjects(projects, { query = '', scope = 'all', category = '', sort = 'recommended', language = '' } = {}) {
  const keywords = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = projects.filter(p => {
    const text = [p.name, p.slug, p.category, p.tech.join(' '), p.license, p.description].join(' ').toLowerCase();
    return (scope === 'all' || (p.scope === scope && p.contributors < 10)) &&
      (!category || p.category === category) &&
      (!language || p.tech.includes(language)) &&
      keywords.every(word => text.includes(word));
  });
  if (sort === 'stars') visible.sort((a, b) => b.stars - a.stars);
  if (sort === 'contributors') visible.sort((a, b) => a.contributors - b.contributors || b.stars - a.stars);
  if (sort === 'name') visible.sort((a, b) => a.name.localeCompare(b.name));
  return visible;
}
