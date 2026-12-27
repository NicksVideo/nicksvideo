const $ = selector => document.querySelector(selector);
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const menu = $('#menu');
function toggleMenu(open) {
  $('#nav').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? '×' : '☰';
  updateHeader();
}
function updateHeader() {
  $('header').classList.toggle('solid', scrollY > 30 || $('#nav').classList.contains('open'));
}
updateHeader();
addEventListener('scroll', updateHeader, {passive:true});
menu.onclick = () => toggleMenu(!$('#nav').classList.contains('open'));
addEventListener('keydown', event => {
  if (event.key === 'Escape') toggleMenu(false);
});

const intro = $('.intro');
if (intro) {
  const showTitle = () => {
    intro.textContent = intro.getAttribute('aria-label');
    intro.style.visibility = '';
  };
  if (motion && window.lottie) {
    intro.style.visibility = 'hidden';
    intro.replaceChildren();
    const anim = lottie.loadAnimation({
      container:intro, renderer:'svg', loop:false, autoplay:false, path:'assets/data2.json'
    });
    anim.addEventListener('DOMLoaded', () => {
      intro.style.visibility = '';
      anim.play();
    });
    anim.addEventListener('data_failed', showTitle);
    anim.addEventListener('error', showTitle);
  } else {
    showTitle();
  }
}
if (motion && matchMedia('(pointer:fine)').matches) {
  const cursor = document.createElement('div');
  cursor.id = 'cursor';
  cursor.setAttribute('aria-hidden','true');
  addEventListener('pointermove', e => {
    if (!cursor.isConnected) document.body.append(cursor);
    cursor.style.left = e.clientX + 'px';
    cursor.style.top = e.clientY + 'px';
    const play = Boolean(e.target.closest('.tile'));
    cursor.classList.toggle('play',play);
    cursor.textContent = play ? 'Play' : '';
  });
  document.documentElement.onmouseleave = () => cursor.remove();
}
const tabs = document.querySelectorAll('.tabs button');
tabs.forEach(button => button.onclick = () => {
  const collapse = innerWidth < 768 && button.getAttribute('aria-expanded') === 'true';
  tabs.forEach(tab => {
    const active = tab === button && !collapse;
    tab.setAttribute('aria-expanded',active);
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  });
  if (button.getBoundingClientRect().top < 70) window.scrollBy(0,button.getBoundingClientRect().top-80);
});
matchMedia('(min-width:768px)').onchange = e => {
  if (e.matches && tabs.length && !$('.tabs button[aria-expanded=true]')) tabs[0].click();
};
const logos = $('.logos');
if (logos && motion) setInterval(() => {
  if (document.hidden || logos.matches(':hover')) return;
  const first = logos.firstElementChild;
  logos.animate([{transform:'translateX(0)'},{transform:'translateX(-'+first.offsetWidth+'px)'}],
    {duration:650,easing:'ease-in-out'}).onfinish = () => logos.append(first);
},3000);

const items = [...document.querySelectorAll('.tile,.still')];
if (items.length) setupViewer();
function setupViewer() {
  const box = document.createElement('dialog');
  box.setAttribute('aria-label','Gallery');
  box.innerHTML = `<aside><output aria-live="polite"></output>
    <a class="external" target="_blank" rel="noopener">Open on Vimeo ↗</a>
    <button aria-label="Fullscreen">⛶</button>
    <button aria-label="Share">↗</button>
    <button aria-label="Close">×</button></aside>
    <button class="prev" aria-label="Previous">←</button>
    <button class="next" aria-label="Next">→</button>`;
  document.body.append(box);
  let index, media, start;
  const hash = i => '#&gid=1&pid=' + (i+1);
  function show(i) {
    index = (i + items.length) % items.length;
    const item = items[index];
    const id = item.dataset.video;
    media?.remove();
    media = document.createElement(id ? 'iframe' : 'img');
    const external = $('.external');
    external.hidden = !id;
    if (id) {
      external.href = 'https://vimeo.com/' + id;
      media.title = item.querySelector('h2').textContent;
      media.allow = 'autoplay; fullscreen; picture-in-picture';
      media.src = 'https://player.vimeo.com/video/'+id+'?byline=0&portrait=0&autoplay=1';
    } else {
      media.src = item.href;
      media.alt = item.firstElementChild.alt;
    }
    box.append(media);
    $('output').textContent = (index+1)+' / '+items.length;
    if (!box.open) box.showModal();
    history.replaceState(history.state,'',hash(index));
  }
  function sync() {
    const params = new URLSearchParams(location.hash.slice(1));
    const n = Number(params.get('pid'));
    if (params.get('gid') === '1' && Number.isInteger(n) && items[n-1]) show(n-1);
    else {
      media?.remove();
      box.close();
    }
  }
  function close() {
    if (history.state?.gallery) history.back();
    else {
      history.replaceState(null,'',location.pathname+location.search);
      sync();
    }
  }
  items.forEach((item,i) => item.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState({gallery:true},'',hash(i));
    show(i);
  });
  $('.prev').onclick = () => show(index-1);
  $('.next').onclick = () => show(index+1);
  $('[aria-label=Close]').onclick = close;
  box.oncancel = e => {e.preventDefault();close()};
  box.onclick = e => {if (e.target === box) close()};
  box.onkeydown = e => {
    if (e.key === 'ArrowRight') show(index+1);
    if (e.key === 'ArrowLeft') show(index-1);
  };
  box.ontouchstart = e => start = e.touches[0].clientX;
  box.ontouchend = e => {
    const delta = start - e.changedTouches[0].clientX;
    if (Math.abs(delta)>60) show(index+Math.sign(delta));
  };
  const fullscreen = $('[aria-label=Fullscreen]');
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  box.onclose = () => {if (document.fullscreenElement) document.exitFullscreen()};
  $('[aria-label=Share]').onclick = async () => {
    try {
      if (navigator.share) await navigator.share({url:location.href});
      else {
        await navigator.clipboard.writeText(location.href);
        $('output').textContent = 'Link copied';
      }
    } catch (e) {if (e.name !== 'AbortError') prompt('Copy link',location.href)}
  };
  addEventListener('hashchange',sync);
  sync();
}
// CSS holds images before the first paint. Reveal each only once.
if (motion && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.tile,.bio img,.still').forEach(el => {
    observer.observe(el);
    el.classList.add('observed');
  });
}
