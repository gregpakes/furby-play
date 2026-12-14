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
  const tools=menu.querySelector('.packControls');
  // The phone layout keeps the secondary controls in the backpack. Read
  // their current labels and availability from the paused scene.
  function packControls(view) {
    tools.hidden=!view.dataset.ready;
    if (tools.hidden) return;
    tools.querySelector('.packRoute b').textContent=view.querySelector('.meadowRoute strong').textContent;
    const score=view.querySelector('output');
    tools.querySelector('.packFriend span').replaceChildren(score.querySelector('svg').cloneNode(true),score.textContent);
    for (const button of tools.querySelectorAll('[data-shortcut]')) {
      const key=button.dataset.shortcut;
      const control=view.querySelector('[data-meadow='+key+']');
      button.disabled=control.disabled;
      button.setAttribute('aria-label',control.getAttribute('aria-label'));
      if (key==='next') button.replaceChildren(...[...control.children].map(node=>node.cloneNode(true)));
      else if (!button.querySelector('svg') && control.querySelector('svg')) {
        button.prepend(control.querySelector('svg').cloneNode(true));
      }
    }
  }
  document.getElementById('world').addEventListener('click',event=>{
    if (!event.target.closest('#worldMenuButton')) return;
    packControls(event.target.closest('#meadow'));
    menu.showModal();
    menu.scrollTop=0;
    playArea.sync();
  });
  menu.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {destination,shortcut}=button.dataset;
    if (destination) playArea.navigate(destination);
    if (shortcut) {
      menu.close();
      playArea.sync();
      document.querySelector('#meadow [data-meadow='+shortcut+']').click();
    }
  });
  menu.addEventListener('close',playArea.sync);
}
