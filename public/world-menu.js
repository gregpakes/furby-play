export function worldMenu(playArea) {
  const menu=document.getElementById('worldMenu');
  const tools=menu.querySelector('.packControls');
  // The backpack only operates the current scene. It never routes to another page.
  function packControls(view) {
    tools.hidden=false;
    tools.querySelector('.packRoute b').textContent=view.querySelector('.meadowRoute strong').textContent;
    const score=view.querySelector('output');
    tools.querySelector('.packFriend>span').replaceChildren(score.querySelector('svg').cloneNode(true),score.textContent);
    for (const button of menu.querySelectorAll('[data-shortcut]')) {
      const key=button.dataset.shortcut;
      const control=view.querySelector('[data-meadow='+key+']');
      button.disabled=control.disabled;
      button.setAttribute('aria-label',control.getAttribute('aria-label'));
      if (key==='next' || key==='machine') button.replaceChildren(...[...control.children].map(node=>node.cloneNode(true)));
      else if (!button.querySelector('svg') && control.querySelector('svg')) {
        button.prepend(control.querySelector('svg').cloneNode(true));
      }
    }
  }
  document.getElementById('world').addEventListener('click',event=>{
    if (!event.target.closest('#worldMenuButton')) return;
    const inventory=playArea.openInventory();
    tools.before(inventory);
    menu.addEventListener('close',()=>inventory.remove(),{once:true});
    packControls(event.target.closest('#meadow'));
    menu.showModal();
    menu.scrollTop=0;
    playArea.sync();
  });
  menu.addEventListener('click',event=>{
    if (event.target.closest('[data-use],[data-snack]')) packControls(document.getElementById('meadow'));
    const shortcut=event.target.closest('[data-shortcut]')?.dataset.shortcut;
    if (shortcut) {
      menu.close();
      playArea.sync();
      document.querySelector('#meadow [data-meadow='+shortcut+']').click();
    }
  });
  menu.addEventListener('close',playArea.sync);
}
