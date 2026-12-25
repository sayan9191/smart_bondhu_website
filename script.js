const FALLBACK_FAQS=[
{question:'How do I submit an enquiry?',answer:'Choose a service or tell us your requirement, add a few details, and submit. Our team will review it and contact you with the appropriate next step.'},
{question:'How does Smart Bondhu pricing work?',answer:'Pricing depends on the service. We label services clearly as fixed price, fixed + parts, inspection + quote, area based or recurring.'},
{question:'Can I request multiple services?',answer:'Yes. Mention all the things you need in the requirement step and we will help organise the right follow-up.'},
{question:'Do you provide inspection-based services?',answer:'Yes. For issues that need a professional assessment, the final pricing is shared after inspection.'},
{question:'Can I upload photos of the problem?',answer:'Yes. The enquiry flow includes an optional photo or video upload field to help us understand your requirement faster.'},
{question:'Can I track my enquiry?',answer:'Yes. Use Track enquiry with your enquiry ID and mobile number to view the next expected action.'}
];

let categories=window.SB_CATALOG||[];
let faqs=FALLBACK_FAQS.slice();

function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function loadScript(src){
  return new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src=src;
    s.onload=()=>resolve(true);
    s.onerror=()=>reject(new Error(src));
    document.head.appendChild(s);
  });
}
async function getSb(){
  if(!window.SB_CONFIG||!(window.SB_CONFIG.supabaseAnonKey||'').trim()||String(window.SB_CONFIG.supabaseAnonKey).startsWith('PASTE_')){
    window.SB_CONFIG={
      supabaseUrl:'https://fecohhbsklscltyixzru.supabase.co',
      supabaseAnonKey:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZlY29oaGJza2xzY2x0eWl4enJ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk3NDg1MDksImV4cCI6MjEwNTMyNDUwOX0.LoauqH6LdxaxCCbv_orzRsc3Xdp4FANxJvO8N2-4l1k'
    };
  }
  const cfg=window.SB_CONFIG;
  const key=(cfg.supabaseAnonKey||'').trim();
  if(!window.supabase){
    const urls=[
      'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js',
      'https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js'
    ];
    for(const src of urls){
      try{await loadScript(src);if(window.supabase)break}catch(e){}
    }
  }
  if(!cfg.supabaseUrl||!key||!window.supabase)return null;
  if(!window._sb)window._sb=window.supabase.createClient(cfg.supabaseUrl,key);
  return window._sb;
}

function renderSite(){
  const faqEl=document.getElementById('accordion');
  if(faqEl)faqEl.innerHTML=faqs.map(f=>`<div class="faq-item"><button class="faq-question" onclick="this.parentElement.classList.toggle('open')">${esc(f.question)} <span>+</span></button><div class="faq-answer">${esc(f.answer)}</div></div>`).join('');
}

async function loadFromSupabase(){
  const sb=await getSb();
  if(!sb){renderSite();return}
  try{
    const {data:faqRows}=await sb.from('faqs').select('*').eq('active',true).order('sort_order');
    if(faqRows?.length)faqs=faqRows;
  }catch(err){console.warn('Supabase load skipped',err)}
  renderSite();
}

window.addEventListener('scroll',()=>document.getElementById('nav')?.classList.toggle('scrolled',scrollY>20));
function toggleMenu(){document.getElementById('mobileMenu').classList.toggle('open')}
document.getElementById('mobileMenu')?.addEventListener('click',e=>{if(e.target.closest('a,button'))document.getElementById('mobileMenu').classList.remove('open')});
function openModal(content){document.getElementById('modalContent').innerHTML=content;document.getElementById('modal').classList.add('show')}
function closeModal(){document.getElementById('modal').classList.remove('show')}
document.getElementById('modal')?.addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
document.querySelectorAll('.quote-trigger').forEach(b=>b.addEventListener('click',()=>showEnquiry()));

function showEnquiry(chosen,about){
  const names=categories.map(c=>c.name);
  openModal(`<div class="form-step active"><p class="eyebrow"><span></span> Step 1 of 3</p><h2>What can we help<br>you with?</h2><p class="modal-sub">Choose a service to start your enquiry.</p><div class="choice-grid">${names.map(n=>`<button class="choice${n===chosen?' selected':''}" onclick="selectChoice(this)">${esc(n)}</button>`).join('')}</div><div class="form-actions"><span class="form-count">A few simple questions. No commitment.</span><button class="button" onclick="nextStep(1)">Continue <span>→</span></button></div></div><div class="form-step"><p class="eyebrow"><span></span> Step 2 of 3</p><h2>Tell us a little more.</h2><p class="modal-sub">Not sure of the technical details? Describe the problem in your own words.</p><label>Your requirement <i class="req">*</i></label><textarea id="requirement" required placeholder="Describe your requirement or the problem you are facing."></textarea><label>Have photos or a video? <small>(optional)</small></label><input type="file" accept="image/*,video/*"><div class="form-actions"><button class="text-btn" onclick="backStep(0)">← Back</button><button class="button" onclick="nextStep(2)">Continue <span>→</span></button></div></div><div class="form-step"><p class="eyebrow"><span></span> Step 3 of 3</p><h2>Where should we<br>follow up?</h2><p class="modal-sub">Name and mobile number are required so our team can reach you.</p><label>Your name <i class="req">*</i></label><input id="name" required placeholder="Name"><label>Mobile number <i class="req">*</i></label><input id="phone" type="tel" inputmode="numeric" maxlength="10" required placeholder="10-digit mobile number"><div class="form-actions"><button class="text-btn" onclick="backStep(1)">← Back</button><button class="button" onclick="submitEnquiry()">Submit enquiry <span>→</span></button></div></div>`);
  limitPhoneInput(document.getElementById('phone'));
  if(about)document.getElementById('requirement').value='I need: '+about;
}
function selectChoice(el){document.querySelectorAll('.choice').forEach(x=>x.classList.remove('selected'));el.classList.add('selected');const ta=document.getElementById('requirement');if(ta)ta.placeholder=serviceHint(el.textContent.trim())}
function serviceHint(s){
  const c=categories.find(x=>x.name===s);
  return c?`For example: I need ${c.services[0].name}.`:'Describe your requirement or the problem you are facing.';
}
function validateRequirement(){const v=document.getElementById('requirement')?.value.trim()||'';if(!v){alert('Please describe your requirement before continuing.');return false}return true}
function digitsOnly(v){return String(v||'').replace(/\D/g,'').slice(0,10)}
function limitPhoneInput(el){
  if(!el||el.dataset.phoneBound)return;
  el.dataset.phoneBound='1';
  el.setAttribute('maxlength','10');
  el.setAttribute('inputmode','numeric');
  el.setAttribute('pattern','[6-9][0-9]{9}');
  el.setAttribute('autocomplete','tel');
  const clamp=()=>{el.value=digitsOnly(el.value)};
  el.addEventListener('input',clamp);
  el.addEventListener('blur',clamp);
  el.addEventListener('paste',e=>{
    e.preventDefault();
    const pasted=(e.clipboardData||window.clipboardData).getData('text');
    el.value=digitsOnly(pasted);
  });
  el.addEventListener('keydown',e=>{
    const ok=['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End','Enter'];
    if(ok.includes(e.key)||e.ctrlKey||e.metaKey)return;
    if(!/^\d$/.test(e.key))e.preventDefault();
    if(/^\d$/.test(e.key)&&digitsOnly(el.value).length>=10&&el.selectionStart===el.selectionEnd)e.preventDefault();
  });
}
function validateContact(){
  const name=document.getElementById('name')?.value.trim()||'';
  const phone=digitsOnly(document.getElementById('phone')?.value);
  const el=document.getElementById('phone');
  if(el)el.value=phone;
  let err='';
  if(!name)err+='Please enter your name.\n';
  if(!phone)err+='Please enter your mobile number.\n';
  else if(phone.length!==10)err+='Mobile number must be exactly 10 digits.\n';
  else if(!/^[6-9]\d{9}$/.test(phone))err+='Enter a valid 10-digit Indian mobile number.\n';
  if(err){alert(err);return false}
  return true;
}
function nextStep(n){if(n===2&&!validateRequirement())return;const steps=document.querySelectorAll('.form-step');steps.forEach(x=>x.classList.remove('active'));steps[n].classList.add('active')}
function backStep(n){if(n===0){const ta=document.getElementById('requirement');if(ta)ta.value='';const f=document.querySelector('.form-step input[type=file]');if(f)f.value=''}nextStep(n)}

async function submitEnquiry(){
  if(!validateRequirement()||!validateContact())return;
  const name=document.getElementById('name')?.value.trim()||'';
  const phone=digitsOnly(document.getElementById('phone')?.value);
  const requirement=document.getElementById('requirement')?.value.trim()||'';
  const service=document.querySelector('.choice.selected')?.textContent.trim()||'General enquiry';
  const sb=await getSb();
  if(!sb){
    alert('Could not connect to Smart Bondhu. Check your internet connection and try again.');
    return;
  }
  const enquiry_code='SB-'+Math.floor(100000+Math.random()*899999);
  const payload={enquiry_code,name,phone,service,requirement,status:'new'};
  let saved=enquiry_code;
  const rpc=await sb.rpc('submit_enquiry',{p_name:name,p_phone:phone,p_service:service,p_requirement:requirement});
  if(rpc.error){
    const ins=await sb.from('enquiries').insert(payload);
    if(ins.error){
      alert('Could not save your enquiry.\n\n'+(rpc.error.message||ins.error.message||'Please try again.'));
      console.error(rpc.error,ins.error);
      return;
    }
  }else if(rpc.data){
    saved=rpc.data;
  }
  const id=saved;
  openModal(`<p class="eyebrow"><span></span> Enquiry submitted</p><h2>Your enquiry is with <em>Smart Bondhu.</em></h2><p class="modal-sub">Thank you${name?', '+esc(name):''}! Our team will review your enquiry and contact you on ${esc(phone)} shortly.</p><div class="confirmation"><b>${esc(id)}</b><span>Your enquiry ID · save it to track your request</span></div><div class="service-detail"><div class="detail-meta"><span>${esc(service)}</span><span>Expected next step: Review & follow-up</span></div></div><div class="enquiry-brief"><b>Your requirement:</b><span>${esc(requirement)}</span></div><button class="button" onclick="closeModal()">Done <span>→</span></button>`);
}

function showTrack(){openModal(`<p class="eyebrow"><span></span> Enquiry support</p><h2>Track your enquiry.</h2><p class="modal-sub">Enter your enquiry ID and mobile number to see the expected next step.</p><label>Enquiry ID</label><input id="trackId" placeholder="e.g. SB-123456"><label>Mobile number</label><input id="trackPhone" type="tel" inputmode="numeric" maxlength="10" placeholder="10-digit mobile number"><div class="form-actions"><span></span><button class="button" onclick="trackEnquiry()">Track enquiry <span>→</span></button></div><div id="trackOutput"></div>`);limitPhoneInput(document.getElementById('trackPhone'))}
async function trackEnquiry(){
  const id=document.getElementById('trackId').value.trim();
  const phone=(document.getElementById('trackPhone')?.value||'').replace(/[\s-]/g,'');
  const out=document.getElementById('trackOutput');
  const sb=await getSb();
  if(sb&&id&&phone){
    const {data,error}=await sb.rpc('track_enquiry',{code:id,mobile:phone});
    if(!error&&data?.length){
      const row=data[0];
      out.innerHTML=`<div class="track-result"><b>${esc(row.enquiry_code)}</b><br><span>Status: ${esc(row.status)}. Service: ${esc(row.service)}. A Smart Bondhu team member will follow up with the appropriate next step.</span></div>`;
      return;
    }
  }
  out.innerHTML=`<div class="track-result"><b>${esc(id||'SB-XXXXXX')}</b><br><span>We’re ready to review your requirement. A Smart Bondhu team member will follow up with the appropriate next step.</span></div>`;
}

function quickSearch(value){document.getElementById('serviceSearch').value=value;searchService()}
// Everyday words that are not written in the service names.
const SEARCH_WORDS={plumber:'plumb',carwash:'car wash',cook:'cook',chef:'cook',maid:'clean',cleaner:'clean',gardener:'garden',shift:'shifting',mover:'shifting',packers:'shifting',light:'bulb',toilet:'commode',drain:'block',bathroom:'plumb',scooter:'bike'};
function searchService(){
  const input=document.getElementById('serviceSearch'),q=input.value.trim();
  if(!q){input.focus();return}
  const typed=q.toLowerCase();
  const words=[typed,...typed.split(/\s+/).filter(w=>w.length>2)].map(w=>SEARCH_WORDS[w]||w);
  const score=v=>{const name=v.name.toLowerCase(),all=(name+' '+v.category.name+' '+(v.category.description||'')).toLowerCase();return words.reduce((n,w)=>n+(name.includes(w)?2:all.includes(w)?1:0),0)};
  const hits=allServices().map(v=>[score(v),v]).filter(h=>h[0]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(h=>h[1]);
  if(!hits.length)return openModal(`<p class="eyebrow"><span></span> Smart match</p><h2>Not sure yet?<br><em>We’ll help.</em></h2><p class="modal-sub">We couldn’t find an exact match for “${esc(q)}”. Tell us what’s happening and our team will guide you to the right service.</p><div class="form-actions"><button class="text-btn" onclick="closeModal()">Close</button><button class="button" onclick="showEnquiry()">Send an enquiry <span>→</span></button></div>`);
  openModal(`<p class="eyebrow"><span></span> Smart match</p><h2>We found<br><em>help for you.</em></h2><p class="modal-sub">Services for “${esc(q)}”</p><div class="rate-rows">${hits.map(v=>`<button type="button" class="rate-row" data-service="${esc(v.id)}"><span>${esc(v.name)}<small>${esc(v.category.name)}</small></span><strong>${priceOf(v)}</strong></button>`).join('')}</div><div class="form-actions"><button class="text-btn" onclick="closeModal()">Keep exploring</button><button class="button" onclick="showEnquiry()">Send enquiry <span>→</span></button></div>`);
}
document.getElementById('serviceSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter')searchService()});
function showContact(){openModal(`<p class="eyebrow"><span></span> Contact Smart Bondhu</p><h2>Let’s solve it<br><em>together.</em></h2><p class="modal-sub">Share your service requirement and our team will contact you shortly.</p><div class="contact-card"><b>Call us</b><span><a href="tel:+918910754862" style="color:var(--green);font-weight:600;font-size:16px">+91 89107 54862</a><br>Monday – Sunday · 9 AM – 8 PM</span></div><div class="contact-card"><b>Visit us</b><span>Samali Ghosh Para, P.O. Nahazari<br>P.S. Bishnupur, Kolkata — 700104</span></div><div class="map-frame"><iframe src="https://maps.google.com/maps?q=Samali%20Ghosh%20Para%2C%20Nahazari%2C%20Bishnupur%2C%20Kolkata%2C%20West%20Bengal%20%20700104&z=14&output=embed" width="100%" height="220" style="border:0;border-radius:10px" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div><div class="form-actions"><a href="tel:+918910754862" class="button" style="display:inline-flex;align-items:center;gap:8px;text-decoration:none;background:var(--green);color:#fff">Call +91 89107 54862</a></div><button class="button" onclick="showEnquiry()" style="margin-top:10px;width:100%">Get a service quote <span>→</span></button>`)}
function showHelp(){openModal(`<p class="eyebrow"><span></span> Need help?</p><h2>We’re here to<br><em>guide you.</em></h2><p class="modal-sub">Not sure which service to choose? Tell us about the problem and we’ll help you find the right next step.</p><button class="button" onclick="showEnquiry()">Start an enquiry <span>→</span></button>`)}
function matchNeed(need){openModal(`<p class="eyebrow"><span></span> Bondhu Match</p><h2>We’ve got a<br><em>good starting point.</em></h2><p class="modal-sub">You selected: “${esc(need)}”</p><div class="search-result"><b>Here’s what happens next</b><br>Tell us a little more in your own words. Smart Bondhu will guide your enquiry to the right service and next step.</div><div class="form-actions"><button class="text-btn" onclick="closeModal()">Choose again</button><button class="button" onclick="showEnquiry()">Continue <span>→</span></button></div>`)}

renderSite();
loadFromSupabase();
