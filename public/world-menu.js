import { petArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';

export function worldMenu(playArea) {
  const menu=document.getElementById('worldMenu');
  const choices=[
    ['play','Play',petArt(0)],
    ['care','Care',supplyIcon('shampoo')],
    ['trips','Trips',landmark('tree')],
    ['friends','Friends',petArt(1,true)],
    ['stickers','Stickers','<img src="paw.svg" alt="">'],
    ['games','Games',landmark('fishing',2)]
  ];
  menu.querySelector('.destinations').innerHTML=choices.map(([page,title,art])=>
    `<button data-destination="${page}"><span aria-hidden="true">${art}</span>${title}</button>`
  ).join('');
  document.getElementById('world').addEventListener('click',event=>{
    if (!event.target.closest('#worldMenuButton')) return;
    menu.showModal();
    menu.scrollTop=0;
    playArea.sync();
  });
  menu.addEventListener('click',event=>{
    const destination=event.target.closest('[data-destination]')?.dataset.destination;
    if (destination) playArea.navigate(destination);
  });
  menu.addEventListener('close',playArea.sync);
}
