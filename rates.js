/* Rate chart and service area check. Both read the same backend as the app,
   so a price or area changed in the Admin app shows here without editing the site. */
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

async function loadRates(){
  const list=document.getElementById('rateList');
  try{
    const page=await appApi('/categories?page=1&page_size=100&sort_by=sort_order&sort_order=asc');
    list.innerHTML=page.items.map(c=>`<details class="rate-group" data-id="${esc(c.id)}"><summary>${esc(c.name)}${c.is_paused?' <span class="rate-paused">Paused</span>':''}</summary><div class="rate-body">${c.description?`<p>${esc(c.description)}</p>`:''}<div class="rate-rows">Loading…</div></div></details>`).join('');
    // "toggle" does not bubble, so listen in the capture phase.
    list.addEventListener('toggle',e=>{if(e.target.open)loadRateGroup(e.target)},true);
  }catch(e){
    list.innerHTML='<p>The rate chart could not load. Please call us for current rates.</p>';
  }
}

async function loadRateGroup(group){
  if(group.dataset.loaded)return;
  group.dataset.loaded='1';
  const box=group.querySelector('.rate-rows');
  try{
    const catalog=await appApi(`/categories/${encodeURIComponent(group.dataset.id)}/catalog`);
    const subs=catalog.sub_categories.filter(s=>s.services.length);
    box.innerHTML=subs.map(s=>`<h4>${esc(s.name)}</h4>`+s.services.map(v=>`<div class="rate-row"><div><b>${esc(v.name)}</b>${v.is_paused?' <span class="rate-paused">Paused</span>':''}${v.description?`<small>${esc(v.description)}</small>`:''}</div><strong>${v.price_is_starting?'From ':''}${rupees(v.base_price)}</strong></div>`).join('')).join('')||'<p>Please contact us for rates.</p>';
  }catch(e){
    delete group.dataset.loaded;
    box.textContent='Could not load. Close and open this group to try again.';
  }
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
loadRates();
