// Suggestions resolve to the marketplace's existing category keys, never guessed listings.
const aliases = {
  'hair-stylist': 'salon salons chair chairs hair hairdresser hairstylist styling hair stylist',
  barber: 'barber barbers barbershop chair',
  'makeup-artist': 'makeup make up beautician beauty space',
  'nail-technician': 'nails nail technician tech manicure pedicure station',
  cosmetics: 'beauty room beautician cosmetics facial treatment',
  aesthetics: 'aesthetics aesthetic cosmetic treatment clinic',
  'tattoo-and-piercing': 'tattoo tattoos piercing',
  'therapy-room': 'therapy therapist counselling counseling consultation talking treatment',
  'massage-room': 'massage masseuse treatment',
  'clinical-room': 'clinical clinic medical consulting treatment',
  fitness: 'fitness gym workout personal training studio',
  'yoga-studio': 'yoga pilates studio',
  'dance-studio': 'dance dancing ballet studio',
  'sports-hall': 'sports sport hall',
  'outdoor-sport-space': 'outdoor sports sport pitch training',
  'activity-room': 'activity workshop',
  photography: 'photography photographer photoshoot photo shoot studio content creation',
  'location-shoot': 'film filming video shoot production location',
  'outdoor-site': 'outdoor shoot garden location',
  'desk-space': 'desk desks coworking co working hotdesk hot desk',
  'office-space': 'office offices workspace work space',
  'meeting-room-space': 'meeting meetings team boardroom',
  'conference-room': 'conference seminar presentation',
  classroom: 'classroom teaching training',
  'music-studio': 'music studio practice',
  'recording-studio': 'recording audio podcast studio sound',
  'gallery-space': 'gallery exhibition',
  'art-studio': 'art artist painting studio craft',
  'rehearsal-space': 'rehearsal band theatre practice',
  'drama-studio': 'drama acting studio',
  'theatre-space': 'theatre theater performance',
  'music-venue': 'music event concert venue',
  'private-event-space': 'event party birthday launch wedding venue',
  'sports-venue': 'sports venue',
  'conference-exhibition': 'conference exhibition venue',
  'outdoor-events': 'outdoor event party garden',
  'private-dining': 'private dining dinner restaurant',
  'kitchen-space': 'kitchen cooking baking chef food',
  'pop-up-space': 'pop up popup retail shop showroom',
};
const friendlyLabels = {
  'hair-stylist': 'Salon chairs',
  barber: 'Barber chairs',
  'makeup-artist': 'Beauty spaces',
  'nail-technician': 'Nail stations',
  cosmetics: 'Beauty rooms',
  aesthetics: 'Aesthetics spaces',
  'tattoo-and-piercing': 'Tattoo & piercing spaces',
  'therapy-room': 'Therapy rooms',
  'massage-room': 'Massage rooms',
  'clinical-room': 'Clinical rooms',
  fitness: 'Fitness studios',
  'yoga-studio': 'Yoga studios',
  'dance-studio': 'Dance studios',
  photography: 'Photography studios',
  'music-studio': 'Music studios',
  'recording-studio': 'Recording studios',
  'art-studio': 'Art studios',
  'drama-studio': 'Drama studios',
  'meeting-room-space': 'Meeting rooms',
};
export const normaliseWhatQuery = value =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const categoryGroups = filters =>
  filters
    .filter(f => f.config && f.config.isCategory)
    .map(f => ({
      key: f.id,
      label: f.label,
      options: f.config.options.map(o => ({
        key: o.key,
        label: friendlyLabels[o.key] || o.label,
        group: f.label,
        aliases: aliases[o.key] || '',
      })),
    }));
export const categoryKeys = value =>
  typeof value === 'string'
    ? value
        .replace(/^has_(any|all):/, '')
        .split(',')
        .filter(Boolean)
    : [];
export const whatSelectionFromParams = params => ({
  categoryKeys: categoryKeys(params.pub_category),
  keywords: params.keywords || '',
  searchMode: String(params.pub_category || '').startsWith('has_all:') ? 'has_all' : 'has_any',
});
export const whatSelectionLabel = (value = {}, groups) => {
  const keys = value.categoryKeys || [];
  const all = groups.reduce((a, g) => a.concat(g.options), []);
  const group = groups.find(
    g =>
      keys.length && g.options.length === keys.length && g.options.every(o => keys.includes(o.key))
  );
  const category = group
    ? group.label
    : keys.map(k => (all.find(o => o.key === k) || { label: k }).label).join(', ');
  return [category, value.keywords && (category ? `Text: ${value.keywords}` : value.keywords)]
    .filter(Boolean)
    .join(' · ');
};
export const whatSuggestions = (query, groups) => {
  const q = normaliseWhatQuery(query);
  if (!q) return [];
  const words = q.split(' ');
  const choices = groups.reduce((a, g) => a.concat(g.options), []);
  const ranked = choices
    .map(option => {
      const label = normaliseWhatQuery(option.label);
      const tokens = normaliseWhatQuery(option.aliases).split(' ');
      const score =
        label === q
          ? 100
          : label.startsWith(q)
          ? 80
          : label.includes(q)
          ? 65
          : words.every(word => tokens.some(token => token.startsWith(word)))
          ? 45
          : 0;
      return { ...option, score };
    })
    .filter(o => o.score)
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
  return groups
    .filter(g => normaliseWhatQuery(g.label).includes(q))
    .map(g => ({
      key: `group:${g.key}`,
      label: g.label,
      categoryKeys: g.options.map(o => o.key),
      group: 'All Patch types in this category',
    }))
    .concat(ranked);
};
export const whatSearchError = value =>
  value && value.query && value.query.trim()
    ? 'Choose a category from the suggestions, or select listing text search.'
    : null;
export const applyWhatSelection = (params, value = {}) => {
  const next = { ...params };
  delete next.pub_category;
  delete next.keywords;
  if (value.categoryKeys && value.categoryKeys.length) {
    next.pub_category = `${value.searchMode === 'has_all' ? 'has_all' : 'has_any'}:${Array.from(
      new Set(value.categoryKeys)
    ).join(',')}`;
  }
  if (value.keywords && value.keywords.trim()) next.keywords = value.keywords.trim();
  return next;
};
