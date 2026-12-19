// Public studio settings only. Never add calendar credentials.
const studio = { phone: '', bookingUrl: '', email: 'admont2007@gmail.com' };
const $ = id => document.getElementById(id);
if (studio.phone) {
  $('phone').href = 'tel:' + studio.phone.replace(/[^+0-9]/g,'');
  $('phone').textContent = studio.phone;
  $('phone').hidden = false;
}
if (studio.bookingUrl) {
  $('live').href = studio.bookingUrl;
  $('live').hidden = false;
}
function menu(open) {
  $('nav').classList.toggle('open',open);
  $('menu').setAttribute('aria-expanded',open);
}
$('menu').onclick = () => menu(!$('nav').classList.contains('open'));
$('nav').onclick = () => menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape') menu(false)});

const photos = [
  ['brick','Seniors','Senior leaning in a red brick doorway'],
  ['heart','Friendships','Two friends making a heart against the sky'],
  ['bridge','Seniors','Senior in a ball cap beside a white railing'],
  ['road','Friendships','Friends walking down a country road'],
  ['bench','Seniors','Senior sitting on a park bench in the evening light'],
  ['sunset','Friendships','Four friends watching the sun set over a field'],
  ['lake','Seniors','Senior sitting beside the water'],
  ['senior','Seniors','A collection of outdoor senior portraits'],
  ['mural','Seniors','Senior portrait at the Ellis, Kansas mural']
];
let slides=[photos[5],photos[4],photos[3]], slide=0;
function feature(direction){
  slide=(slide+direction+slides.length)%slides.length;
  const [name,theme,description]=slides[slide];
  $('feature').src=name+'.jpg';
  $('feature').alt=description;
  $('caption').textContent=theme;
}
$('back').onclick=()=>feature(-1);
$('forward').onclick=()=>feature(1);
const viewer=document.querySelector('dialog');
let collection, current;
function display(index){
  current=(index+collection.length)%collection.length;
  const [name,theme,alt]=collection[current];
  $('large').src=name+'.jpg';
  $('large').alt=alt;
  $('counter').textContent=theme+' · '+(current+1)+' / '+collection.length;
  if(!viewer.open) viewer.showModal();
}
function filter(button){
  for(const b of $('filters').children) b.setAttribute('aria-pressed',b===button);
  collection=photos.filter(p=>button.textContent==='All'||p[1]===button.textContent);
  $('grid').replaceChildren(...collection.map(([name,theme,alt],i)=>{
    const b=document.createElement('button'), img=new Image();
    img.alt=alt;
    img.loading='lazy';
    img.src=name+'.jpg';
    b.append(img);
    b.onclick=()=>display(i);
    return b;
  }));
}
for(const b of $('filters').children) b.onclick=()=>filter(b);
filter($('filters').firstElementChild);
$('close').onclick=()=>viewer.close();
$('next').onclick=()=>display(current+1);
$('prev').onclick=()=>display(current-1);
viewer.onkeydown=e=>{
  if(e.key==='ArrowRight') display(current+1);
  if(e.key==='ArrowLeft') display(current-1);
};
let start;
viewer.ontouchstart=e=>start=e.touches[0].clientX;
viewer.ontouchend=e=>{
  const delta=start-e.changedTouches[0].clientX;
  if(Math.abs(delta)>60)display(current+Math.sign(delta));
};

const form=$('request'), fields=form.elements;
const zone='America/Chicago';
const localClock=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function local(d) {
  const p=Object.fromEntries(localClock.formatToParts(d).map(t=>[t.type,t.value]));
  return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;
}
fields.date.min=local(new Date()).slice(0,10);
function update(){
  const question=fields.session.value==='General question';
  for(const field of [fields.date,fields.time]){
    field.required=!question;
    field.disabled=question;
    field.parentElement.hidden=question;
    field.setCustomValidity('');
  }
  fields.note.required=question;
  $('hold').hidden=question;
}
function edit(){
  $('review').hidden=true;
  form.hidden=false;
  $('copy').textContent='Copy message';
  $('draft').textContent='';
  $('mail').removeAttribute('href');
  $('google').removeAttribute('href');
}
$('edit').onclick=()=>{edit();fields.client.focus()};
fields.session.onchange=update;
form.oninput=()=>{fields.time.setCustomValidity('');fields.note.setCustomValidity('')};
document.querySelectorAll('[data-plan]').forEach(a=>a.onclick=()=>{
  edit();
  fields.session.value=a.dataset.plan;
  update();
});
update();
// A local clock reading must match exactly once, including on daylight-saving transitions.
function centralInstant(wall) {
  const matches=['-05:00','-06:00'].map(offset=>new Date(wall+offset))
    .filter(d=>Number.isFinite(+d)&&local(d)===wall);
  return matches.length===1?matches[0]:null;
}
const stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
form.onsubmit=e=>{
  e.preventDefault();
  const {client,email,date,time,session,note}=Object.fromEntries(new FormData(form));
  let subject=session, when='';
  if(date){
    const from=centralInstant(date+'T'+time);
    if(!from||from<=new Date()){
      fields.time.setCustomValidity('Choose a future Central time outside a skipped or repeated hour.');
      fields.time.reportValidity();
      return;
    }
    const minutes=session==='Mini session'?30:60;
    const to=new Date(+from+minutes*60000);
    when='Preferred time: '+from.toLocaleString('en-US',{timeZone:zone,dateStyle:'full',timeStyle:'short'})+' Central';
    subject+=' request for '+date;
    $('google').href='https://calendar.google.com/calendar/render?'+new URLSearchParams({
      action:'TEMPLATE',text:'Tentative — Angela Montgomery Photography',
      dates:stamp(from)+'/'+stamp(to),ctz:zone,
      details:'Personal '+minutes+'-minute hold only. Confirm timing with Angela before attending.'
    });
  } else if(!note.trim()){
    fields.note.setCustomValidity('Please enter your question.');
    fields.note.reportValidity();
    return;
  }
  const message=['Hi Angela,',date?'Could you check availability for '+session.toLowerCase()+'?':'I have a question about your photography.',when,note.trim(),client.trim(),email].filter(Boolean).join('\n\n');
  $('draft').textContent=message;
  $('mail').href='mailto:'+studio.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message);
  form.hidden=true;
  $('review').hidden=false;
  $('review').querySelector('h3').focus();
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('draft').textContent);$('copy').textContent='Copied'}
  catch{window.getSelection().selectAllChildren($('draft'));$('copy').textContent='Use Copy on selected text'}
};

$('filters').hidden=false;
document.querySelector('figcaption').hidden=false;
form.hidden=false;
