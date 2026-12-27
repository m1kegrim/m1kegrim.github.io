/* Every number and list for everything outside the run. Add a line to extend a list; nothing else needs changing. */
(function () {
  'use strict';
  var RB = window.RB = window.RB || {};
  var C = RB.config = {};

  C.version = '1.0.0';                                          // the app shows its own version instead
  C.links = { privacy: '', terms: '', support: '' };            // web addresses; support may be an email address. Empty greys the button out

  // The way down, in play order. RBGame.stages (a list of ids) says which exist; without it, these with live:true do.
  C.stages = [
    { id: 'shallows', name: 'The Shallows', live: true },
    { id: 'styx', name: 'The River Styx', live: true },
    { id: 'charon', name: 'Charon', boss: true, live: true },
    { id: 'asphodel', name: 'The Asphodel Meadows' },
    { id: 'phlegethon', name: 'The Phlegethon' },
    { id: 'cerberus', name: 'Cerberus', boss: true },
    { id: 'tartarus', name: 'Tartarus' },
    { id: 'palace', name: 'The House of Hades' },
    { id: 'hades', name: 'Hades', boss: true }
  ];

  C.opens = { goals: 2, store: 3, jar: 4, boulders: 5 };   // menu buttons open one at a time, by runs finished; Upgrades after the first
  C.adsFrom = 3;                                  // no ads before this run; until then the second chance is free
  C.freePulls = 3;                                // free openings of the jar, given when its button opens
  C.firstWin = 2500;                              // for the first win at each depth
  C.firstWinDeep = 500;                           // the same past depth 10, where depths never end
  C.revive = 1000;                                // for one second chance, or an ad
  C.reviveAfter = 20;                             // seconds: a run shorter than this just ends, with no offer
  C.adsPerDay = { chest: 3, double: 3 }; C.chest = 250; C.doubleMax = 5000;
  C.daily = [1000, 1000, 1500, 1500, 2000, 2000, 5000];   // missing a day never resets it
  C.missionPay = 500; C.weeklyPay = 2000;

  // ---- boulders ----
  C.tiers = {
    common: { name: 'Common', odds: 70, back: 400, price: 6500 },
    rare: { name: 'Rare', odds: 22, back: 1250, price: 20000 },
    epic: { name: 'Epic', odds: 7, back: 4000, price: 65000 },
    legendary: { name: 'Legendary', odds: 1, back: 16000, price: 260000 }
  };
  C.pull = { one: 5000, ten: 45000, epicWithin: 10, legendaryWithin: 60 };
  // depth: won only by beating Charon at that depth, never sold and never in the jar
  C.skins = [
    { id: 'sisyphus', name: "Sisyphus's Stone", text: 'The one that got away.' },
    { id: 'styx', tier: 'common', name: 'Styx Pebble', text: 'Worn smooth by a river nobody crosses twice.' },
    { id: 'limestone', tier: 'common', name: 'Limestone', text: 'Half of Greece is made of it.' },
    { id: 'slate', tier: 'common', name: 'Slate', text: 'Splits clean, like a promise.' },
    { id: 'pumice', tier: 'common', name: 'Pumice', text: 'Coughed up by a buried giant.' },
    { id: 'talos', tier: 'rare', name: 'Talos', text: 'Bronze, riveted, and still a little warm.' },
    { id: 'amphora', tier: 'rare', name: 'Amphora', text: 'Somebody painted your story on it.' },
    { id: 'obsidian', tier: 'rare', name: 'Obsidian', text: 'Night, cooled quickly.' },
    { id: 'paros', tier: 'rare', name: 'Marble of Paros', text: 'A statue was meant to come out of this one.' },
    { id: 'nemean', tier: 'rare', name: 'Nemean Hide', text: 'No blade could cut it. Rolling is fine.' },
    { id: 'omphalos', tier: 'epic', name: 'Omphalos', text: 'Kronos swallowed it, thinking it was Zeus.' },
    { id: 'cyclops', tier: 'epic', name: "Cyclops's Eye", text: 'Nobody did this.' },
    { id: 'labyrinth', tier: 'epic', name: 'Labyrinth', text: 'Something is still walking around in there.' },
    { id: 'selene', tier: 'epic', name: 'Selene', text: 'The moon, borrowed for one night.' },
    { id: 'helios', tier: 'legendary', name: 'Helios', text: 'Every day it rolls across the sky. Why not here?' },
    { id: 'argus', tier: 'legendary', name: 'Argus', text: 'A hundred eyes, and never all asleep.' },
    { id: 'discord', tier: 'legendary', name: 'Apple of Discord', text: 'For the fairest. It started a war.' },
    // soon: listed but hidden until its art/skin_ID.webp exists. Delete the flag to release it.
    { id: 'marathon', tier: 'common', name: 'Marathon Clay', text: 'Baked under a lot of running feet.' },
    { id: 'salt', tier: 'common', name: 'Salt of Thetis', text: 'Dried tears of a sea goddess, mostly.' },
    { id: 'charcoal', tier: 'common', name: 'Pyre Charcoal', text: 'Someone important burned here.' },
    { id: 'mossy', tier: 'common', name: 'Forgotten Herm', text: 'A road marker that stopped marking.' },
    { id: 'athena', tier: 'rare', name: 'Owl of Athena', text: 'It is judging your landings.' },
    { id: 'ariadne', tier: 'rare', name: "Ariadne's Thread", text: 'A ball of string that got ambitious.' },
    { id: 'mosaic', tier: 'rare', name: 'Mosaic', text: 'Ten thousand small stones pretending to be one.' },
    { id: 'hydria', tier: 'rare', name: 'Red Figure', text: 'The same painter, on a better day.' },
    { id: 'trojan', tier: 'rare', name: 'Trojan Timber', text: 'Do not ask what is inside.' },
    { id: 'medusa', tier: 'epic', name: 'Gorgoneion', text: 'Do not look at it for long.' },
    { id: 'hephaestus', tier: 'epic', name: 'Forge of Hephaestus', text: 'It was still cooling when it left.' },
    { id: 'nyx', tier: 'epic', name: 'Nyx', text: 'The night, with all its holes.' },
    { id: 'ouroboros', tier: 'legendary', name: 'Ouroboros', text: 'It has been eating itself since the start.' },
    { id: 'golden', tier: 'legendary', name: 'Touch of Midas', text: 'He only meant to pick it up.' },
    { id: 'pomegranate', tier: 'epic', depth: 3, name: 'Pomegranate', text: 'Eat six seeds and stay six months.' },
    { id: 'python', tier: 'epic', depth: 6, name: 'Python', text: 'It coils when nobody is looking.' },
    { id: 'atlas', tier: 'legendary', depth: 10, name: 'The Sky of Atlas', text: 'He asked you to hold it for a moment.' }
  ];

  // ---- the store. Prices here are for the browser only; the app shows the phone's own. ----
  C.products = [                                  // description is for the phone's store, short is what the game shows
    { id: 'starter', type: 'permanent', title: 'Starter pack', price: '$2.99', drachmas: 40000, skin: 'omphalos', short: '40,000 and Omphalos', description: '40,000 drachmas and the Omphalos boulder. Once only.' },
    { id: 'card', best: true, type: 'consumable', title: 'Daily drachmas', price: '$4.99', drachmas: 25000, days: 30, perDay: 3000, short: '25,000 now, 3,000 a day for 30 days', description: '25,000 drachmas now and 3,000 more a day for 30 days. Days you miss are kept for you. Does not renew.' },
    { id: 'no_ads', type: 'permanent', title: 'No ads', price: '$4.99', short: 'Get ad rewards without watching', description: 'Never watch an ad again. You still get the rewards: a second chance each run, double drachmas (3 a day) and free drachmas (3 a day). Permanent.' },
    { id: 'drachmas_1', type: 'consumable', pack: true, title: '8,000 drachmas', price: '$0.99', drachmas: 8000 },
    { id: 'drachmas_2', type: 'consumable', pack: true, title: '45,000 drachmas', price: '$4.99', drachmas: 45000 },
    { id: 'drachmas_3', type: 'consumable', pack: true, title: '100,000 drachmas', price: '$9.99', drachmas: 100000 },
    { id: 'drachmas_4', type: 'consumable', pack: true, title: '220,000 drachmas', price: '$19.99', drachmas: 220000 },
    { id: 'drachmas_5', type: 'consumable', pack: true, title: '600,000 drachmas', price: '$49.99', drachmas: 600000 },
    { id: 'drachmas_6', type: 'consumable', pack: true, title: '1,300,000 drachmas', price: '$99.99', drachmas: 1300000 }
  ];

  /* ---- goals ----
     k is a counter (see COUNTERS in README), n the target. in: 'run' = best single run, 'day', 'week', otherwise all time.
     fresh: count only from when the goal began. need: a stage id; the goal stays hidden until that stage exists. */
  C.labors = [
    { id: 'first', pay: 1500, goals: [{ k: 'runs', n: 1, text: 'Finish a run' }, { k: 'perfect', n: 10, text: 'Do 10 perfect dives' }, { k: 'own', n: 2, text: 'Buy 2 powers' }] },
    { id: 'fare', pay: 2000, goals: [{ k: 'drachmas', n: 1500, text: 'Collect 1,500 drachmas' }, { k: 'reach:styx', n: 1, text: 'Reach the Styx' }, { k: 'pull', n: 1, text: "Open Pandora's jar" }] },
    { id: 'eater', pay: 2500, goals: [{ k: 'beat:eurynomos', n: 1, text: 'Beat Eurynomos' }, { k: 'power', n: 40, text: 'Use 40 powers' }, { k: 'fuse', n: 1, text: 'Fuse 2 powers' }] },
    { id: 'heel', pay: 3000, goals: [{ k: 'beat:achilles', n: 1, text: 'Beat Achilles' }, { k: 'perfect', n: 15, in: 'run', text: 'Do 15 perfect dives in one run' }, { k: 'found:power', n: 5, text: 'Use 5 different powers' }] },
    { id: 'ferry', pay: 5000, goals: [{ k: 'reach:charon', n: 3, text: 'Reach Charon 3 times' }, { k: 'beat:charon', n: 1, text: 'Beat Charon' }] },
    { id: 'thief', pay: 5000, goals: [{ k: 'found:power', n: 9, text: 'Use 9 different powers' }, { k: 'found:fuse', n: 4, text: 'Use 4 different fusions' }, { k: 'drachmas', n: 800, in: 'run', text: 'Collect 800 drachmas in one run' }] },
    { id: 'pale', pay: 5000, need: 'asphodel', goals: [{ k: 'reach:asphodel', n: 1, text: 'Reach Asphodel' }, { k: 'beat:orion', n: 1, text: 'Beat Orion' }, { k: 'perfect', n: 30, in: 'run', text: 'Do 30 perfect dives in one run' }] },
    { id: 'fire', pay: 6000, need: 'phlegethon', goals: [{ k: 'reach:phlegethon', n: 1, text: 'Reach the Phlegethon' }, { k: 'beat:hydra', n: 1, text: 'Beat the Hydra' }, { k: 'found:fuse', n: 8, text: 'Use 8 different fusions' }] },
    { id: 'hound', pay: 7500, need: 'cerberus', goals: [{ k: 'beat:cerberus', n: 1, text: 'Beat Cerberus' }, { k: 'beat:charon', n: 3, text: 'Beat Charon 3 times' }] },
    { id: 'pit', pay: 7500, need: 'tartarus', goals: [{ k: 'reach:tartarus', n: 1, text: 'Reach Tartarus' }, { k: 'beat:alecto', n: 1, text: 'Beat Alecto' }, { k: 'power', n: 60, in: 'run', text: 'Use 60 powers in one run' }] },
    { id: 'judge', pay: 7500, need: 'palace', goals: [{ k: 'beat:minos', n: 1, text: 'Beat Minos' }, { k: 'found:fuse', n: 12, text: 'Use 12 different fusions' }] },
    { id: 'escape', pay: 15000, need: 'hades', goals: [{ k: 'beat:hades', n: 1, text: 'Beat Hades' }] }
  ];
  // After the written labors, these repeat for ever and grow: target = n * (1 + grow * round)
  C.endless = { pay: 3000, grow: .25, sets: [
    [{ k: 'perfect', n: 80, text: 'Do # perfect dives' }, { k: 'mini', n: 4, text: 'Beat # minibosses' }],
    [{ k: 'drachmas', n: 4000, text: 'Collect # drachmas' }, { k: 'boss', n: 2, text: 'Beat # bosses' }],
    [{ k: 'power', n: 200, text: 'Use # powers' }, { k: 'fuse', n: 6, text: 'Fuse powers # times' }],
    [{ k: 'launch', n: 600, text: 'Jump # times' }, { k: 'reach:charon', n: 3, text: 'Reach Charon # times' }],
    [{ k: 'hit', n: 300, text: 'Hit # enemies' }, { k: 'flawless', n: 1, text: 'Beat # bosses without being hit' }]
  ] };

  C.boardVersion = 2;                             // raise it after changing missions, so saved boards are drawn again
  C.missions = [                                  // three a day, one from each group
    [{ k: 'perfect', n: 20, text: 'Do 20 perfect dives' }, { k: 'runs', n: 1, text: 'Finish a run' }, { k: 'launch', n: 60, text: 'Jump 60 times' }, { k: 'hit', n: 30, text: 'Hit 30 enemies' }],
    [{ k: 'drachmas', n: 800, text: 'Collect 800 drachmas' }, { k: 'own', n: 5, text: 'Buy 5 powers' }, { k: 'power', n: 40, text: 'Use 40 powers' }, { k: 'fuse', n: 2, text: 'Fuse powers twice' }],
    [{ k: 'mini', n: 1, text: 'Beat a miniboss' }, { k: 'reach:charon', n: 1, text: 'Reach Charon', after: 'reach:styx' }, { k: 'beat:charon', n: 1, text: 'Beat Charon', after: 'beat:charon' }, { k: 'reach:styx', n: 2, text: 'Reach the Styx twice' }]
  ];
  C.weekly = [                                    // two a week
    [{ k: 'drachmas', n: 5000, text: 'Collect 5,000 drachmas' }, { k: 'perfect', n: 150, text: 'Do 150 perfect dives' }, { k: 'power', n: 300, text: 'Use 300 powers' }],
    [{ k: 'mini', n: 6, text: 'Beat 6 minibosses' }, { k: 'reach:charon', n: 3, text: 'Reach Charon 3 times' }, { k: 'runs', n: 6, text: 'Finish 6 runs' }]
  ];

  C.deedPay = [500, 1000, 1500, 2500];
  C.deeds = [
    { id: 'perfect', k: 'perfect', text: 'Perfect dives', tiers: [50, 500, 2500, 10000] },
    { id: 'rich', k: 'drachmas', text: 'Drachmas collected', tiers: [2000, 20000, 100000, 500000] },
    { id: 'haul', k: 'drachmas', in: 'run', text: 'Drachmas in one run', tiers: [700, 1500, 3000, 5000] },
    { id: 'again', k: 'runs', text: 'Runs finished', tiers: [5, 25, 100, 500] },
    { id: 'air', k: 'launch', text: 'Jumps', tiers: [200, 2000, 10000, 50000] },
    { id: 'crowd', k: 'hit', text: 'Enemies hit', tiers: [50, 500, 3000, 15000] },
    { id: 'power', k: 'power', text: 'Powers used', tiers: [50, 500, 3000, 15000] },
    { id: 'fuse', k: 'fuse', text: 'Powers fused', tiers: [3, 25, 100, 400] },
    { id: 'mini', k: 'mini', text: 'Minibosses beaten', tiers: [1, 15, 75, 300] },
    { id: 'boss', k: 'boss', text: 'Bosses beaten', tiers: [1, 10, 50, 200] },
    { id: 'clean', k: 'flawless', text: 'Bosses beaten without being hit', tiers: [1, 5, 20, 60] },
    { id: 'escape', k: 'win', text: 'Runs won', tiers: [1, 5, 20, 100] },
    { id: 'laurel', k: 'laurels', text: 'Wins with different starting powers', tiers: [1, 4, 8, 12], needs: 'laurels' },
    { id: 'deep', k: 'depth', text: 'Highest difficulty beaten', tiers: [1, 3, 6, 10] },
    { id: 'book', k: 'found:all', text: 'Collection entries found', tiers: [8, 16, 24, 32] },
    { id: 'skins', k: 'skins', text: 'Boulders owned', tiers: [3, 8, 16, 28] },
    { id: 'days', k: 'days', text: 'Days played', tiers: [3, 14, 60, 200] },
    { id: 'time', k: 'hours', text: 'Hours played', tiers: [1, 10, 40, 150] }
  ];

  // ---- the Book of Myths. Powers and fusions read their name and myth from the game's own lists. ----
  C.alias = { hand: 'drowned', drown: 'drowned', bite: 'eurynomos', speared: 'achilles', soul: 'unburied' };   // what the game calls them
  C.book = {
    art: ['unburied', 'eurynomos', 'plutus', 'drowned', 'achilles', 'charon', 'orion', 'hydra', 'cerberus', 'alecto', 'minos', 'hades'],                                 // ids that have art/book_ID.webp
    meet: [
      { id: 'unburied', name: 'The Unburied', text: 'Souls with no coin for the ferry. They wait a hundred years by the river.' },
      { id: 'eurynomos', name: 'Eurynomos', text: 'A demon who eats the flesh of the dead.' },
      { id: 'plutus', name: 'Plutus', text: 'The god of wealth. Zeus made him blind.' },
      { id: 'drowned', name: 'The Drowned', text: 'Souls who tried to swim across the Styx.' },
      { id: 'achilles', name: 'Achilles', text: 'A hero who can only be hurt in the heel.' },
      { id: 'charon', name: 'Charon', text: 'The ferryman who carries the dead across the river.' },
      { id: 'orion', name: 'Orion', text: 'A giant hunter who still hunts after death.', need: 'asphodel' },
      { id: 'hydra', name: 'The Hydra', text: 'A snake that grows two heads for each one lost.', need: 'phlegethon' },
      { id: 'cerberus', name: 'Cerberus', text: 'The three-headed dog who guards the gate.', need: 'cerberus' },
      { id: 'alecto', name: 'Alecto', text: 'One of the Furies, who punish the guilty.', need: 'tartarus' },
      { id: 'minos', name: 'Minos', text: 'The king who judges the dead.', need: 'palace' },
      { id: 'hades', name: 'Hades', text: 'The god who rules the Underworld.', need: 'hades' }
    ],
    power: ['fire', 'sun', 'stones', 'bolt', 'hunger', 'gaze', 'wings', 'wheel', 'pool'],
    fuse: ['fire+sun', 'bolt+sun', 'bolt+fire', 'hunger+stones', 'gaze+stones', 'gaze+hunger', 'gaze+wings', 'bolt+wings', 'fire+wheel', 'wheel+wings', 'pool+stones', 'hunger+pool']
  };
})();
