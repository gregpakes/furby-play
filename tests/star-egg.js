import { careStep } from '../public/progress.js';

export function hatchStar(state) {
  const before=state.pets.length;
  for (const action of ['lay','crack','crack','crack']) careStep(state,action,true);
  return state.pets.length>before;
}
