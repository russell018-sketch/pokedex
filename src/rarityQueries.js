export function rarityQueryPlans(groups) {
  return groups.map((group) => ({
    key: group.key,
    title: group.title,
    rarities: group.rarities,
    filter: `eq:${group.rarities.map(encodeURIComponent).join('|')}`,
    label: group.rarities.length === 1 ? group.rarities[0] : group.title,
  }))
}
