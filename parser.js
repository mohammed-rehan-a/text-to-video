(function (global) {
  'use strict';

  const CHARACTER_TYPES = [
    { id: 'hero', label: 'Human / Hero' },
    { id: 'robot', label: 'Robot / AI Bot' },
    { id: 'wizard', label: 'Wizard / Mage' },
    { id: 'astronaut', label: 'Astronaut' },
    { id: 'cat', label: 'Animal: Cat' },
    { id: 'dog', label: 'Animal: Dog / Puppy' },
    { id: 'lion', label: 'Animal: Lion' },
    { id: 'bunny', label: 'Animal: Bunny / Rabbit' },
    { id: 'panda', label: 'Animal: Panda' },
    { id: 'bird', label: 'Animal: Bird / Parrot' },
    { id: 'elephant', label: 'Animal: Elephant' },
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
    { id: 'stage', label: 'Party / Spotlight Stage' },
    { id: 'rain', label: 'Rainy Street' },
    { id: 'castle', label: 'Mystic Castle' },
    { id: 'snow', label: 'Snowy Mountains' },
    { id: 'sky', label: 'Soaring Sky & Clouds' },
    { id: 'cafe', label: 'Cozy Cafe / Kitchen' }
  ];

  const PRESETS = {
    welcome:
      'Alex: Welcome to our animated world!\n' +
      'Nova the robot waves hello in the futuristic city\n' +
      'Alex: Ready to dance, Nova? | Nova: Always ready!\n' +
      'A clever wizard casts a glowing spell in the forest\n' +
      'They jump and celebrate with confetti at sunset!',
    dialogue:
      'Maya: Hey Leo! Have you seen the new prototype?\n' +
      'Leo: Wait, you built the whole thing overnight?!\n' +
      'Maya: I was coding non-stop in the studio with coffee!\n' +
      'Leo: That is awesome! | Maya: Let us celebrate together!',
    space:
      'Captain Astro waves goodbye from the launchpad\n' +
      'Astro flies through outer space past glowing planets\n' +
      'Alien: Greetings Astro! | Astro: Let us dance in space!\n' +
      'Astro and the alien jump and celebrate on the moon',
    wizard:
      'Merlin the wizard walks quietly through the misty forest\n' +
      'Merlin: Hmm, I have a brilliant new spell idea!\n' +
      'Merlin casts glowing magic sparks into the aurora sky\n' +
      'A sleepy cat mascot yawns and naps under the aurora',
    founder:
      'Sam: Hmm, what should we build next?\n' +
      'Sam gets a bright idea and starts coding fast at the studio\n' +
      'Nova the robot runs across the city delivering updates\n' +
      'Sam: We launched! | Nova: Mission accomplished!',
    animals:
      'Alex walks with a happy dog in the sunny park\n' +
      'A golden lion dances in the jungle!\n' +
      'A cute bunny jumps in the snowy mountains\n' +
      'A friendly elephant celebrates with confetti at sunset',
    hindi_story:
      'अलेक्स: नमस्ते! जंगल की कहानी में आपका स्वागत है।\n' +
      'शेर: चलो आज हम सब नाचते हैं! | अलेक्स: हाँ, बहुत मज़ा आएगा!\n' +
      'एक प्यारा कुत्ता और हाथी जंगल में खेलते हैं\n' +
      'सूर्यास्त में सब खुशी से जश्न मनाते हैं!',
    kannada_story:
      'ಅಲೆಕ್ಸ್: ನಮಸ್ಕಾರ! ನಮ್ಮ ಕಾಡಿನ ಕಥೆಗೆ ಸ್ವಾಗತ.\n' +
      'ಸಿಂಹ: ಬನ್ನಿ ಇಂದು ಕಾಡಿನಲ್ಲಿ ಕುಣಿಯೋಣ! | ಅಲೆಕ್ಸ್: ಹೌದು, ತುಂಬಾ ಸಂತೋಷ!\n' +
      'ಒಂದು ಮುದ್ದಾದ ನಾಯಿ ಮತ್ತು ಆನೆ ಉದ್ಯಾನದಲ್ಲಿ ಆಟವಾಡುತ್ತವೆ\n' +
      'ಸೂರ್ಯಾಸ್ತದ ಸಮಯದಲ್ಲಿ ಎಲ್ಲರೂ ಸಂಭ್ರಮಿಸುತ್ತಾರೆ!'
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
    { id: 'dog', re: /\b(dogs?|pupp(?:y|ies)|hounds?|canines?)\b|(कुत्ता|कुत्ते|पिल्ला|ನಾಯಿ)/i },
    { id: 'lion', re: /\b(lions?|tigers?|cubs?|panthers?|leopards?)\b|(शेर|बाघ|ಸಿಂಹ|ಹುಲಿ)/i },
    { id: 'bunny', re: /\b(bunn(?:y|ies)|rabbits?|hares?)\b|(खरगोश|ಮೊಲ)/i },
    { id: 'panda', re: /\b(pandas?|bears?|grizzly)\b|(पांडा|भालू|ಕರಡಿ)/i },
    { id: 'bird', re: /\b(birds?|parrots?|eagles?|owls?|pigeons?|sparrows?|crows?)\b|(पक्षी|चिड़िया|तोता|ಹಕ್ಕಿ|ಗಿಳಿ)/i },
    { id: 'elephant', re: /\b(elephants?|mammoths?)\b|(हाथी|ಆನೆ)/i },
    { id: 'cat', re: /\b(cats?|kitt(?:y|ies)|kittens?|neko|pets?|meow|felines?)\b|(बिल्ली|ಬೆಕ್ಕು)/i },
    { id: 'robot', re: /\b(robots?|bots?|androids?|cyborgs?|mechs?|nova|drones?)\b|(रोबोट|ರೋಬೋಟ್)/i },
    { id: 'wizard', re: /\b(wizards?|mages?|witch(?:es)?|sorcerers?|merlin)\b|(जादूगर|ಮಾಂತ್ರಿಕ)/i },
    { id: 'astronaut', re: /\b(astronauts?|astro|cosmonauts?|spacem[ae]n|spacewom[ae]n|launchpad)\b|(अंतरिक्ष यात्री|ಗಗನಯಾತ್ರಿ)/i },
    { id: 'ninja', re: /\b(ninjas?|shinobi|samurai|fighters?)\b/i },
    { id: 'alien', re: /\b(aliens?|ufos?|martians?|extraterrestrials?)\b|(एलियन|ಏಲಿಯನ್)/i },
    { id: 'chef', re: /\b(chefs?|cooks?|bakers?|artists?|painters?|baristas?)\b|(रसोइया|ಅಡುಗೆಯವ)/i },
    { id: 'hero', re: /\b(alex|maya|leo|sam|heros?|heroes|humans?|boys?|girls?|friends?|persons?|founders?|students?)\b|(अलेक्स|माया|लड़का|लड़की|दोस्त|ಅಲೆಕ್ಸ್|ಮಾಯಾ|ಗೆಳೆಯ)/i }
  ];

  const ACTION_RULES = [
    { id: 'celebrate', re: /\b(celebrat(?:e|es|ed|ing)|cheers?|cheering|party|confetti|win|wins|victory|yay|hooray|congrats|launched)\b|(जश्न|बधाई|जीत|ಸಂಭ್ರಮ|ವಿಜಯ)/i },
    { id: 'code', re: /\b(cod(?:e|es|ed|ing)|programs?|programming|hacks?|hacking|laptop|typ(?:e|es|ing)|developer|build(?:s|ing)?|computer|works?|working)\b|(कोडिंग|लैपटॉप|ಕೋಡಿಂಗ್)/i },
    { id: 'think', re: /\b(thinks?|thought|thinking|wonders?|wondering|idea|hmm|ponders?|question|plans?)\b|(सोच|विचार|ಆಲೋಚನೆ|ಯೋಚನೆ)/i },
    { id: 'magic', re: /\b(casts?|casting|magic(?:al)?|spells?|wands?|enchants?|sparkles?|potions?|summons?)\b|(जादू|मंत्र|ಮ್ಯಾಜಿಕ್)/i },
    { id: 'dance', re: /\b(danc(?:e|es|ed|ing)|groov(?:e|es|ing)|boogie|vib(?:e|es|ing)|disco|music|sings?|singing)\b|(नाच|नृत्य|गाना|ಕುಣಿ|ನೃತ್ಯ|ಹಾಡು)/i },
    { id: 'fly', re: /\b(fl(?:y|ies|ew|ying)|soars?|soaring|hovers?|hovering|floats?|floating|jetpack|rocket|glid(?:e|es|ing))\b|(उड़|उड़ना|ಹಾರ|ಹಾರು)/i },
    { id: 'sleep', re: /\b(sleeps?|slept|sleeping|sleepy|naps?|napping|yawns?|yawning|tired|dreams?|dreaming|zzz|bedtime)\b|(सोना|नींद|सपना|ನಿದ್ರೆ|ಮಲಗು)/i },
    { id: 'jump', re: /\b(jumps?|jumped|jumping|leaps?|hops?|hopping|bounc(?:e|es|ing))\b|(कूद|उछल|ಜಿಗಿ|ಹಾರುವುದು)/i },
    { id: 'run', re: /\b(runs?|ran|running|sprints?|sprinting|dash(?:es|ing)?|rush(?:es|ing)?|chas(?:e|es|ing)|fast)\b|(दौड़|भाग|ಓಡು)/i },
    { id: 'walk', re: /\b(walks?|walked|walking|strolls?|wanders?|march(?:es|ing)?|steps?|arriv(?:e|es|ing))\b|(चल|टहल|ನಡೆ)/i },
    { id: 'wave', re: /\b(wav(?:e|es|ed|ing)|hello|hi|hey|welcomes?|greets?|greeting|goodbye|bye)\b|(नमस्ते|स्वागत|ನಮಸ್ಕಾರ|ಸ್ವಾಗತ)/i },
    { id: 'sad', re: /\b(sad|cr(?:y|ies|ying)|sorry|upset|lonely|oops|broken|fails?|failed)\b|(दुखी|उदास|रो|ದುಃಖ|ಅಳು)/i },
    { id: 'talk', re: /\b(talks?|talked|talking|speaks?|speaking|says?|saying|asks?|asking|explains?|chat(?:s|ting)?|tells?|discuss(?:es|ing)?)\b|(बात|बोल|ಮಾತನಾಡು|ಹೇಳು)/i }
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
    { id: 'space', re: /\b(space|planets?|moon|galaxy|mars|orbit|cosmos|nebula|asteroids?|rocket|launchpad)\b|(अंतरिक्ष|चाँद|ग्रह|ಬಾಹ್ಯಾಕಾಶ|ಚಂದ್ರ)/i },
    { id: 'castle', re: /\b(castle|kingdom|palace|tower|dungeon|throne|dragon|enchanted|mystic)\b|(महल|किला|ಅರಮನೆ|ಕೋಟೆ)/i },
    { id: 'snow', re: /\b(snow|snowy|winter|ice|icy|glacier|blizzard|ski|frozen|cold|arctic)\b|(बर्फ|सर्द|हिम|ಹಿಮ|ಚಳಿಗಾಲ)/i },
    { id: 'aurora', re: /\b(aurora|night|stars|starry|dream|sleep|moonlight|midnight)\b|(रात|तारे|रात्रि|ರಾತ್ರಿ|ನಕ್ಷತ್ರ)/i },
    { id: 'sky', re: /\b(sky|clouds?|airborne|wings?|soar(?:ing)?|airplane|bird)\b|(आसमान|बादल|ಆಕಾಶ|ಮೋಡ)/i },
    { id: 'cafe', re: /\b(cafe|coffee|kitchen|restaurant|bakery|dinner|breakfast|lunch|tea|cook(?:ing)?|bake|baking|pizza)\b|(कॉफी|रसोई|चाय|ಕಾಫಿ|ಅಡುಗೆಮನೆ)/i },
    { id: 'city', re: /\b(city|futuristic|cyber|neon|street|buildings?|downtown|urban|skyline|town|traffic)\b|(शहर|नगर|ನಗರ|ಪಟ್ಟಣ)/i },
    { id: 'forest', re: /\b(forest|woods|trees?|park|nature|garden|meadow|grass|jungle|camping)\b|(जंगल|बगीचा|वन|पेड़|ಕಾಡು|ಉದ್ಯಾನ|ಮರ)/i },
    { id: 'sunset', re: /\b(sunset|sunrise|beach|ocean|sea|island|golden|evening|vacation|summer|waves)\b|(सूर्यास्त|समुद्र|शाम|ಸೂರ್ಯಾಸ್ತ|ಸಮುದ್ರ|ಸಂಜೆ)/i },
    { id: 'studio', re: /\b(studio|office|desk|room|home|laptop|coding|prototype|startup|school|classroom|library|study)\b|(स्टूडियो|ऑफिस|घर|स्कूल|ಸ್ಟುಡಿಯೋ|ಕಚೇರಿ|ಮನೆ)/i },
    { id: 'stage', re: /\b(stage|spotlight|show|concert|theater|launch|presentation|demo|party|disco|festival)\b|(मंच|पार्टी|उत्सव|ವೇದಿಕೆ|ಪಾರ್ಟಿ)/i },
    { id: 'rain', re: /\b(rain|rainy|storm|umbrella|thunder|puddle|wet|monsoon|gloomy)\b|(बारिश|वर्षा|तूफान|ಮಳೆ|ಬಿರುಗಾಳಿ)/i }
  ];

  const ENV_AI_DESCRIPTIONS = {
    aurora: 'photorealistic northern lights aurora borealis over dark mountain lake and starry sky, cinematic wide angle',
    city: 'photorealistic futuristic neon city street at twilight, glowing skyscrapers, wet pavement reflections, cinematic wide shot',
    forest: 'photorealistic lush sunlit green jungle forest clearing with volumetric god rays, rich foliage, cinematic wide shot',
    space: 'photorealistic deep outer space cosmos with colorful nebula, glowing ringed planet, lunar surface foreground, cinematic',
    sunset: 'photorealistic golden hour tropical beach ocean sunset, warm reflections on calm waves, cinematic wide shot',
    studio: 'photorealistic cozy modern creative studio interior with warm lamp, wooden desk, big window, cinematic depth of field',
    stage: 'photorealistic concert theater stage with dramatic colorful spotlights, glowing floor reflections, atmospheric haze',
    rain: 'photorealistic moody rainy city street at dusk, warm streetlamp reflections on wet cobblestones, cinematic',
    castle: 'photorealistic enchanted medieval castle under glowing full moon and floating warm lanterns, fantasy realism',
    snow: 'photorealistic majestic snow-covered alpine mountains, crisp winter daylight, evergreen pines, cinematic wide shot',
    sky: 'photorealistic high altitude bright blue sky above soft golden sunlit clouds, volumetric sunlight, cinematic',
    cafe: 'photorealistic cozy artisan cafe interior with warm hanging lights, wooden counter, warm atmospheric bokeh'
  };

  function buildAIEnvironmentPrompt(rawLine, envId) {
    const base = ENV_AI_DESCRIPTIONS[envId] || ENV_AI_DESCRIPTIONS.aurora;
    const asciiHint = String(rawLine || '').replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
    return `${base}${asciiHint ? ', inspired by scene: ' + asciiHint : ''}, realistic photography, no people, no animals, no text, no watermark`;
  }

  function inferSituationEnv(rawLine, c1Type, c1Action, c1Emotion, c2Type, c2Action, idx, prevEnv) {
    const explicit = detectMatch(ENV_RULES, rawLine, null);
    if (explicit) return explicit;

    const actions = [c1Action, c2Action];
    if (actions.includes('celebrate') || actions.includes('dance')) return 'stage';
    if (actions.includes('magic')) return c1Type === 'wizard' ? 'castle' : 'aurora';
    if (actions.includes('fly')) return (c1Type === 'astronaut' || c1Type === 'alien') ? 'space' : 'sky';
    if (actions.includes('code')) return 'studio';
    if (actions.includes('sleep')) return 'aurora';
    if (actions.includes('sad') || c1Emotion === 'sad') return 'rain';

    if (c1Type === 'astronaut' || c1Type === 'alien' || c2Type === 'alien') return 'space';
    if (c1Type === 'chef') return 'cafe';
    if (c1Type === 'wizard') return 'castle';
    if (c1Type === 'robot') return 'city';

    const fallbackOrder = ['aurora', 'studio', 'forest', 'city', 'sunset', 'cafe', 'stage', 'snow'];
    let candidate = fallbackOrder[idx % fallbackOrder.length];
    if (candidate === prevEnv) {
      candidate = fallbackOrder[(idx + 1) % fallbackOrder.length];
    }
    return candidate;
  }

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
      if (m) hits.push({ id: r.id, index: m.index, word: m[0] });
    }
    hits.sort((a, b) => a.index - b.index);
    return hits;
  }

  function extractSpeaker(line) {
    const m = line.match(/^([^\s:][^:]{0,22}):\s+(.+)$/);
    if (!m) return { speaker: '', text: line.trim() };
    return { speaker: m[1].trim(), text: m[2].trim() };
  }

  function inferCharacterFromName(name, contextHint, castMap, castOrder) {
    const key = name.toLowerCase();
    if (castMap[key]) return castMap[key];

    let type = detectMatch(ARCHETYPE_RULES, name, null);
    if (!type && contextHint) {
      type = detectMatch(ARCHETYPE_RULES, contextHint, null);
    }
    if (!type) {
      const nonAnimalDefaults = ['hero', 'robot', 'wizard', 'astronaut'];
      type = nonAnimalDefaults[hashString(key) % nonAnimalDefaults.length];
    }
    const color = PALETTE[castOrder.length % PALETTE.length];
    const profile = { name, type, color, slot: castOrder.length };
    castMap[key] = profile;
    castOrder.push(profile);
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
    if (/\b(they|together|friends|both|each other|everyone|everybody|all)\b|(सब|सभी|दोनों|ಎಲ್ಲರೂ|ಇಬ್ಬರೂ)/i.test(line)) {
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
    const castOrder = [];
    let prevSceneEnv = null;

    // Pre-scan named characters & "Name the role" hints across the whole script for consistent casting
    for (const rawLine of lines) {
      const namedRole = rawLine.match(/\b([A-Z][a-z]+)\s+the\s+(robot|wizard|astronaut|cat|ninja|alien|chef)\b/i);
      if (namedRole) {
        const nm = namedRole[1];
        const role = namedRole[2].toLowerCase();
        const key = nm.toLowerCase();
        if (!castMap[key]) {
          const p = { name: nm, type: role, color: PALETTE[castOrder.length % PALETTE.length], slot: castOrder.length };
          castMap[key] = p;
          castOrder.push(p);
        } else {
          castMap[key].type = role;
        }
      }
      for (const seg of rawLine.split(/\s*\|\s*/)) {
        const { speaker } = extractSpeaker(seg);
        if (speaker) inferCharacterFromName(speaker, '', castMap, castOrder);
      }
    }

    return lines.map((rawLine, idx) => {
      const prev = prevScenes[idx];
      if (preserveManual && prev && prev.manual && prev.rawLine === rawLine) {
        prevSceneEnv = prev.env;
        return prev;
      }

      const segments = rawLine.split(/\s*\|\s*/).map(s => s.trim()).filter(Boolean);
      const hasTurnTaking = segments.length >= 2;

      let c1Profile = null;
      let c2Profile = null;
      let c2Enabled = false;
      let c1Text = '';
      let c2Text = '';
      let c1Action = 'wave';
      let c2Action = 'idle';
      let c1Emotion = 'happy';
      let c2Emotion = 'happy';

      if (hasTurnTaking) {
        const seg1 = extractSpeaker(segments[0]);
        const seg2 = extractSpeaker(segments[1]);

        const p1 = seg1.speaker
          ? inferCharacterFromName(seg1.speaker, '', castMap, castOrder)
          : (castOrder[0] || { name: 'Alex', type: 'hero', color: PALETTE[0] });
        const p2 = seg2.speaker
          ? inferCharacterFromName(seg2.speaker, '', castMap, castOrder)
          : (castOrder[1] || { name: 'Nova', type: 'robot', color: PALETTE[1] });

        // Keep left/right stage slots consistent if p1/p2 match castOrder[0] and castOrder[1]
        const swapSlots = castOrder.length >= 2 &&
          p1.name && p2.name &&
          p1.name.toLowerCase() === castOrder[1].name.toLowerCase() &&
          p2.name.toLowerCase() === castOrder[0].name.toLowerCase();

        if (swapSlots) {
          c1Profile = p2;
          c2Profile = p1;
          c1Text = seg2.text;
          c2Text = seg1.text;
          c1Action = detectMatch(ACTION_RULES, segments[1], 'talk');
          c2Action = detectMatch(ACTION_RULES, segments[0], 'talk');
          c1Emotion = detectMatch(EMOTION_RULES, segments[1], 'happy');
          c2Emotion = detectMatch(EMOTION_RULES, segments[0], 'happy');
        } else {
          c1Profile = p1;
          c2Profile = p2;
          c1Text = seg1.text;
          c2Text = seg2.text;
          c1Action = detectMatch(ACTION_RULES, segments[0], 'talk');
          c2Action = detectMatch(ACTION_RULES, segments[1], 'talk');
          c1Emotion = detectMatch(EMOTION_RULES, segments[0], 'happy');
          c2Emotion = detectMatch(EMOTION_RULES, segments[1], 'happy');
        }
        c2Enabled = true;
      } else {
        const { speaker, text } = extractSpeaker(rawLine);
        const orderedHits = findOrderedArchetypes(rawLine);
        const pair = detectTwoCharacters(rawLine, speaker);

        const action = detectMatch(ACTION_RULES, rawLine, speaker ? 'talk' : 'wave');
        let emotion = detectMatch(EMOTION_RULES, rawLine, 'happy');
        if (action === 'sad') emotion = 'sad';
        if (action === 'celebrate') emotion = 'excited';
        if (action === 'sleep') emotion = 'focused';

        if (speaker) {
          const spProfile = inferCharacterFromName(speaker, pair ? '' : rawLine, castMap, castOrder);
          const isSecondSlot = castOrder.length >= 2 &&
            spProfile.name.toLowerCase() === castOrder[1].name.toLowerCase();

          if (isSecondSlot) {
            // Keep castOrder[0] on Left listening, and put speaker (castOrder[1]) on Right speaking!
            c1Profile = castOrder[0];
            c2Profile = spProfile;
            c2Enabled = true;
            c1Text = '';
            c2Text = text;
            c1Action = 'idle';
            c1Emotion = 'curious';
            c2Action = action;
            c2Emotion = emotion;
          } else {
            c1Profile = spProfile;
            c1Text = text;
            c1Action = action;
            c1Emotion = emotion;
            if (castOrder.length >= 2 && (pair || idx > 0)) {
              c2Profile = castOrder[1];
              c2Enabled = true;
              c2Text = '';
              c2Action = pair ? (action === 'talk' ? 'idle' : action) : 'idle';
              c2Emotion = pair ? emotion : 'curious';
            }
          }
        } else if (pair && pair.first !== 'Lead') {
          c1Profile = inferCharacterFromName(pair.first, '', castMap, castOrder);
          c2Profile = inferCharacterFromName(pair.second, '', castMap, castOrder);
          c2Enabled = true;
          c1Text = text;
          c2Text = '';
          c1Action = action;
          c2Action = action === 'talk' ? 'idle' : action;
          c1Emotion = emotion;
          c2Emotion = emotion;
        } else if (orderedHits.length > 0) {
          const firstType = orderedHits[0].id;
          c1Profile = castOrder.find(p => p.type === firstType) || {
            name: '',
            type: firstType,
            color: PALETTE[idx % PALETTE.length]
          };
          c1Text = text;
          c1Action = action;
          c1Emotion = emotion;
          if (orderedHits.length >= 2 && orderedHits[1].id !== c1Profile.type) {
            const secondType = orderedHits[1].id;
            c2Profile = castOrder.find(p => p.type === secondType) || {
              name: '',
              type: secondType,
              color: PALETTE[(idx + 3) % PALETTE.length]
            };
            c2Enabled = true;
            c2Action = action === 'dance' || action === 'celebrate' ? action : 'wave';
            c2Emotion = 'happy';
          }
        } else {
          if (pair && castOrder.length >= 2) {
            c1Profile = castOrder[0];
            c2Profile = castOrder[1];
            c2Enabled = true;
            c1Text = text;
            c1Action = action;
            c2Action = action === 'talk' ? 'idle' : action;
            c1Emotion = emotion;
            c2Emotion = emotion;
          } else {
            c1Profile = castOrder[0] && /\b(they|he|she|it)\b/i.test(rawLine)
              ? castOrder[0]
              : { name: '', type: CHARACTER_TYPES[idx % 4].id, color: PALETTE[idx % PALETTE.length] };
            c1Text = text;
            c1Action = action;
            c1Emotion = emotion;
          }
        }
      }

      if (!c2Profile) {
        c2Profile = { name: '', type: c1Profile.type === 'robot' ? 'hero' : 'robot', color: PALETTE[(idx + 2) % PALETTE.length] };
      }

      const activeSpeaker = c1Text ? (c1Profile.name || '') : (c2Profile.name || '');
      const env = inferSituationEnv(
        rawLine,
        c1Profile.type,
        c1Action,
        c1Emotion,
        c2Enabled ? c2Profile.type : '',
        c2Enabled ? c2Action : '',
        idx,
        prevSceneEnv
      );
      prevSceneEnv = env;

      return {
        id: idx,
        rawLine,
        speaker: activeSpeaker,
        text: c1Text || c2Text,
        env,
        duration: 0,
        c1: {
          name: c1Profile.name || '',
          type: c1Profile.type,
          color: c1Profile.color,
          action: c1Action,
          emotion: c1Emotion,
          text: c1Text,
          voice: 'auto'
        },
        c2: {
          enabled: c2Enabled,
          name: c2Profile.name || '',
          type: c2Profile.type,
          color: c2Profile.color,
          action: c2Action,
          emotion: c2Emotion,
          text: c2Text,
          voice: 'auto'
        },
        manual: false
      };
    });
  }

  global.StoryParser = {
    CHARACTER_TYPES,
    ACTIONS,
    EMOTIONS,
    ENVIRONMENTS,
    PRESETS,
    parseScript,
    buildAIEnvironmentPrompt
  };
})(window);
