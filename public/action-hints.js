// Keep the screen alternative visible alongside the matching toy movement.
// A paired, write-only connection can play reactions but cannot read touches.
export function showActions(node,connection,screen,physical) {
  node.replaceChildren();
  node.classList.add('actionHints');
  function row(kind,label,text) {
    const line=document.createElement('span');
    const badge=document.createElement('b');
    line.className=kind;
    badge.textContent=label;
    line.append(badge,document.createTextNode(text));
    node.append(line);
  }
  if(screen)row('screenHint','Screen',screen);
  if(physical) {
    if(connection.toy.readsTouches)row('toyHint','Furby',physical);
    else if(connection.state!=='connected')row('toyHint','With Furby',physical);
    else row('noTouch','Furby','Touch unavailable. Use the screen.');
  }
  node.hidden=!node.childElementCount;
}
