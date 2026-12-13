// Only reactions with a documented spoken target. The hint locates the
// target within the recording. Name previews use a separate command family.
// https://github.com/Jeija/bluefluff/blob/master/doc/actionlist.md
export const examples = [
  ['Noo-lah',     [39,3,1,5], 'Last word, after “hi”', '🤝'],
  ['May-may',     [1,3,0,11], 'After a little hum', '❤️'],
  ['Noo-loo',     [6,3,0,6],  'The word said twice', '😊'],
  ['Ah-tah',      [15,0,2,2], 'The word said twice', '🍎'],
  ['Loo-lay',     [24,0,0,1], 'Right before the last word', '🧸'],
  ['Ee-tay',      [1,0,0,6],  'Last word, after the “oh” sounds', '👍'],
  ['Boo-noo-loo', [9,1,1,1],  'First word in the line', '😢'],
  ['Dah-no-lah',  [9,3,0,3],  'Right after “woo hoo”', '🎉'],
  ['Ah-may',      [1,0,0,0],  'First word in the line', '🫳'],
  ['Doo-moh',     [25,0,0,3], 'Just before “scratch”', '🙏'],
  ['May-lah',     [5,3,0,1],  'Just after “dah”', '🫂'],
  ['Oo-nye',      [3,3,0,7],  'First word after a giggle', '🫵']
].map(([term,code,hint,icon])=>({term,code,hint,icon}));

export const wordStickers = [
  [1,'📖','First word'], [6,'🦉','Wise owl'], [examples.length,'🎓','Furbish expert']
];

export function restoreWords(saved) {
  const scores = {};
  for (const {term} of examples) {
    const count = saved?.[term];
    if (count===1 || count===2) scores[term] = count;
  }
  return scores;
}

export function mastered(scores) {
  return examples.filter(({term})=>scores[term]===2).length;
}

// Practise three at a time. Revisit each after two other questions.
// When the last few are left, mix in reviews to space out the attempts.
export function nextWord(scores,recent) {
  const pool = examples.filter(e=>!recent.includes(e.term));
  return pool.find(e=>scores[e.term]!==2) || pool[Math.floor(Math.random()*pool.length)];
}
