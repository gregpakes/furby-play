// Pay for completed actions in the same save as their effects. Never infer
// rewards from accumulated wins, club levels or the contents of an old save.
export const eggCost = 10;
export const rates = {
  win:5, gather:2, club:4, build:5, goal:3, list:1,
  splash:2, cannon:3, flush:2, surprise:2, bath:3, wish:1
};
export const maxEggs = 999999;

export function earn(play,activity) {
  play.egglets = Math.min(Number.MAX_SAFE_INTEGER,play.egglets+rates[activity]);
}

export function makeEgg(play) {
  if (play.egglets<eggCost || play.ready>=maxEggs) return false;
  play.egglets-=eggCost;
  play.ready++;
  return true;
}
