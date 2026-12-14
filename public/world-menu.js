import { petArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';

export function worldMenu(playArea) {
  const menu=document.getElementById('worldMenu');
  const shortcut=id=>document.querySelector('#primary [data-page='+id+'] svg').outerHTML;
  const choices=[
    ['play','Play',petArt(0)],
    ['care','Care',supplyIcon('shampoo')],
    ['trips','Trips',landmark('tree')],
    ['friends','Friends',petArt(1,true)],
    ['stickers','Stickers','<img src="paw.svg" alt="">'],
    ['games','Games',landmark('fishing',2)],
    ['remote','Remote',shortcut('remote')],
    ['entertainment','Media',shortcut('entertainment')],
    ['furbish','Furbish',shortcut('furbish')]
  ];
  menu.querySelector('.destinations').innerHTML=choices.map(([page,title,art])=>
    `<button data-destination="${page}"><span aria-hidden="true">${art}</span>${title}</button>`
  ).join('');
  const status=menu.querySelector('p');
  const connect=menu.querySelector('[data-tool=connect]');
  function sync() {
    if (!menu.open) return;
    connect.textContent=document.querySelector('#connect span').textContent;
    const notice=document.getElementById('notice');
    status.textContent=notice.hidden ? document.getElementById('status').textContent : notice.textContent;
  }
  document.getElementById('world').addEventListener('click',event=>{
    if (!event.target.closest('#worldMenuButton')) return;
    menu.showModal();
    menu.scrollTop=0;
    sync();
    playArea.sync();
  });
  menu.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    const {destination,tool}=button.dataset;
    if (destination) playArea.navigate(destination);
    if (tool) {
      if (tool!=='connect') menu.close();
      document.getElementById(tool).click();
    }
  });
  menu.addEventListener('close',playArea.sync);
  return sync;
}
