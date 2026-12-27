(function(){
 'use strict';
 var form=document.getElementById('quote-form');
 if(!form)return;
 form.querySelectorAll('.options').forEach(function(group){var input=group.querySelector('input');if(input)group.dataset.kind=input.name;});

 // A bounded native picker avoids keyboard entry and accidental 13 instead of 3.
 function quantityButton(text,label,action){var b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.addEventListener('click',action);return b;}



 var activePosition=null;
 function releasePosition(){activePosition=null;document.documentElement.classList.remove('calc-position-hold');}
 function beginPosition(anchor){
  if(activePosition&&activePosition.anchor===anchor)return activePosition;
  var hold={anchor:anchor,top:anchor.getBoundingClientRect().top,x:window.scrollX,y:window.scrollY,service:anchor.matches('#carry-option,#deliveryOpt,#installOpt,#quick-install')};
  document.documentElement.classList.add('calc-position-hold');activePosition=hold;return hold;
 }
 function restorePosition(hold){
  if(activePosition!==hold||!hold.anchor.isConnected)return;
  var top=hold.service?hold.y:window.scrollY+hold.anchor.getBoundingClientRect().top-hold.top;
  if(Math.abs(window.scrollY-top)>0.5)window.scrollTo({top:top,left:hold.x,behavior:'instant'});
 }
 function revealService(panel){
  if(!panel||panel.hidden)return;
  var viewport=window.visualViewport,top=(viewport?viewport.offsetTop:0)+96;
  // The address may be above the quick installation button after calculation.
  var delta=panel.getBoundingClientRect().top-top;
  if(panel.id!=='delivery-address-panel')delta=Math.max(0,delta);
  if(Math.abs(delta)>2)window.scrollTo({top:window.scrollY+delta,left:window.scrollX,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 function settlePosition(hold){
  restorePosition(hold);
  requestAnimationFrame(function(){restorePosition(hold);requestAnimationFrame(function(){
   restorePosition(hold);if(!hold.service&&activePosition===hold)releasePosition();
  });});
  if(hold.service){
   // Mobile focus/scroll anchoring can run after the checkbox change event.
   [80,180].forEach(function(delay){setTimeout(function(){restorePosition(hold);},delay);});
   setTimeout(function(){if(activePosition!==hold)return;restorePosition(hold);releasePosition();revealService(hold.reveal);},280);
  }
 }
 form.addEventListener('pointerdown',function(e){
  releasePosition();
  var quickButton=e.target.closest('[data-quick-light],#quick-install');
  var label=e.target.closest('label');
  if(quickButton)beginPosition(quickButton);
  else if(label&&label.querySelector('input[type="radio"]:not(:disabled),input[type="checkbox"]:not(:disabled)'))beginPosition(label);
 },true);
 form.addEventListener('keydown',function(e){
  if(e.key===' '&&e.target.matches('#carry-enabled,input[name="option"][value="delivery"],input[name="option"][value="install"]'))beginPosition(e.target.closest('label'));
  else if(e.key==='Tab'||e.key==='PageDown'||e.key==='PageUp'||e.key.indexOf('Arrow')===0)releasePosition();
 },true);
 // Respect deliberate scrolling and new interactions while a correction is pending.
 window.addEventListener('wheel',releasePosition,{passive:true});
 window.addEventListener('touchmove',releasePosition,{passive:true});
 document.addEventListener('pointerdown',function(e){if(!form.contains(e.target))releasePosition();},true);
 form.addEventListener('change',function(e){
  if(activePosition&&activePosition.anchor.id==='quick-install'&&e.target.matches('input[name="option"][value="install"]'))return;
  if(e.target.matches('input[type="radio"],input[type="checkbox"],select'))beginPosition(e.target.closest('label')||e.target);
 },true);
 form.addEventListener('change',function(e){
  if(!activePosition)return;
  if(e.target.checked&&e.target.matches('#carry-enabled,input[name="option"][value="delivery"],input[name="option"][value="install"]'))activePosition.reveal=document.getElementById(e.target.id==='carry-enabled'?'carry-fields':'delivery-address-panel');
  settlePosition(activePosition);
 });
 form.addEventListener('click',function(){if(activePosition)settlePosition(activePosition);});


 // Live preview visit: same arrival-based hold and cancellable return as the Stavropol site.
 const stage=document.querySelector('.calculator .calc-preview');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const PREVIEW_HOLD_MS=1500;
 let visit=null;
 /* One cancellable preview visit; keep the exact on-screen position of the chosen control. */
let previewBackButton=null;
function getPreviewBackButton(){
 if(previewBackButton)return previewBackButton;
 previewBackButton=document.createElement('button');
 previewBackButton.id='return-to-calculator';previewBackButton.type='button';
 previewBackButton.textContent='← Назад к выбору';
 previewBackButton.setAttribute('aria-label','Вернуться к выбранной настройке зеркала');
 previewBackButton.style.cssText='position:fixed;z-index:90;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);padding:12px 18px;border:1px solid #fff;border-radius:10px;background:#173d34;color:#fff;box-shadow:0 4px 18px #0003;font:600 16px/1.3 sans-serif;cursor:pointer';
 previewBackButton.hidden=true;
 previewBackButton.addEventListener('click',()=>returnFromPreview(visit));
 document.body.appendChild(previewBackButton);
 return previewBackButton;
}
function placePreviewBackButton(){
 if(!previewBackButton||previewBackButton.hidden)return;
 const bars=[document.querySelector('.quickbar'),document.querySelector('.action-bar')];
 let obstruction=0;
 bars.forEach(function(bar){
   if(!bar)return;
   const css=getComputedStyle(bar);
   if(css.display==='none'||css.position!=='fixed')return;
   const rect=bar.getBoundingClientRect();
   obstruction=Math.max(obstruction,Math.max(0,window.innerHeight-rect.top));
 });
 previewBackButton.style.bottom=(obstruction+12)+'px';
}
function captureOrigin(origin){
 const anchor=origin?.closest('label')||origin||null;
 return {anchor,offset:anchor?.getBoundingClientRect().top??0,top:window.scrollY,x:window.scrollX};
}
function stopVisit(){
 if(!visit)return;
 const current=visit;visit=null;
 clearTimeout(current.timer);cancelAnimationFrame(current.frame);
 if(current.savedStyle){
   document.documentElement.style.scrollBehavior=current.savedStyle.behavior;
   document.documentElement.style.overflowAnchor=current.savedStyle.anchor;
 }
 if(previewBackButton)previewBackButton.hidden=true;
}
function cancelForUser(event){
 if(event.target?.closest?.('#return-to-calculator'))return;
 if(event.type==='keydown'&&!['Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End','Escape',' '].includes(event.key))return;
 stopVisit();
}
['wheel','touchstart','touchmove','pointerdown','keydown'].forEach(type=>window.addEventListener(type,cancelForUser,{capture:true,passive:true}));
window.addEventListener('resize',placePreviewBackButton);
window.addEventListener('pagehide',stopVisit);
document.addEventListener('focusin',event=>{if(event.target.matches('#width,#height,#height2'))stopVisit();});
function scrollWithinVisit(current,target,done){
 if(visit!==current)return;
 const start=window.scrollY,top=Math.max(0,Math.min(document.documentElement.scrollHeight-window.innerHeight,target));
 const delta=top-start,duration=Math.min(680,Math.max(420,Math.abs(delta)*.32));
 if(reduced.matches||Math.abs(delta)<2){window.scrollTo({top,left:current.position.x,behavior:'instant'});done();return;}
 let began=null;
 function step(now){
   if(visit!==current)return;
   if(began===null)began=now;
   const t=Math.min(1,(now-began)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
   window.scrollTo({top:start+delta*ease,left:current.position.x,behavior:'instant'});
   if(t<1)current.frame=requestAnimationFrame(step);else done();
 }
 current.frame=requestAnimationFrame(step);
}
function returnFromPreview(current){
 if(!current||visit!==current||current.returning)return;
 current.returning=true;clearTimeout(current.timer);cancelAnimationFrame(current.frame);
 if(previewBackButton)previewBackButton.hidden=true;
 if(!current.savedStyle){stopVisit();return;}
 const position=current.position;
 const target=position.anchor?.isConnected&&position.anchor.getClientRects().length
  ?window.scrollY+position.anchor.getBoundingClientRect().top-position.offset:position.top;
 scrollWithinVisit(current,target,stopVisit);
}

 function focusPreview(origin){
  if(!stage||window.MIRROR_APP_MODE||document.body.classList.contains('personal-mode')||window.parent!==window)return;
  const position=captureOrigin(origin);
  stopVisit();
  const current={position,timer:0,frame:0,savedStyle:null,returning:false};
  visit=current;
  current.frame=requestAnimationFrame(()=>{if(visit!==current)return;
   current.frame=requestAnimationFrame(()=>{if(visit!==current)return;
    releasePosition();
    const root=document.documentElement;
    current.savedStyle={behavior:root.style.scrollBehavior,anchor:root.style.overflowAnchor};
    root.style.scrollBehavior='auto';root.style.overflowAnchor='none';
    const top=stage.getBoundingClientRect().top+window.scrollY-18;
    if(Math.abs(top-window.scrollY)<75){stopVisit();return;}
    const button=getPreviewBackButton();button.hidden=false;placePreviewBackButton();
    scrollWithinVisit(current,top,()=>{
     if(visit===current)current.timer=setTimeout(()=>returnFromPreview(current),PREVIEW_HOLD_MS);
    });
   });
  });
 }
 const previewNames=new Set(['shape','material','light','light-mode','light-type','clr','mirror-sand','face-frame','facet']);
 // Legacy frame photos must not replace the live mirror when a frame is selected.
 document.addEventListener('click',event=>{
  if(event.target.matches('#quote-form input[name="face-frame"]'))event.stopPropagation();
 },true);
 form.addEventListener('change',event=>{
  const input=event.target;
  if(!event.isTrusted||input.disabled)return;
  const visualRadio=input.type==='radio'&&previewNames.has(input.name);
  const visualDetail=input.id==='atelier-stripe-layout'||input.id==='owner-side-preset'||input.id?.startsWith('owner-side-')||input.id==='shelf-enabled'||input.classList.contains('atelier-size-slider');
  if(visualRadio||visualDetail)focusPreview(input);
 });
 form.addEventListener('click',event=>{
  const button=event.target.closest('.stepper-btn');
  if(button&&!button.disabled)focusPreview(button);
 });

 // The same controls and pricing path as the main light selector; no copy of rates.
 var quick=document.createElement('section');quick.id='quick-light';quick.className='quick-light';
 var title=document.createElement('p');title.textContent='Сравнить стоимость';quick.appendChild(title);
 var choices=document.createElement('div');choices.className='quick-light-options';choices.setAttribute('role','group');choices.setAttribute('aria-label','Подсветка и установка для расчёта');
 ['on','off'].forEach(function(value){var b=quantityButton(value==='on'?'С подсветкой':'Без подсветки',value==='on'?'Рассчитать с подсветкой':'Рассчитать без подсветки',function(){
  var position=beginPosition(this);
  var mode=form.querySelector('input[name="light-mode"]:checked');
  var radio=mode?form.querySelector('input[name="light-mode"][value="'+(value==='off'?'off':mode.value==='off'?'floating':mode.value)+'"]'):form.querySelector('input[name="light"][value="'+value+'"]');
  var changed=!radio.checked;
  radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));syncLight();window.calculateMirrorInPlace();
  settlePosition(position);
  if(changed)focusPreview(this);
 });b.dataset.quickLight=value;choices.appendChild(b);});quick.appendChild(choices);var quantityField=document.getElementById('quantity-field');if(quantityField)quantityField.before(quick);else form.querySelector('button[type="submit"]').before(quick);
 function syncLight(){var selected=form.querySelector('input[name="light"]:checked');choices.querySelectorAll('[data-quick-light]').forEach(function(b){b.setAttribute('aria-pressed',String(selected&&selected.value===b.dataset.quickLight));});}
 var installation=form.querySelector('input[name="option"][value="install"]');
 var installButton=quantityButton('Установить','Включить или выключить установку',function(){
  var position=beginPosition(this);
  installation.checked=!installation.checked;installation.dispatchEvent(new Event('change',{bubbles:true}));
  syncInstall();window.calculateMirrorInPlace();
  if(installation.checked)position.reveal=document.getElementById('delivery-address-panel');
  settlePosition(position);
 });installButton.id='quick-install';choices.appendChild(installButton);
 function syncInstall(){installButton.setAttribute('aria-pressed',String(installation.checked));}
 form.addEventListener('change',function(e){if(e.target.name==='light')syncLight();if(e.target===installation)syncInstall();});syncLight();syncInstall();

 var guides=document.createElement('div');guides.id='scroll-down-guides';
 ['left','right'].forEach(function(side){var button=quantityButton('↓','Прокрутить вниз: ниже есть дополнительные настройки',function(){
  var viewport=window.visualViewport?window.visualViewport.height:window.innerHeight;
  window.scrollBy({top:Math.max(180,Math.round(viewport*0.65)),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 });button.className='scroll-guide scroll-guide-'+side;button.title='Прокрутить вниз';var caption=document.createElement('small');caption.textContent='Прокрутите вниз';button.appendChild(caption);guides.appendChild(button);});document.body.appendChild(guides);
 function updateGuides(){var bottom=document.documentElement.scrollHeight-(window.scrollY+window.innerHeight);guides.hidden=bottom<100;}
 window.addEventListener('scroll',updateGuides,{passive:true});window.addEventListener('resize',updateGuides);
 document.addEventListener('focusin',updateGuides);document.addEventListener('focusout',function(){setTimeout(updateGuides,0);});
 if(window.ResizeObserver)new ResizeObserver(updateGuides).observe(document.body);updateGuides();
})();

