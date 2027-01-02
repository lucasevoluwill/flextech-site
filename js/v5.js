"use strict";
(()=>{
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const show=d=>{const other=$('dialog[open]');if(other)other.close();d.showModal()};
all('dialog').forEach(d=>d.onclick=e=>{if(e.target.closest('.close')||e.target===d&&(e.offsetX<0||e.offsetX>d.clientWidth||e.offsetY<0||e.offsetY>d.clientHeight))d.close()});
const shots=[
 ['assets/model.webp','Joelheira FlexTech 3D em uso'],
 null,
 ['assets/v6/front-back-800.webp','Vista frontal e traseira da FlexTech'],
 ['assets/v6/edge-detail-640.webp','Borda ondulada de silicone'],
 ['assets/v6/flexibility-800.webp','Elasticidade da trama']
];
const thumbs=all('.thumbs button'),photo=$('#mainPhoto'),film=$('#film');
let pic=0;
function gallery(i){
 pic=(i+shots.length)%shots.length;$('#stage').dataset.picture=pic;
 thumbs.forEach((b,n)=>b.setAttribute('aria-pressed',n===pic));
 film.hidden=pic!==1;photo.hidden=$('.expand').hidden=!film.hidden;
 if(pic===1){if(!film.src)film.src=film.dataset.src;film.play().catch(()=>{})}
 else{film.pause();[photo.src,photo.alt]=shots[pic]}
}
thumbs.forEach((b,i)=>{b.onclick=()=>gallery(i);b.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();gallery(i+(e.key==='ArrowRight'?1:-1));thumbs[pic].focus()}}});
let down;photo.ontouchstart=e=>{down=e.touches[0].clientX};photo.ontouchend=e=>{let d=down-e.changedTouches[0].clientX;if(Math.abs(d)>52)gallery(pic+Math.sign(d))};
// The detail images retain their original resolution, including in the zoom dialog.
function loadDetail(image) {
  if (image.dataset.full && image.getAttribute("src") !== image.dataset.full) image.src = image.dataset.full;
}
const details = all("img[data-full]");
if ("IntersectionObserver" in window) {
  const near = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      loadDetail(entry.target);
      near.unobserve(entry.target);
    }
  }, {rootMargin: "0px"});
  details.forEach(img => {
    near.observe(img);
    img.closest("button").addEventListener("focus", () => loadDetail(img));
  });
} else {
  details.forEach(loadDetail);
}
all('[data-zoom]').forEach(b=>b.onclick=()=>{const source=b.querySelector('img')||photo;loadDetail(source);$('#large').src=source.src;$('#large').alt=source.alt;show($('#zoom'))});
new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)film.pause()}).observe(film);
// Uma seleção para a oferta, o guia e a revisão. O peso nunca integra o histórico ou o destino.
const expected=Object.freeze({P:'COhsyLdnViMS',M:'zpYnhqzxnGom',G:'RzWVLV2mYqFU',XG:'7pQyavwDFKn9'});
const letters=Object.keys(expected), logic=window.FLEXTECH_SIZE, consent=window.FLEXTECH_CONSENT;
const sizes=window.FLEXTECH_PRODUCT.sizes, guard=logic.createCheckoutGuard();
const guide=$('#guide'),review=$('#review'),confirmOrder=$('#confirmOrder'),apply=$('#apply');
const topBuy=$('[data-to-hero]'),ctas=[...all('[data-buy]'),topBuy,apply,confirmOrder];
const controls='[data-buy],[data-to-hero],#apply,#confirmOrder';
const groups=all('.sizes'), options=groups.map(g=>Array.from(g.querySelectorAll('button')));
const captions=options.map(row=>row.map(b=>b.textContent));
const inputs=all('.weight input'),messages=[$('#weightNote'),$('#result')];
const defaults=messages.map(m=>m.textContent);
const card=$('#reviewCard'),summarySize=$('#reviewSize'),reviewTitle=$('#reviewTitle');
let size='',pending=null,timer,lastGroup=groups[0];

function destination(id){
  if(!letters.includes(id))return null;
  const base='https://pay.kaiross.com.br/'+expected[id];
  if(sizes.find(s=>s.id===id)?.checkout!==base)return null;
  return consent.hasMarketingConsent()?logic.withAttribution(base,location.search):logic.validateCheckout(base);
}
function remember(){
  try{history.replaceState({...history.state,flexSize:size},'')}catch{}
}
function refreshTargets(){
  const url=destination(size);
  for(const b of ctas){
    if(url){b.dataset.destination=url;b.dataset.size=size}
    else{delete b.dataset.destination;delete b.dataset.size}
    b.disabled=guard.isNavigating()||((b===apply||b===confirmOrder)&&!url);
  }
}
// Preparar apenas o layout oculto, uma vez, depois da escolha e fora do clique.
let prepared=false;
function prepareReview(){
  if(prepared||review.open||!size)return;
  prepared=true;
  const prepare=()=>{if(!review.open&&size)review.classList.add('prepared')};
  if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:600});
  else setTimeout(prepare,50);
}
function update(){
  for(const row of options)row.forEach((b,i)=>b.setAttribute('aria-pressed',String(size===letters[i])));
  all('.summary').forEach(el=>{
    el.textContent=size?'Tamanho '+size+' selecionado  ·  1 unidade':'1 unidade  ·  Selecione o tamanho';
    el.classList.toggle('active',!!size);
  });
  all('[data-buy]').forEach(b=>b.setAttribute('aria-label','Comprar agora com frete grátis'+(size?' · Tamanho '+size:'')));
  $('#selection').textContent=size?'1 unidade · Tam. '+size:'1 unidade';
  summarySize.textContent=size;
  if(size)prepareReview();
  apply.querySelector('span').textContent=size?'REVISAR COMPRA · '+size:'REVISAR COMPRA';
  refreshTargets();remember();
}
function resetWeights(keep){
  inputs.forEach((input,i)=>{
    if(input!==keep)input.value='';
    input.removeAttribute('aria-invalid');
    messages[i].textContent=defaults[i];messages[i].removeAttribute('data-state');
  });
}
function choose(id,group){
  if(guard.isNavigating()||pending||review.open)return;
  if(group)lastGroup=group;
  resetWeights();size=id;update();
}
options.forEach((row,k)=>row.forEach((b,i)=>b.onclick=()=>choose(letters[i],groups[k])));
inputs.forEach((input,i)=>{
  const btn=input.closest('.weight').querySelector('button');
  const note=messages[i];
  function reset(){
    if(pending||review.open||guard.isNavigating())return;
    resetWeights(input);size='';update();
  }
  input.oninput=reset;
  btn.onclick=()=>{
    if(pending||review.open||guard.isNavigating())return;
    const raw=input.value.trim();
    reset();
    const r=logic.recommendSize(raw);
    if(r.status==='invalid'){
      note.textContent='Digite um peso válido em kg.';
      note.dataset.state='alert';input.setAttribute('aria-invalid','true');
      input.focus({preventScroll:true});return;
    }
    if(r.status==='gap'){
      note.textContent='Entre '+r.lowerId+' e '+r.upperId+'. Escolha um dos dois tamanhos acima.';
      note.dataset.state='alert';return;
    }
    lastGroup=(i===1?guide:$('#escolha')).querySelector('.sizes');
    size=r.id;update();
    note.textContent='Sugestão aproximada: '+size+'. Você pode mudar acima.';
    note.dataset.state='ok';
    if(i===1)apply.focus({preventScroll:true});
  };
  input.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();if(!e.repeat)btn.click()}
  };
});
function openGuide(){
  if(guard.isNavigating()||review.open)return;
  resetWeights();show(guide);guide.scrollTop=0;
}
all('[data-guide]').forEach(b=>b.onclick=openGuide);
guide.addEventListener('close',resetWeights);

// Conferir as identidades dos elementos, as três seleções e o resumo e todos os destinos
// tanto ao abrir a revisão como imediatamente antes da saída.
function consistent(){
  if(groups.length!==3||all('.sizes').length!==3)return false;
  return groups.every((g,k)=>{
    const row=options[k],nodes=g.querySelectorAll('button');
    return g.isConnected&&row.length===4&&nodes.length===4&&row.every((b,i)=>
      nodes[i]===b&&b.firstChild?.textContent===letters[i]&&b.textContent===captions[k][i]&&
      b.getAttribute('aria-pressed')===String(size===letters[i]));
  });
}
function intact(b,url){
  const visible=all(controls);
  return url&&logic.validateCheckout(url)===url&&consistent()
    &&review.contains(card)&&summarySize.parentElement===card&&card.lastElementChild===summarySize
    &&all('#reviewSize').length===1&&summarySize.textContent===size&&summarySize.childElementCount===0
    &&!card.querySelector('button,input,select,a,[tabindex],[contenteditable]')
    &&ctas.includes(b)&&ctas.length===6&&visible.length===6&&ctas.every(c=>
      visible.includes(c)&&c.isConnected&&!c.hasAttribute('href')&&!c.hasAttribute('formaction')
      &&c.dataset.size===size&&c.dataset.destination===url);
}
function checked(b){
  if(!intact(b,destination(size)))return null;
  consent.sync();
  const url=destination(size);
  return intact(b,url)?url:null;
}
function unlock(){clearTimeout(timer);guard.reset();refreshTargets()}
function restore(){
  pending=null;
  if(review.open)review.close();
  if(guide.open)guide.close();
  resetWeights();consent.sync();unlock();
  if(!consistent())size='';
  update();
}
window.addEventListener('pageshow',restore);
window.addEventListener('popstate',restore);
window.addEventListener('pagehide',()=>{
  pending=null;resetWeights();
  if(review.open)review.close();
  if(guide.open)guide.close();
});
document.addEventListener('flextech:consent',refreshTargets);
const previousSize=history.state?.flexSize;
if(performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&letters.includes(previousSize))size=previousSize;
function deny(b){
  pending=null;if(review.open)review.close();
  choose('');
  const panel=b.closest('.buy,#pedido')?.querySelector('.picker');
  if(!panel){
    if(!guide.open)openGuide();
    messages[1].textContent='Escolha P, M, G ou XG para continuar.';
    messages[1].dataset.state='alert';
    guide.querySelector('.sizes button')?.focus();return;
  }
  panel.scrollIntoView({block:'center'});
  panel.querySelector('.sizes button')?.focus({preventScroll:true});
  const note=panel.querySelector('[role=status],.summary');
  note.classList.add('active');note.dataset.state='alert';
  note.textContent='Escolha P, M, G ou XG para continuar.';
}
function reviseOrder(){
  const src=pending?.source;
  const group=src===apply?guide.querySelector('.sizes'):
    src?.closest('.buy,#pedido')?.querySelector('.sizes')||lastGroup;
  pending=null;
  review.close();
  if(guide.contains(group))openGuide();
  const selected=group?.querySelector('[aria-pressed="true"]');
  if(!selected?.isConnected)return deny(src||confirmOrder);
  if(!guide.open)group.scrollIntoView({block:'center',behavior:'instant'});
  selected.focus({preventScroll:true});
}
function cancelReview(){
  const back=pending?.source;
  pending=null;
  if(review.open)review.close();
  if(back===apply)openGuide();
  if(back?.isConnected)back.focus({preventScroll:true});
}
review.addEventListener('cancel',e=>{e.preventDefault();cancelReview()});
review.onclick=e=>{
  if(e.target.closest('#revise'))return reviseOrder();
  if(e.target.closest('.close')||e.target===review&&(e.offsetX<0||e.offsetX>review.clientWidth||e.offsetY<0||e.offsetY>review.clientHeight))cancelReview();
};
review.addEventListener('close',()=>{if(!review.open){pending=null;review.classList.remove('prepared')}});
function navigate(url){window.location.assign(url)}
document.addEventListener('click',e=>{
  const b=e.target.closest(controls);
  if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(guard.isNavigating()||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
  if(b!==confirmOrder){
    if(review.open||pending||guide.open!==(b===apply))return;
    if(!checked(b))return deny(b);
    pending=Object.freeze({source:b,size,checkout:expected[size]});
    show(review);review.scrollTop=0;
    if(document.activeElement!==reviewTitle)reviewTitle.focus({preventScroll:true});
    return;
  }
  if(!review.open||!pending||e.detail>1)return;
  const url=checked(b);
  if(!url||size!==pending.size||new URL(url).pathname!=='/'+pending.checkout||
     !ctas.includes(pending.source))return deny(b);
  if(!guard.tryNavigate())return;
  remember();pending=null;review.close();refreshTargets();
  timer=setTimeout(unlock,1500);navigate(url);
},true);

$('#preferences').onclick=()=>{consent.sync();$('#mkt').checked=consent.hasMarketingConsent();show($('#cookies'))};
$('#savePref').onclick=()=>{if($('#mkt').checked)consent.accept();else consent.refuse();$('#cookies').close()};
all('[data-help]').forEach(b=>b.onclick=()=>window.open('https://wa.me/5561981784988','_blank','noopener,noreferrer'));


const plan=[
["Primeiro ajuste","Observe como você se movimenta no dia a dia. Quando a peça chegar, faça o primeiro ajuste seguindo a seção 3 do PDF.","Antes de começar, dê notas de 0 a 10 para mobilidade, disposição, regularidade, descanso e confiança ao se movimentar. Anote um objetivo."],
["Caminhada leve","Se for confortável, caminhe de 10 a 15 minutos no seu ritmo. Observe como a joelheira se ajusta a cada passo."],
["Postura no dia a dia","Observe sua postura ao se levantar da cadeira, subir degraus e caminhar. Em qual desses momentos você presta mais atenção ao movimento?"],
["Pausa consciente","Reserve alguns minutos para se levantar, respirar fundo e movimentar as pernas suavemente."],
["Sinais de conforto","Identifique uma atividade confortável para os joelhos e outra em que você prefere fazer uma pausa."],
["Movimento por prazer","Escolha uma atividade leve de que você goste, como uma caminhada no parque, uma volta de bicicleta ou um alongamento suave."],
["Descanso e cuidado","Descanse e lave a joelheira à mão conforme a seção 3 do PDF. Confira também a etiqueta da peça.","O que você percebeu sobre seu conforto e seus movimentos nesta primeira semana?"],
["Repita o que funcionou","Retome a atividade leve que trouxe mais conforto e disposição na primeira semana."],
["Pausas ao longo do dia","Se passa muito tempo sentado, experimente levantar a cada 60 a 90 minutos e caminhar por 2 a 3 minutos, se for confortável."],
["Mobilidade sem pressa","Reserve de 5 a 10 minutos para movimentos suaves. Sentado, estique e dobre os joelhos sem forçar."],
["Atenção ao ritmo","Ao caminhar ou subir escadas, perceba até onde o movimento é natural e confortável. Mantenha um ritmo tranquilo."],
["Uma prática que cabe na agenda","Repita a atividade que você conseguiu encaixar com mais facilidade no seu dia."],
["Constância antes de velocidade","Escolha uma atividade leve e agradável para fazer com a FlexTech, sem se preocupar com a velocidade."],
["Balanço da segunda semana","Relembre os dias em que conseguiu manter o hábito. Observe o que ajudou e quando foi preciso descansar.","Qual pequena prática funcionou melhor na sua rotina?"],
["Um horário para o seu hábito","Escolha o hábito mais simples de manter, como uma caminhada curta ou uma pausa ativa. Defina um horário para ele."],
["Teste o horário escolhido","Repita a atividade no horário que definiu ontem. Observe como seu corpo responde e se o horário funciona para você."],
["Movimento e descanso","Perceba onde o movimento entrou na sua rotina e reserve um momento para observar a qualidade do seu descanso à noite."],
["Pausa no meio do dia","No meio do dia, faça uma pausa para beber água e se movimentar dentro dos seus limites de conforto."],
["Volte à sua atividade favorita","Faça sua atividade preferida com a FlexTech. Observe como você se sente e o que ficou mais fácil ou ainda merece atenção."],
["Planeje a próxima semana","Reserve na agenda os dias e horários para continuar os hábitos que funcionaram para você.","Que hábito você quer manter depois dos 21 dias?"],
["Compare o início e o fim","Na seção 9 do PDF, dê novas notas de 0 a 10 para mobilidade, disposição, regularidade, descanso e confiança ao se movimentar. Compare com o dia 1.","O que aprendeu? Como se sente hoje? Escolha um hábito para os próximos 30 dias."]
]
;
const weeks=['Consciência e movimento','Mobilidade e consistência','Hábitos que permanecem'];
const completed=new Set();
let current=0;
const days=$('#days');
const number=n=>String(n).padStart(2,'0');
plan.forEach((item,i)=>{
 const b=document.createElement('button');
 b.textContent=i+1;
 b.title='Dia '+(i+1)+' · '+item[0];
 b.onclick=()=>{current=i;renderDay()};
 b.onkeydown=e=>{const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!delta)return;e.preventDefault();current=Math.max(0,Math.min(20,i+delta));renderDay();days.children[current].focus()};
 days.append(b)
});
function renderDay(){
 const [title,text,reflection]=plan[current],week=Math.floor(current/7);
 $('#week').textContent='Semana '+(week+1)+' · '+weeks[week];
 $('#actTitle').textContent='Dia '+number(current+1)+' · '+title;
 $('#actBody').textContent=text;
 $('#reflection').hidden=!reflection;$('#reflection').textContent=reflection||'';
 $('#progress').textContent=completed.size+' de 21 dias';
 $('#bar').value=completed.size;
 $('#prevDay').disabled=current===0;$('#nextDay').disabled=current===20;
 $('#done span').textContent=completed.has(current)?'Desmarcar dia '+(current+1):'Concluir dia '+(current+1);
 $('#done').classList.toggle('marked',completed.has(current));
 $('#clearBox').hidden=true;
 $('#clear').disabled=!completed.size;
 Array.from(days.children).forEach((b,i)=>{
  b.setAttribute('aria-current',current===i?'step':'false');
  b.setAttribute('aria-label',b.title+(completed.has(i)?' · concluído':''));
  b.classList.toggle('finished',completed.has(i));
 })
}
$('#prevDay').onclick=()=>{if(current>0){current--;renderDay()}};
$('#nextDay').onclick=()=>{if(current<20){current++;renderDay()}};
$('#done').onclick=()=>{if(completed.has(current))completed.delete(current);else completed.add(current);renderDay()};
$('#clear').onclick=()=>{$('#clearBox').hidden=false;$('#keep').focus()};
$('#keep').onclick=()=>{$('#clearBox').hidden=true;$('#clear').focus()};
$('#confirmClear').onclick=()=>{completed.clear();current=0;renderDay();days.children[0].focus()};
all('[data-calendar]').forEach(b=>b.onclick=()=>{show($('#planner'));$('#planner').scrollTop=0});
renderDay();
all('[data-order]').forEach(b=>b.onclick=()=>{
 const panel=$('#pedido .picker');panel.scrollIntoView({block:'center'});
 (panel.querySelector('[aria-pressed=true]')||panel.querySelector('.sizes button')).focus({preventScroll:true})
});
$('#shipping').onclick=()=>{for(const id of ['#entrega','#devolucao'])$(id).open=true;$('#entrega').scrollIntoView({block:'start'});$('#entrega summary').focus({preventScroll:true})};
function sticky(){const first=$('.buy [data-buy]').getBoundingClientRect(),last=$('#pedido [data-buy]').getBoundingClientRect();$('#sticky').hidden=first.bottom>0||last.top<innerHeight&&last.bottom>0||$('footer').getBoundingClientRect().top<innerHeight-25}
all('.faq details').forEach(d=>d.addEventListener('toggle',sticky));addEventListener('scroll',sticky,{passive:true});addEventListener('resize',sticky);update();sticky()

document.addEventListener("DOMContentLoaded", () => {
  const stage = document.querySelector("[data-orbit]");
  if (!stage) return;
  const video = stage.querySelector("video");
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const hint = document.querySelector("#orbit-hint");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;
  const automatic = () => !reduced.matches && !connection?.saveData;
  const wrap = n => n - Math.floor(n);
  const count = 46;
  let paused = !automatic(), visible = false, away = false, failed = false;
  let gesture = null, target = null, frame = 0, atlas = null;
  let pending = null, generation = 0, explicitPause = false;
  const duration = () => video.duration || 8;
  const angle = () => pending ?? wrap(video.currentTime / duration());
  const inView = () => visible && !away && !document.hidden && !document.querySelector('dialog[open]');
  const moving = () => inView() && !paused && !gesture && !failed;
  video.defaultMuted = video.muted = true;
  video.defaultPlaybackRate = video.playbackRate = .5;

  function describe() {
    const action = paused ? "Iniciar rotação" : "Pausar rotação";
    stage.setAttribute("aria-label", action + " da FlexTech em 360 graus");
  }
  function update() {
    if (failed) return;
    if (framesOnly){describe();animateFrames();return}
    if (inView() && !video.src && !loading)loadClip();
    if (!video.src)return;
    describe();
    if (!moving()) {
      generation++;
      if (!video.paused) video.pause();
    } else if (video.paused && pending === null) {
      const ticket = ++generation;
      video.playbackRate = .5;
      video.play().catch(() => {
        if (ticket !== generation || !moving()) return;
        paused = true;
        describe();
        hint.textContent = "Toque para girar ou arraste para explorar em 360°";
      });
    }
  }
  function toggle() {
    paused = !paused;
    explicitPause = paused;
    hint.textContent = paused ? "Toque para retomar ou arraste para explorar em 360°" : "Arraste para explorar em 360°";
    update();
  }
// A resposta HTTP pode não aceitar buscas. Carregar o MP4 uma única vez
  // ao entrar na seção e usar uma fonte local com acesso a qualquer quadro.
  let loading=false, alternate=false, clipURL=null, framesOnly=false, ticker=0;
  function releaseClip(){
    if(clipURL) URL.revokeObjectURL(clipURL);
    clipURL=null;
  }
  window.addEventListener('pagehide',e=>{if(!e.persisted)releaseClip()});
  async function loadClip(){
    if(loading)return;
    const src=alternate?video.dataset.original:video.dataset.src;
    video.preload='auto';
    if(!/^https?:$/.test(location.protocol)||src.startsWith('data:')){
      video.src=src;return;
    }
    loading=true;
    try{
      const response=await fetch(src,{mode:'same-origin',redirect:'error'});
      if(!response.ok)throw Error('MP4');
      const file=await response.blob();
      if(!file.size)throw Error('MP4');
      releaseClip();
      clipURL=URL.createObjectURL(file);
      video.src=clipURL;
    }catch{
      if(!alternate && video.dataset.original){
        alternate=true;loading=false;
        return loadClip();
      }
      useFrames();
    }finally{loading=false}
    update();
  }
  // Último recurso para navegadores que não decodificam uma posição solicitada.
  function animateFrames(){
    clearTimeout(ticker);
    if(!moving())return;
    ticker=setTimeout(()=>{
      if(!moving())return;
      pending=wrap(pending+1/count);
      paint();animateFrames();
    },16000/count);
  }
  function useFrames(){
    pending=angle();
    framesOnly=true;
    generation++;
    video.pause();
    loadAtlas();paint();update();
  }

  function seek() {
    if (pending === null)return;
    if (framesOnly){useFrames();return}
    if (!video.readyState)return;
    // O centro de cada passo corresponde ao mesmo ângulo da folha.
    video.currentTime = wrap(pending + .5 / 184) * duration();
  }
  function commit(turn) {
    pending = wrap(turn);
    seek();
  }
  video.addEventListener("loadedmetadata", () => {
    video.playbackRate = duration() / 16;
    seek();
  });
  video.addEventListener("seeked", () => {
    if (video.seeking || pending === null) return;
    const distance = Math.abs(wrap(video.currentTime / duration()) - pending);
    if (Math.min(distance,1-distance) > 1/count) {
      // A mídia não aplicou o salto. Manter o quadro em vez de revelar o início.
      useFrames();
      return;
    }
    pending = null;
    if (!gesture) canvas.hidden = true;
    update();
  });
  video.addEventListener("playing", () => { if (!moving()) update(); });
  video.addEventListener("error", () => {
    if (video.dataset.original && !alternate) {
      generation++;
      alternate=true;
      loadClip();
      update();
      return;
    }
    failed = true;
    stage.setAttribute("aria-disabled", "true");
    stage.setAttribute("aria-label", "Visualização em 360 graus indisponível");
    hint.textContent = "Visualização indisponível. Explore os detalhes da peça nas abas.";
    loadAtlas();
    target = 0;
    paint();
  });

  function paint() {
    frame = 0;
    if (!ctx || !atlas?.naturalWidth || (target === null && pending === null)) return;
    const tile = Math.round((target ?? pending) * count) % count;
    ctx.drawImage(atlas, (tile % 8) * 320, Math.floor(tile / 8) * 270,
      320, 270, 0, 0, 320, 270);
    canvas.hidden = false;
  }
  function loadAtlas() {
    if (!ctx || atlas) return;
    atlas = new Image();
    atlas.decoding = "async";
    atlas.onload = () => { if ((target !== null || pending !== null) && (gesture || pending !== null || failed) && !frame) frame = requestAnimationFrame(paint); };
    atlas.src = canvas.dataset.frames;
  }
  function start(e) {
    if (!e.isPrimary || e.button !== 0 || gesture || failed) return;
    gesture = {id:e.pointerId, x:e.clientX, y:e.clientY, time:e.timeStamp,
      width:Math.max(1, stage.clientWidth), angle:angle(), dragging:false};
    stage.setPointerCapture(e.pointerId);
    update();
    loadAtlas();
  }
  function move(e) {
    if (gesture?.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) return end(e, true);
      gesture.dragging = true;
    }
    target = wrap(gesture.angle - dx / gesture.width);
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function end(e, cancel = false) {
    if (!gesture || (e && gesture.id !== e.pointerId)) return;
    const saved = gesture;
    gesture = null;
    if (stage.hasPointerCapture(saved.id)) stage.releasePointerCapture(saved.id);
    cancelAnimationFrame(frame);
    frame = 0;
    if (!cancel && saved.dragging) {
      paint();
      commit(Math.round(target * count) / count);
      if (automatic()) paused = explicitPause = false;
      hint.textContent = "Arraste para explorar em 360°";
    } else if (pending === null) canvas.hidden = true;
    target = null;
    if (!cancel && !saved.dragging && e.timeStamp - saved.time < 320) toggle();
    else update();
  }
  stage.addEventListener("pointerdown", start);
  stage.addEventListener("pointermove", move, {passive:true});
  stage.addEventListener("pointerup", e => end(e));
  for (const event of ["pointercancel", "lostpointercapture"])
    stage.addEventListener(event, e => end(e, true));
  stage.addEventListener("click", e => { if (!failed && !gesture && e.detail === 0) toggle(); });
  stage.addEventListener("keydown", e => {
    if (failed || gesture || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) toggle();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      commit(angle() + (e.key === "ArrowRight" ? 1 : -1) / count);
    }
  });

  function refresh() {
    if (framesOnly && inView())loadAtlas();
    if (!inView()) {
      end(null, true);
      if (!failed) atlas = null;
    }
    update();
  }
  function preference() {
    paused = explicitPause || !automatic();
    update();
  }
  reduced.addEventListener("change", preference);
  connection?.addEventListener?.("change", preference);
  document.addEventListener("visibilitychange", refresh);
  new MutationObserver(refresh).observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
  window.addEventListener("pagehide", () => { away = true; refresh(); });
  window.addEventListener("pageshow", () => { away = false; refresh(); });
  window.addEventListener("blur", () => end(null, true));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(stage);
  } else {
    const check = () => {
      const r = stage.getBoundingClientRect();
      visible = r.bottom > 0 && r.top < window.innerHeight;
      refresh();
    };
    window.addEventListener("scroll", check, {passive:true});
    window.addEventListener("resize", check);
    check();
  }
});

})();