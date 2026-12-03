(function (global) {
  'use strict';

  const CHARACTER_TYPES = [
    { id: 'hero', label: 'Human / Hero' },
    { id: 'robot', label: 'Robot / AI Bot' },
    { id: 'wizard', label: 'Wizard / Mage' },
    { id: 'astronaut', label: 'Astronaut' },
    { id: 'cat', label: 'Cat Mascot' },
    { id: 'ninja', label: 'Ninja' },
    { id: 'alien', label: 'Alien' },
    { id: 'chef', label: 'Chef / Creator' }
  ];

  const ACTIONS = [
    { id: 'wave', label: 'Wave Hello' },
    { id: 'talk', label: 'Talk / Explain' },
    { id: 'walk', label: 'Walk' },
    { id: 'run', label: 'Run Fast' },
    { id: 'jump', label: 'Jump' },
    { id: 'dance', label: 'Dance' },
    { id: 'celebrate', label: 'Celebrate + Confetti' },
    { id: 'think', label: 'Think / Idea' },
    { id: 'code', label: 'Code / Laptop' },
    { id: 'magic', label: 'Cast Magic' },
    { id: 'fly', label: 'Fly / Hover' },
    { id: 'sleep', label: 'Sleep / Zzz' },
    { id: 'sad', label: 'Sad / Slump' },
    { id: 'idle', label: 'Idle / Breathe' }
  ];

  const EMOTIONS = [
    { id: 'happy', label: 'Happy' },
    { id: 'excited', label: 'Excited' },
    { id: 'curious', label: 'Curious' },
    { id: 'cool', label: 'Cool (Shades)' },
    { id: 'love', label: 'Love / Hearts' },
    { id: 'surprised', label: 'Surprised' },
    { id: 'focused', label: 'Focused' },
    { id: 'sad', label: 'Sad' }
  ];

  const ENVIRONMENTS = [
    { id: 'aurora', label: 'Aurora Night' },
    { id: 'city', label: 'Futuristic City' },
    { id: 'forest', label: 'Sunny Park / Forest' },
    { id: 'space', label: 'Outer Space' },
    { id: 'sunset', label: 'Sunset Beach' },
    { id: 'studio', label: 'Cozy Studio / Desk' },
    { id: 'stage', label: 'Spotlight Stage' },
    { id: 'rain', label: 'Rainy Street' }
  ];

  const PRESETS = {
    welcome:
      'Alex: Welcome to our animated world!\n' +
      'Nova the robot waves hello in the futuristic city\n' +
      'Alex & Nova dance together under the aurora\n' +
      'A clever wizard casts a glowing spell in the forest\n' +
      'They jump and celebrate with confetti at sunset!',
    dialogue:
      'Maya: Hey Leo! Have you seen the new prototype?\n' +
      'Leo: Wait, you built the whole thing overnight?!\n' +
      'Maya: I was coding non-stop in the studio with coffee!\n' +
      'Leo: That is awesome, let us celebrate together!',
    space:
      'Captain Astro waves goodbye from the launchpad\n' +
      'Astro flies through outer space past glowing planets\n' +
      'An alien greets Astro and does a silly dance!\n' +
      'Astro and the alien jump and celebrate on the moon',
    wizard:
      'Merlin the wizard walks quietly through the misty forest\n' +
      'Wait... Merlin thinks of a brilliant new spell!\n' +
      'Merlin casts glowing magic sparks into the aurora sky\n' +
      'A sleepy cat mascot yawns and naps under the aurora',
    founder:
      'Sam: Hmm, what should we build next?\n' +
      'Sam gets a bright idea and starts coding fast at the studio\n' +
      'The robot helper runs across the city delivering updates\n' +
      'Launch day on the stage! Sam & Robot celebrate the win!'
  };

  const PALETTE = [
    '#6c4cff',
    '#00b8d9',
    '#ff5c8a',
    '#ff9f1c',
    '#2ec4b6',
    '#8ac926',
    '#e056fd',
    '#4361ee'
  ];

  const ARCHETYPE_RULES = [
    { id: 'robot', re: /\b(robots?|bots?|androids?|cyborgs?|mechs?|nova|drones?)\b/i },
    { id: 'wizard', re: /\b(wizards?|mages?|witch(?:es)?|sorcerers?|merlin)\b/i },
    { id: 'astronaut', re: /\b(astronauts?|astro|cosmonauts?|spacem[ae]n|spacewom[ae]n|launchpad)\b/i },
    { id: 'cat', re: /\b(cats?|kitt(?:y|ies)|kittens?|neko|pets?|meow|felines?)\b/i },
    { id: 'ninja', re: /\b(ninjas?|shinobi|samurai|fighters?)\b/i },
    { id: 'alien', re: /\b(aliens?|ufos?|martians?|extraterrestrials?)\b/i },
    { id: 'chef', re: /\b(chefs?|cooks?|bakers?|artists?|painters?|baristas?)\b/i },
    { id: 'hero', re: /\b(alex|maya|leo|sam|heros?|heroes|humans?|boys?|girls?|friends?|persons?|founders?|students?)\b/i }
  ];

  const ACTION_RULES = [
    { id: 'celebrate', re: /\b(celebrat(?:e|es|ed|ing)|cheers?|cheering|party|confetti|win|wins|victory|yay|hooray|congrats)\b/i },
    { id: 'code', re: /\b(cod(?:e|es|ed|ing)|programs?|programming|hacks?|hacking|laptop|typ(?:e|es|ing)|developer|build(?:s|ing)?|computer|works?|working)\b/i },
    { id: 'think', re: /\b(thinks?|thought|thinking|wonders?|wondering|idea|hmm|ponders?|question|plans?)\b/i },
    { id: 'magic', re: /\b(casts?|casting|magic(?:al)?|spells?|wands?|enchants?|sparkles?|potions?|summons?)\b/i },
    { id: 'code', re: /\b(cod(?:e|es|ed|ing)|programs?|programming|hacks?|hacking|laptop|typ(?:e|es|ing)|developer|build(?:s|ing)?|computer|works?|working)\b/i },
    { id: 'dance', re: /\b(danc(?:e|es|ed|ing)|groov(?:e|es|ing)|boogie|vib(?:e|es|ing)|disco|music|sings?|singing)\b/i },
    { id: 'fly', re: /\b(fl(?:y|ies|ew|ying)|soars?|soaring|hovers?|hovering|floats?|floating|jetpack|rocket|glid(?:e|es|ing))\b/i },
    { id: 'sleep', re: /\b(sleeps?|slept|sleeping|sleepy|naps?|napping|yawns?|yawning|tired|dreams?|dreaming|zzz|bedtime)\b/i },
    { id: 'jump', re: /\b(jumps?|jumped|jumping|leaps?|hops?|hopping|bounc(?:e|es|ing))\b/i },
    { id: 'run', re: /\b(runs?|ran|running|sprints?|sprinting|dash(?:es|ing)?|rush(?:es|ing)?|chas(?:e|es|ing)|fast)\b/i },
    { id: 'walk', re: /\b(walks?|walked|walking|strolls?|wanders?|march(?:es|ing)?|steps?|arriv(?:e|es|ing))\b/i },
    { id: 'wave', re: /\b(wav(?:e|es|ed|ing)|hello|hi|hey|welcomes?|greets?|greeting|goodbye|bye)\b/i },
    { id: 'sad', re: /\b(sad|cr(?:y|ies|ying)|sorry|upset|lonely|oops|broken|fails?|failed)\b/i },
    { id: 'talk', re: /\b(talks?|talked|talking|speaks?|speaking|says?|saying|asks?|asking|explains?|chat(?:s|ting)?|tells?|discuss(?:es|ing)?)\b/i }
  ];

  const EMOTION_RULES = [
    { id: 'love', re: /\b(loves?|heart|adores?|cute|sweet|hugs?)\b/i },
    { id: 'cool', re: /\b(cool|chill|shades|sunglasses|slick|boss)\b/i },
    { id: 'surprised', re: /\b(wow|whoa|wait|what\?!|shock(?:ed)?|surprised|omg|unbelievable)\b/i },
    { id: 'sad', re: /\b(sad|cr(?:y|ies|ying)|sorry|upset|lonely|rain)\b/i },
    { id: 'curious', re: /\b(hmm|why|how|wonders?|question|thinks?|\?)\b/i },
    { id: 'excited', re: /\b(celebrat(?:e|es|ing)|yay|hooray|awesome|launch|jumps?|party|!)\b/i },
    { id: 'focused', re: /\b(cod(?:e|ing)|works?|casts?|ninja|runs?|mission|focus)\b/i }
  ];

  const ENV_RULES = [
    { id: 'space', re: /\b(space|planets?|moon|galaxy|mars|orbit|cosmos|nebula|asteroids?|rocket|launchpad)\b/i },
    { id: 'city', re: /\b(city|futuristic|cyber|neon|street|buildings?|downtown|urban|skyline|town)\b/i },
    { id: 'forest', re: /\b(forest|woods|trees?|park|nature|garden|meadow|grass|mountain)\b/i },
    { id: 'sunset', re: /\b(sunset|sunrise|beach|ocean|sea|island|golden|evening)\b/i },
    { id: 'studio', re: /\b(studio|office|desk|room|coffee|cafe|shop|home|laptop|coding)\b/i },
    { id: 'stage', re: /\b(stage|spotlight|show|concert|theater|launch|presentation|demo)\b/i },
    { id: 'rain', re: /\b(rain|rainy|storm|umbrella|thunder|puddle|wet)\b/i },
    { id: 'aurora', re: /\b(aurora|night|stars|starry|sky|dream|sleep|moonlight)\b/i }
  ];

  function hashString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (h * 31 + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  }

  function detectMatch(rules, text, fallback) {
    for (const r of rules) {
      if (r.re.test(text)) return r.id;
    }
    return fallback;
  }

  function findOrderedArchetypes(text) {
    const hits = [];
    for (const r of ARCHETYPE_RULES) {
      const m = r.re.exec(text);
      if (m) {
        hits.push({ id: r.id, index: m.index, word: m[0] });
      }
    }
    hits.sort((a, b) => a.index - b.index);
    return hits;
  }

  function extractSpeaker(line) {
    const m = line.match(/^([A-Za-z][A-Za-z0-9 _.-]{0,20}):\s+(.+)$/);
    if (!m) return { speaker: '', text: line.trim() };
    return { speaker: m[1].trim(), text: m[2].trim() };
  }

  function inferCharacterFromName(name, contextHint, castMap) {
    const key = name.toLowerCase();
    if (castMap[key]) return castMap[key];

    // Check name first, then optional context hint (only if single character context)
    let type = detectMatch(ARCHETYPE_RULES, name, null);
    if (!type && contextHint) {
      type = detectMatch(ARCHETYPE_RULES, contextHint, null);
    }
    if (!type) {
      type = CHARACTER_TYPES[hashString(key) % CHARACTER_TYPES.length].id;
    }
    const color = PALETTE[Object.keys(castMap).length % PALETTE.length];
    const profile = { name, type, color };
    castMap[key] = profile;
    return profile;
  }

  function detectTwoCharacters(line, speaker) {
    const pairMatch = line.match(/\b([A-Z][a-z]+)\s+(?:&|and|with)\s+(?:the\s+)?([A-Za-z][a-z]+)\b/);
    if (pairMatch) {
      const second = pairMatch[2];
      const isProperName = /^[A-Z]/.test(second);
      const isArchetype = Boolean(detectMatch(ARCHETYPE_RULES, second, null));
      if (isProperName || isArchetype) {
        return { first: pairMatch[1], second };
      }
    }
    if (/\b(they|together|friends|both|each other)\b/i.test(line)) {
      return { first: speaker || 'Lead', second: 'Partner' };
    }
    return null;
  }

  function parseScript(rawText, prevScenes = [], preserveManual = true) {
    const lines = rawText
      .split(/\n+/)
      .map(s => s.trim())
      .filter(Boolean);

    const castMap = {};
    const envsOrder = ['aurora', 'city', 'forest', 'sunset', 'space', 'studio'];
    let lastExplicitEnv = null;

    return lines.map((rawLine, idx) => {
      const prev = prevScenes[idx];
      if (preserveManual && prev && prev.manual && prev.rawLine === rawLine) {
        lastExplicitEnv = prev.env;
        return prev;
      }

      const { speaker, text } = extractSpeaker(rawLine);
      const searchText = rawLine;
      const orderedHits = findOrderedArchetypes(searchText);
      const pair = detectTwoCharacters(rawLine, speaker);

      let c1Profile;
      if (speaker) {
        // Only pass contextHint if no pair so another character's keyword doesn't bleed in
        c1Profile = inferCharacterFromName(speaker, pair ? '' : searchText, castMap);
      } else if (pair && pair.first !== 'Lead') {
        c1Profile = inferCharacterFromName(pair.first, '', castMap);
      } else if (orderedHits.length > 0) {
        const matchedType = orderedHits[0].id;
        // Check if this type already has a named character in castMap
        const existing = Object.values(castMap).find(p => p.type === matchedType);
        c1Profile = existing || {
          name: '',
          type: matchedType,
          color: PALETTE[idx % PALETTE.length]
        };
      } else {
        const knownKeys = Object.keys(castMap);
        if (knownKeys.length > 0 && /\b(they|he|she|it)\b/i.test(searchText)) {
          c1Profile = castMap[knownKeys[0]];
        } else {
          c1Profile = {
            name: '',
            type: CHARACTER_TYPES[idx % 4].id,
            color: PALETTE[idx % PALETTE.length]
          };
        }
      }

      // If line has "Nova the robot ...", register Nova in castMap so later scenes remember Nova!
      const namedRoleMatch = searchText.match(/\b([A-Z][a-z]+)\s+the\s+(robot|wizard|astronaut|cat|ninja|alien|chef)\b/i);
      if (namedRoleMatch) {
        const charName = namedRoleMatch[1];
        const role = namedRoleMatch[2].toLowerCase();
        castMap[charName.toLowerCase()] = { name: charName, type: role, color: c1Profile.color };
        if (!c1Profile.name) c1Profile.name = charName;
      }

      let c1Action = detectMatch(ACTION_RULES, searchText, speaker ? 'talk' : 'wave');
      let c1Emotion = detectMatch(EMOTION_RULES, searchText, 'happy');
      if (c1Action === 'sad') c1Emotion = 'sad';
      if (c1Action === 'celebrate') c1Emotion = 'excited';
      if (c1Action === 'sleep') c1Emotion = 'focused';

      const explicitEnv = detectMatch(ENV_RULES, searchText, null);
      if (explicitEnv) lastExplicitEnv = explicitEnv;
      const env = explicitEnv || lastExplicitEnv || envsOrder[idx % envsOrder.length];

      // Second character detection
      let c2Enabled = false;
      let c2Type = 'robot';
      let c2Color = '#00b8d9';
      let c2Action = 'idle';
      let c2Emotion = 'happy';
      let c2Name = '';

      if (pair) {
        c2Enabled = true;
        if (pair.second !== 'Partner') {
          const p2 = inferCharacterFromName(pair.second, '', castMap);
          c2Type = p2.type;
          c2Color = p2.color;
          c2Name = p2.name;
        } else {
          const others = Object.values(castMap).filter(p => p.type !== c1Profile.type || p.name !== c1Profile.name);
          if (others.length > 0) {
            c2Type = others[0].type;
            c2Color = others[0].color;
            c2Name = others[0].name;
          } else {
            c2Type = c1Profile.type === 'robot' ? 'hero' : 'robot';
            c2Color = PALETTE[(idx + 2) % PALETTE.length];
          }
        }
        c2Action = c1Action === 'talk' ? 'idle' : c1Action;
        c2Emotion = c1Emotion;
      } else if (orderedHits.length >= 2 && orderedHits[1].id !== c1Profile.type) {
        // Two distinct character archetypes mentioned in the same sentence (e.g. "An alien greets Astro")
        c2Enabled = true;
        c2Type = orderedHits[1].id;
        const existing2 = Object.values(castMap).find(p => p.type === c2Type);
        c2Color = existing2 ? existing2.color : PALETTE[(idx + 3) % PALETTE.length];
        c2Name = existing2 ? existing2.name : '';
        c2Action = c1Action === 'dance' || c1Action === 'celebrate' ? c1Action : 'wave';
        c2Emotion = 'happy';
      } else if (speaker && Object.keys(castMap).length >= 2) {
        const others = Object.values(castMap).filter(p => p.name.toLowerCase() !== speaker.toLowerCase());
        if (others.length > 0) {
          c2Enabled = true;
          c2Type = others[0].type;
          c2Color = others[0].color;
          c2Name = others[0].name;
          c2Action = 'idle';
          c2Emotion = 'curious';
        }
      }

      const manualOverrides = preserveManual && prev && prev.manual ? prev : null;

      return {
        id: idx,
        rawLine,
        speaker: speaker || c1Profile.name,
        text,
        env: manualOverrides ? manualOverrides.env : env,
        duration: manualOverrides ? manualOverrides.duration : 0,
        c1: manualOverrides
          ? manualOverrides.c1
          : {
              name: c1Profile.name,
              type: c1Profile.type,
              color: c1Profile.color,
              action: c1Action,
              emotion: c1Emotion
            },
        c2: manualOverrides
          ? manualOverrides.c2
          : {
              enabled: c2Enabled,
              name: c2Name,
              type: c2Type,
              color: c2Color,
              action: c2Action,
              emotion: c2Emotion
            },
        manual: Boolean(manualOverrides)
      };
    });
  }

  global.StoryParser = {
    CHARACTER_TYPES,
    ACTIONS,
    EMOTIONS,
    ENVIRONMENTS,
    PRESETS,
    parseScript
  };
})(window);
