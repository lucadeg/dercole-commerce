// Share requests for up to one minute. No third-party frame until a visitor chooses a film.
(() => {
  const versions = new WeakMap();
  let pending, expires=0;
  async function catalog() {
    const config = window.DERCOLE_COMMERCE_CONFIG?.medusa;
    const remote = config?.baseUrl && config?.publishableKey;
    if (!remote && window.dercoleLocalContent) return window.dercoleLocalContent;
    const endpoint = remote ? new URL('/store/artwork-content',config.baseUrl) :
      new URL('./assets/artwork-content.json',document.baseURI);
    if(remote && endpoint.protocol!=='https:' && endpoint.hostname!=='127.0.0.1') throw Error('Invalid origin');
    const response = await fetch(endpoint,{credentials:'omit',redirect:'error',cache:'no-cache',signal:AbortSignal.timeout(10000),
      headers:remote?{'x-publishable-api-key':config.publishableKey}:{}});
    if(!response.ok) throw Error('Content unavailable');
    return response.json();
  }
  window.renderArtworkMedia = async (host,id,labels,title) => {
    const ticket = {};
    versions.set(host,ticket);
    host.replaceChildren();
    if(!id)return;
    let entry;
    try {
      if(!pending || Date.now() >= expires){
        expires=Date.now()+60000;
        pending=catalog();
      }
      entry = (await pending)[id];
    } catch { pending=undefined; return; }
    if (!entry || !host.isConnected || versions.get(host)!==ticket) return;
    const player=document.createElement('div');
    const controls=document.createElement('div');
    controls.className='film-controls';
    function add(provider,label,url) {
      const button=document.createElement('button');
      button.type='button';
      button.className='pill-btn';
      button.textContent=provider+' · '+label;
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        const open=button.getAttribute('aria-pressed')==='true';
        player.replaceChildren();
        for(const other of controls.children) other.setAttribute('aria-pressed','false');
        if(open)return;
        const frame=document.createElement('iframe');
        frame.title=title+' · '+button.textContent;
        frame.allow='fullscreen; picture-in-picture; encrypted-media';
        frame.allowFullscreen=true;
        frame.referrerPolicy='strict-origin-when-cross-origin';
        frame.className=provider==='YouTube'?'full-film':'short-film';
        frame.src=url;
        player.append(frame);
        button.setAttribute('aria-pressed','true');
      };
      controls.append(button);
    }
    function code(value,pattern,id){
      if(typeof value!=='string')return '';
      return id.test(value)?value:(value.match(pattern)?.[1]||'');
    }
    const ig=code(entry.instagram,/^https:\/\/(?:www\.)?instagram\.com\/(?:reel|p)\/([\w-]{5,32})\/?(?:[?#].*)?$/,/^[\w-]{5,32}$/);
    const yt=code(entry.youtube,/^https:\/\/(?:(?:www\.)?youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?:[?&#].*)?$/,/^[\w-]{11}$/);
    const tt=code(entry.tiktok,/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d{15,22})(?:[?#].*)?$/,/^\d{15,22}$/);
    if(ig)add('Instagram',labels.short_video,'https://www.instagram.com/'+(entry.instagram.includes('/p/')?'p':'reel')+'/'+ig+'/embed/');
    if(tt)add('TikTok',labels.short_video,'https://www.tiktok.com/player/v1/'+tt);
    if(yt)add('YouTube',labels.full_video,'https://www.youtube-nocookie.com/embed/'+yt);
    if(controls.childElementCount)host.append(controls,player);
    for(const review of (Array.isArray(entry.reviews)?entry.reviews:[]).slice(0,12)){
      if(!review?.text || !review.author) continue;
      const quote=document.createElement('blockquote');
      quote.className='artwork-review';
      quote.dir='auto';
      if(/^[a-z]{2}$/.test(review.lang))quote.lang=review.lang;
      const by=document.createElement('cite');
      by.textContent=review.author;
      quote.append(document.createTextNode(review.text),by);
      if(Number.isInteger(review.rating)&&review.rating>0&&review.rating<=5) by.append(' · '+review.rating+'/5');
      host.append(quote);
    }
  };
})();
