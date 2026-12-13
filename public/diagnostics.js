// Only app-defined labels and timings. Keep names, IDs, raw packets and
// browser error text out of the log, including the copy shared by the player.
export function diagnostics(dialog, summary) {
  const panel = dialog.querySelector('#diagnostics');
  const log = panel.querySelector('#linkLog');
  const result = panel.querySelector('#logResult');
  const status = panel.querySelector('#linkSummary');
  const entries = [];
  let timer;

  function refresh() {
    status.textContent = summary() || 'No active Bluetooth connection';
    const text = entries.join('\n');
    if (text!==log.value) {
      log.value = text;
      log.scrollTop = 0;
      result.textContent = '';
    }
  }

  panel.ontoggle = ()=>{
    clearInterval(timer);
    if (!panel.open || !dialog.open) return;
    refresh();
    timer = setInterval(refresh,1000);
  };
  dialog.addEventListener('close',()=>{
    clearInterval(timer);
    panel.open = false;
    result.textContent = '';
  });
  panel.querySelector('#copyLog').onclick = async ()=>{
    if (!log.value) return;
    try {
      await navigator.clipboard.writeText(log.value);
      result.textContent = 'Log copied';
    } catch {
      log.focus();
      log.select();
      result.textContent = 'Choose Copy to copy the selected log.';
    }
  };
  panel.querySelector('#clearLog').onclick = ()=>{
    entries.length = 0;
    refresh();
    result.textContent = 'Log cleared';
  };

  return (activity,message)=>{
    const time = new Date().toTimeString().slice(0,8);
    entries.unshift(time+' · '+activity+' · '+message);
    if (entries.length>60) entries.pop();
    if (panel.open && dialog.open) refresh();
  };
}
