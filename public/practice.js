import { petArt } from './art.js';
import { examples, mastered, nextWord, wordStickers } from './furbish.js';

const el = id => document.getElementById(id);

function shuffle(list) {
  for (let i=list.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
}

export function practice(vocabulary, meanings, speak) {
  const recent = [];
  const result = el('wordResult');
  const answers = el('meanings');
  const replay = el('repeatWord');
  const reveal = el('revealWord');
  const next = el('nextWord');
  let current, solved, online, showText = false;
  el('wordBuddy').innerHTML = petArt(4);

  function progress() {
    const scores = vocabulary.scores;
    const total = mastered(scores);
    el('mastered').textContent = total+' of '+examples.length+' mastered';
    el('wordDots').innerHTML = examples.map(({term})=>
      '<i class="'+(['','seen','known'][scores[term] || 0])+'"></i>').join('');
    const goal = wordStickers.find(([target])=>total<target);
    el('wordGoal').textContent = goal
      ? goal[1]+' '+goal[2]+' sticker · Master '+goal[0]+(goal[0]===1?' word':' words')
      : '🎓 All stickers collected! Keep practising for fun.';
    el('wordWarning').hidden = vocabulary.saved;
  }

  function clue() {
    const visible = showText || solved || !online;
    el('clue').textContent = visible ? current.term : 'Listen…';
    el('clueHint').textContent = solved ? meanings.get(current.term) :
      !online ? 'Connect Furby for spoken clues.' : current.hint;
    reveal.textContent = showText ? 'Hide word' : 'Show word';
    replay.hidden = !online || solved;
    reveal.hidden = !online || solved;
    next.hidden = !solved;
  }

  function ask() {
    current = nextWord(vocabulary.scores,recent);
    recent.push(current.term);
    if (recent.length>2) recent.shift();
    solved = false;
    const others = shuffle(examples.filter(e=>e!==current)).slice(0,2);
    answers.replaceChildren(...shuffle([current,...others]).map(option=>{
      const button = document.createElement('button');
      button.innerHTML = '<span aria-hidden="true">'+option.icon+'</span>'+meanings.get(option.term);
      button.onclick = ()=>answer(option,button);
      return button;
    }));
    result.textContent = vocabulary.scores[current.term]===2 ? 'Review round' : 'Get a word right twice to master it.';
    progress();
    clue();
    el('practice').scrollTop = 0;
    if (online) speak(current.term);
  }

  function answer(option,button) {
    if (solved || button.disabled) return;
    if (option!==current) {
      button.disabled = true;
      button.classList.add('miss');
      result.textContent = 'Try again! Pick another meaning.';
      return;
    }
    solved = true;
    button.classList.add('correct');
    for (const choice of answers.children) choice.disabled = true;
    const before = vocabulary.scores[current.term] || 0;
    vocabulary.correct(current.term);
    const sticker = before===1 && wordStickers.find(([target])=>target===mastered(vocabulary.scores));
    result.textContent = sticker ? 'New sticker! '+sticker[1]+' '+sticker[2] :
      ['Great! One more time to master it.', 'You mastered '+current.term+'!', 'You remembered it!'][before];
    progress();
    clue();
    if (online) speak();
    if (next.getBoundingClientRect().bottom>el('practice').getBoundingClientRect().bottom) {
      next.scrollIntoView({block:'nearest'});
    }
  }
  next.onclick = ask;
  replay.onclick = ()=>speak(current.term);
  reveal.onclick = ()=>{showText=!showText;clue();};
  return {
    start(connected) { online=connected; ask(); },
    sync(connected) { online=connected; clue(); progress(); }
  };
}
