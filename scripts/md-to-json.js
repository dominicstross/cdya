const fs = require('fs');
const path = require('path');

const mdPath = path.join(__dirname, '..', 'content.md');
const jsonPath = path.join(__dirname, '..', 'data', 'site.json');

if (!fs.existsSync(mdPath)) {
  console.error('Error: content.md not found in repo root.');
  process.exit(1);
}

const md = fs.readFileSync(mdPath, 'utf8');
const lines = md.split(/\r?\n/);

const data = {
  hero: {},
  about: {},
  pillars: [],
  formationTracks: [],
  contact: {}
};

let section = '';
let currentPillar = null;
let currentTrack = null;

const getKV = (line) => {
  const idx = line.indexOf(':');
  if (idx === -1) return null;
  return {
    key: line.slice(0, idx).trim().toLowerCase(),
    val: line.slice(idx + 1).trim()
  };
};

for (const raw of lines) {
  const line = raw.trim();
  if (!line) continue;

  if (line.startsWith('# ')) {
    data.hero.title = line.replace(/^#\s+/, '').trim();
    continue;
  }
  if (line.startsWith('## ')) {
    section = line.replace(/^##\s+/, '').trim().toUpperCase();
    currentPillar = null;
    currentTrack = null;
    continue;
  }
  if (line.startsWith('### ')) {
    const heading = line.replace(/^###\s+/, '').trim();
    if (section === 'PILLARS') {
      const match = heading.match(/^(\d+\.)\s*(.+)$/);
      currentPillar = {
        index: match ? match[1] : '',
        name: match ? match[2].trim() : heading,
        scriptureRef: '',
        quote: '',
        summary: '',
        detail: ''
      };
      data.pillars.push(currentPillar);
    } else if (section === 'FORMATION TRACKS') {
      currentTrack = {
        label: heading,
        heading: `${heading} Formation`,
        lead: '',
        pillar: '',
        image: '',
        caption: '',
        practices: []
      };
      data.formationTracks.push(currentTrack);
    }
    continue;
  }

  if (section === 'HERO') {
    const kv = getKV(line);
    if (!kv) continue;
    if (kv.key === 'subtitle') data.hero.subtitle = kv.val;
    if (kv.key === 'tagline') data.hero.tagline = kv.val;
    if (kv.key === 'meeting') data.hero.meeting = kv.val;
    if (kv.key === 'address') data.hero.address = kv.val;
    if (kv.key === 'launchnote') data.hero.launchNote = kv.val;
    if (kv.key === 'heroimage') data.hero.heroImage = kv.val;
  } else if (section === 'PURPOSE') {
    data.about.purpose = data.about.purpose ? `${data.about.purpose} ${line}` : line;
  } else if (section === 'MISSION') {
    data.about.mission = data.about.mission ? `${data.about.mission} ${line}` : line;
  } else if (section === 'PILLARS' && currentPillar) {
    const kv = getKV(line);
    if (!kv) continue;
    if (kv.key === 'scripture') currentPillar.scriptureRef = kv.val;
    if (kv.key === 'quote') currentPillar.quote = kv.val.replace(/^[“"]|[”"]$/g, '');
    if (kv.key === 'summary') currentPillar.summary = kv.val;
    if (kv.key === 'detail') currentPillar.detail = kv.val;
  } else if (section === 'FORMATION TRACKS' && currentTrack) {
    if (line.startsWith('- ')) {
      const item = line.replace(/^-\s+/, '');
      const parts = item.split('—').map((s) => s.trim());
      currentTrack.practices.push({
        title: parts[0] || '',
        detail: parts.slice(1).join(' — ') || ''
      });
    } else {
      const kv = getKV(line);
      if (!kv) continue;
      if (kv.key === 'heading') currentTrack.heading = kv.val;
      if (kv.key === 'lead') currentTrack.lead = kv.val;
      if (kv.key === 'pillar') currentTrack.pillar = kv.val;
      if (kv.key === 'image') currentTrack.image = kv.val;
      if (kv.key === 'caption') currentTrack.caption = kv.val;
    }
  } else if (section === 'CONTACT') {
    const kv = getKV(line);
    if (!kv) continue;
    if (kv.key === 'director') data.contact.directorName = kv.val;
    if (kv.key === 'role') data.contact.directorRole = kv.val;
    if (kv.key === 'email') data.contact.email = kv.val;
    if (kv.key === 'phone') data.contact.phone = kv.val;
    if (kv.key === 'instagram') data.contact.instagramHandle = kv.val;
    if (kv.key === 'instagramurl') data.contact.instagramUrl = kv.val;
  }
}

fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
console.log('Successfully converted content.md -> data/site.json');
