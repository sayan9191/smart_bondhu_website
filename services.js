/* Services, prices and the service area check. They read the same backend as the app,
   so a change made in the Admin app shows here without editing the site. */
const APP_API=(window.SB_CONFIG&&window.SB_CONFIG.backendApi)||'https://eal5zocqpln7howaxskjjvdmcm0asgdb.lambda-url.ap-south-1.on.aws/api/v1';

async function appApi(path,options){
  const r=await fetch(APP_API+path,options);
  const body=await r.json().catch(()=>({}));
  if(!r.ok){
    const first=body.details&&body.details.errors&&body.details.errors[0];
    const error=new Error(first?String(first.msg).replace('Value error, ',''):body.message||'');
    error.status=r.status;
    throw error;
  }
  return body;
}
const rupees=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:0});

/* ---- Service sections: categories, all services with prices, details ---- */
const FIRST_SERVICES=8;
let shownCategory='',showAllServices=false;
const thumb=url=>esc(String(url||'').replace('w=800','w=600'));
const priceOf=v=>`${v.price_is_starting?'From ':''}${rupees(v.base_price)}`;
const pausedTag=x=>x.is_paused?' <span class="rate-paused">Paused</span>':'';
const allServices=()=>categories.flatMap(c=>c.services.map(v=>({...v,category:c})));
const findService=id=>allServices().find(v=>v.id===id);
const findCategory=id=>categories.find(c=>c.id===id);

function renderServices(){
  document.getElementById('categoryGrid').innerHTML=categories.map(c=>{
    const from=Math.min(...c.services.map(v=>Number(v.base_price)));
    return `<button type="button" class="category-card" data-category="${esc(c.id)}"><span class="category-photo" style="background-image:url('${thumb(c.image_url)}')"></span><span class="category-content"><b class="category-name">${esc(c.name)}${pausedTag(c)}</b><span class="category-text">${esc(c.description||'')}</span><span class="category-price">${c.services.length} services · from ${rupees(from)}</span><span class="card-link">See services and prices <i>→</i></span></span></button>`;
  }).join('');
  document.getElementById('serviceFilter').innerHTML=[{id:'',name:'All'},...categories].map(c=>`<button type="button" data-filter="${esc(c.id)}" aria-pressed="${c.id===shownCategory}">${esc(c.name)}</button>`).join('');
  const list=allServices().filter(v=>!shownCategory||v.category.id===shownCategory);
  // With no category chosen, start with one service from each category.
  const mixed=shownCategory?list:[...categories.map(c=>list.find(v=>v.category.id===c.id)).filter(Boolean),...list].filter((v,i,all)=>all.indexOf(v)===i);
  const shown=shownCategory||showAllServices?(shownCategory?mixed:list):mixed.slice(0,FIRST_SERVICES);
  document.getElementById('popularGrid').innerHTML=shown.map(v=>`<button type="button" class="service-card" data-service="${esc(v.id)}"><span class="service-image" style="background-image:url('${thumb(v.image_url||v.category.image_url)}')"></span><small>${esc(v.category.name)}</small><b class="service-name">${esc(v.name)}${pausedTag(v)}</b><span class="service-foot"><strong>${priceOf(v)}</strong><span>Details →</span></span></button>`).join('');
  const more=document.getElementById('showAllBtn');
  more.hidden=Boolean(shownCategory)||list.length<=FIRST_SERVICES;
  more.textContent=showAllServices?'Show fewer services':`Show all ${list.length} services`;
}

function showCategory(id){
  const c=findCategory(id);
  if(!c)return;
  openModal(`<p class="eyebrow"><span></span> Services and prices</p><h2>${esc(c.name)}</h2>${c.description?`<p class="modal-sub">${esc(c.description)}</p>`:''}<div class="rate-rows">${c.services.map(v=>`<button type="button" class="rate-row" data-service="${esc(v.id)}"><span>${esc(v.name)}${pausedTag(v)}</span><strong>${priceOf(v)}</strong></button>`).join('')}</div><button type="button" class="button" data-enquire="${esc(c.name)}">Send enquiry <span>→</span></button>`);
}

function showServiceDetails(id){
  const v=findService(id);
  if(!v)return;
  openModal(`<div class="service-hero" style="background-image:url('${thumb(v.image_url||v.category.image_url)}')"></div><p class="eyebrow"><span></span> ${esc(v.category.name)}</p><h2>${esc(v.name)}</h2><p class="service-price">${priceOf(v)}</p>${v.description?`<p class="service-about">${esc(v.description)}</p>`:''}<div class="form-actions"><button type="button" class="text-btn" data-category="${esc(v.category.id)}">All ${esc(v.category.name)}</button><button type="button" class="button" data-enquire="${esc(v.category.name)}" data-about="${esc(v.name)}">Send enquiry <span>→</span></button></div>`);
}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-service],[data-category],[data-filter],[data-enquire]');
  if(!el)return;
  const d=el.dataset;
  if(d.service)showServiceDetails(d.service);
  else if(d.category)showCategory(d.category);
  else if(d.enquire)showEnquiry(d.enquire,d.about);
  else{shownCategory=d.filter;renderServices()}
});
document.getElementById('showAllBtn').addEventListener('click',()=>{
  showAllServices=!showAllServices;
  renderServices();
  if(!showAllServices)document.getElementById('all-services').scrollIntoView();
});

// The saved copy is on screen already; replace it with the current list.
async function loadServices(){
  try{
    const page=await appApi('/categories?page=1&page_size=100&sort_by=sort_order&sort_order=asc');
    const items=page.items.slice().sort((a,b)=>a.sort_order-b.sort_order);
    const fresh=[];
    for(let i=0;i<items.length;i+=4){
      fresh.push(...await Promise.all(items.slice(i,i+4).map(async c=>({...c,services:(await appApi(`/categories/${encodeURIComponent(c.id)}/catalog`)).sub_categories.flatMap(s=>s.services)}))));
    }
    const filled=fresh.filter(c=>c.services.length);
    if(!filled.length)return;
    categories=filled;
    if(shownCategory&&!findCategory(shownCategory))shownCategory='';
    renderServices();
  }catch(e){console.warn('Showing the saved service list',e)}
}

document.getElementById('pinForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const pin=document.getElementById('pinInput').value.trim();
  const out=document.getElementById('pinResult');
  if(!/^[1-9]\d{5}$/.test(pin)){out.textContent='Enter a valid 6-digit PIN code.';return}
  out.textContent='Checking…';
  try{
    const a=await appApi('/service-areas/check?pincode='+pin);
    if(a.reason!=='OUT_OF_AREA'){
      out.innerHTML=`<p><b>${a.serviceable?`Yes, we serve ${esc(a.area_name)}.`:esc(a.message)}</b></p>`;
      return;
    }
    out.innerHTML=`<p><b>${esc(a.message)}</b></p><p>Leave your number and we will tell you when we reach ${esc(pin)}.</p><div class="pin-row"><input id="waitName" placeholder="Name" maxlength="100" autocomplete="name"><input id="waitPhone" placeholder="Mobile number" autocomplete="tel"><button class="button" type="button" id="waitBtn">Notify me</button></div><p id="waitMsg" role="status"></p>`;
    limitPhoneInput(document.getElementById('waitPhone'));
    document.getElementById('waitBtn').addEventListener('click',()=>joinWaitlist(pin));
  }catch(err){
    out.textContent='Could not check right now. Please try again or call us.';
  }
});

async function joinWaitlist(pincode){
  const btn=document.getElementById('waitBtn'),msg=document.getElementById('waitMsg');
  const phone=digitsOnly(document.getElementById('waitPhone').value);
  if(!/^[6-9]\d{9}$/.test(phone)){msg.textContent='Enter a valid 10-digit mobile number.';return}
  btn.disabled=true;
  try{
    const done=await appApi('/service-areas/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pincode,phone,name:document.getElementById('waitName').value.trim()||null})});
    msg.textContent=done.message;
  }catch(err){
    btn.disabled=false;
    msg.textContent=(err.status&&err.status<500&&err.message)||'Could not save. Please try again.';
  }
}

// The form stays hidden until the backend offers service areas.
appApi('/service-areas').then(()=>{document.getElementById('pinForm').hidden=false}).catch(()=>{});
renderServices();
loadServices();
