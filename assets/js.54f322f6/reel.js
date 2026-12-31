// 首页宣传片：点播放后在大窗里放，竖屏用竖版
export function reel(a) {
  if (typeof HTMLDialogElement === 'undefined') return;
  let box = null, from = '';
  const open = () => {
    const tall = innerWidth <= 820 && innerHeight > innerWidth, src = tall ? a.dataset.tall : a.getAttribute('href');
    if (!box) {
      box = document.createElement('dialog'); box.className = 'reel'; box.setAttribute('aria-label', a.dataset.name);
      box.innerHTML = '<button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button><video controls playsinline></video><p></p>';
      box.querySelector('button').setAttribute('aria-label', a.dataset.close); box.querySelector('p').textContent = a.dataset.note;
      box.querySelector('button').addEventListener('click', () => box.close());
      box.addEventListener('click', e => { if (e.target === box) box.close(); });
      box.addEventListener('close', () => box.querySelector('video').pause());
      document.body.append(box);
    }
    const v = box.querySelector('video'); box.classList.toggle('tall', tall);
    if (from !== src) { from = src; v.poster = tall ? a.dataset.tallImg : a.dataset.wideImg; v.src = src; }
    box.showModal();
    // 默认带声音；浏览器不让带声音播，就先静音播，声音可以在控制条里打开
    v.play().catch(e => { if (e.name === 'NotAllowedError') { v.muted = true; v.play().catch(() => {}); } });
  };
  a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(); });
}
