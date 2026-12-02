// Reads public character pages from the WoW: Forever Armory.
// Each character page embeds its profession data as JSON in the HTML.

export const GUILD_URL = 'https://worldofwarcraft.blizzard.com/en-us/forever/us/armory/guild/thrall-dressed';
export const characterUrl = (slug) => `https://worldofwarcraft.blizzard.com/en-us/forever/us/armory/character/${slug}`;

// "arnu-ashvane" -> "Arnu Ashvane"
export const nameFromSlug = (slug) =>
  slug.split('-').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');

// "Arnu Ashvane" -> "arnu-ashvane"
export const slugFromName = (name) => String(name).trim().toLowerCase().replace(/\s+/g, '-');

// Pull the JSON value that follows "key": out of a big HTML string by matching braces.
function grabJson(html, key) {
  const i = html.indexOf(`"${key}":`);
  if (i < 0) return null;
  const j = html.indexOf(':', i) + 1;
  const open = html[j];
  if (open !== '{' && open !== '[') return null;
  let depth = 0, inStr = false, esc = false;
  for (let k = j; k < html.length; k++) {
    const ch = html[k];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(html.slice(j, k + 1)); } catch { return null; }
      }
    }
  }
  return null;
}

// Reads one character page. Returns {status, data} where data is
// {character, cls, level, race, spec, pvpRank, honorableKills, guild,
//  professions:[{profession, kind, skill, max}]} or null.
export async function readCharacter(slug) {
  const res = await fetch(characterUrl(slug), {
    signal: AbortSignal.timeout(8000),
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; GuildDashboard/1.0)',
      accept: 'text/html',
      'accept-language': 'en-US,en;q=0.9',
    },
  });
  if (res.status !== 200) return { status: res.status, data: null };
  const html = await res.text();
  const prof = grabJson(html, 'professions');
  if (!prof || (!prof.primaries && !prof.secondaries)) return { status: res.status, data: null };

  const lvl = html.match(/"level":(\d+),"name":"[^"]+","professions"/) || html.match(/"level":(\d+),"media"/);
  const cls = html.match(/"class":\{[^}]*?"name":"([^"]+)"/);
  const guild = grabJson(html, 'guild');
  const level = lvl ? Number(lvl[1]) : 0;
  const race = grabJson(html, 'race');
  // Armory tree names that differ from the usual spec name.
  const SPEC_NAMES = { 'Shadow Magic': 'Shadow' };
  // Spec = the active talent tree with the most points spent (Blizzard marks every tree with points as active).
  const specs = grabJson(html, 'specs');
  let spec = null;
  if (Array.isArray(specs)) {
    const pool = specs.filter((s) => s && s.active);
    for (const s of pool.length ? pool : specs) {
      if (s && s.name && (!spec || (Number(s.spentPoints) || 0) > (Number(spec.spentPoints) || 0))) spec = s;
    }
  }
  const pvp = grabJson(html, 'pvp') || {};

  const professions = [];
  for (const [kind, list] of [['Primary', prof.primaries], ['Secondary', prof.secondaries]]) {
    for (const p of list || []) {
      const t = p.tiers && p.tiers[0];
      if (!t || !(t.skillPoints > 1)) continue; // skill 1 = learned but never used
      professions.push({ profession: p.name, kind, skill: t.skillPoints, max: t.maxSkillPoints });
    }
  }
  return {
    status: res.status,
    data: {
      character: nameFromSlug(slug),
      cls: cls ? cls[1] : 'Unknown',
      level,
      race: race && race.name ? race.name : '',
      spec: spec ? (SPEC_NAMES[spec.name] || spec.name) : '',
      pvpRank: pvp.rank && Number.isFinite(pvp.rank.value) ? pvp.rank.value : 0,
      honorableKills: pvp.honorableKills && Number.isFinite(pvp.honorableKills.value) ? pvp.honorableKills.value : 0,
      guild: guild && typeof guild === 'object' ? { name: guild.name || '', slug: guild.slug || '' } : null,
      professions,
    },
  };
}

// Reads the character's "Player vs Player" page: games, wins and losses per battleground.
// Returns [] if they haven't played any, or null if the page couldn't be read.
export async function readPvp(slug) {
  const res = await fetch(`${characterUrl(slug)}/pvp/`, {
    signal: AbortSignal.timeout(8000),
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; GuildDashboard/1.0)',
      accept: 'text/html',
      'accept-language': 'en-US,en;q=0.9',
    },
  });
  if (res.status !== 200) return null;
  const html = await res.text();
  if (!html.includes('"pvp":')) return null;
  const pvp = grabJson(html, 'pvp') || {};
  return (Array.isArray(pvp.battlegrounds) ? pvp.battlegrounds : []).map((b) => ({
    name: String(b.name || 'Battleground'),
    games: Number(b.games) || 0,
    wins: Number(b.winCount) || 0,
    losses: Number(b.lossCount) || 0,
  }));
}

// Adds battleground totals to a character, keeping the previous ones if the PvP page couldn't be read.
export function withPvp(c, battlegrounds, previous) {
  const bgs = battlegrounds || (previous && previous.battlegrounds) || [];
  return { ...c, battlegrounds: bgs, games: bgs.reduce((n, b) => n + b.games, 0), wins: bgs.reduce((n, b) => n + b.wins, 0) };
}

// One row of general character info for the Members table and PvP leaderboard.
export function characterRow(c, updated) {
  return {
    character: c.character, cls: c.cls, level: c.level, race: c.race, spec: c.spec,
    pvpRank: c.pvpRank, honorableKills: c.honorableKills,
    games: c.games || 0, wins: c.wins || 0, battlegrounds: c.battlegrounds || [], updated,
  };
}

// Returns the character's data, or null if the page isn't readable.
export async function fetchCharacter(slug) {
  return (await readCharacter(slug)).data;
}

// Run fn over items with limited concurrency, politely.
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      try { out[i] = await fn(items[i], i); } catch { out[i] = null; }
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
