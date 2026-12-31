'use strict';
const data=window.TOUR_DATA, $=id=>document.getElementById(id), q=(s,el=document)=>el.querySelector(s), qa=(s,el=document)=>Array.from(el.querySelectorAll(s));
const t=s=>(window.__TT_I18N__&&window.__TT_I18N__[s])||s;
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const euro=n=>n==null?t('On request'):'€'+Number(n).toLocaleString('en-IE',{minimumFractionDigits:Number.isInteger(Number(n))?0:2,maximumFractionDigits:2});
const images=['e-class','s-class','eqs','v-class'];
const names=['E-Class','S-Class','EQS','V-Class'];
const vehicleIds=['sedan_business','sedan_first','eqs','van_business'];
const tourRouteKeys=['vienna_hallstatt','vienna_salzburg','vienna_wachau','vienna_bratislava','vienna_budapest','vienna_prague','vienna_sightseeing'];
const fmtDate=s=>s?new Date(s+'T12:00:00').toLocaleDateString(document.documentElement.lang||'en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
let mode='transfer', routeTab='transfer', selected=0, preferred=null, step=2, trip={}, contact={}, savedTransfer=null;
let serverQuote=null, quoteLoading=false, quoteError='', requiresEnquiry=false, appliedPromo='', promoMessage='', promoValid=false, submitting=false, bookingResult=null;

const services=[
 {icon:'✈',title:'Vienna Airport Transfer',body:'Flight-tracked meet & greet at VIE, luggage assistance and 60 minutes of free waiting.',url:'airport-transfer',mode:'transfer'},
 {icon:'◷',title:'Hourly Chauffeur',body:'Your dedicated vehicle and chauffeur for meetings, shopping and flexible plans.',url:'hourly-chauffeur',mode:'hourly'},
 {icon:'▤',title:'Corporate Chauffeur',body:'Discreet executive travel, monthly VAT invoicing and dedicated account support.',url:'corporate-chauffeur',mode:'business'},
 {icon:'◇',title:'Event & Group Transport',body:'Coordinated transportation for congresses, weddings and private groups.',url:'event-transportation',mode:'transfer'},
 {icon:'↔',title:'Austria Private Transfers',body:'Private door-to-door journeys to cities and alpine resorts across Austria.',url:'austria-private-transfers',mode:'transfer'},
 {icon:'◎',title:'Private Tours & Day Trips',body:'Discover Vienna, Hallstatt, Salzburg, Wachau and destinations across Central Europe.',url:'custom-private-tours',mode:'tour'}
];
const benefits=[
 ['◇','Child safety seats','Pre-fitted child seats available for family travel (€10 per seat).'],
 ['€','Fixed pricing','Know the fare before you travel, with an upfront price confirmed in real time.'],
 ['✓','Licensed & insured','Professional chauffeurs and licensed Austrian passenger transport.'],
 ['▤','Luggage capacity','Choose from executive sedans and the spacious V-Class van.'],
 ['◷','Comfort breaks','A private journey with the flexibility to stop for a break.'],
 ['◎','Wi-Fi & water','In-vehicle Wi-Fi and mineral water in the fleet.']
];
const faqs=[
 ['How does airport pick-up work?','Your chauffeur meets you at Vienna International Airport with flight monitoring and up to 60 minutes of free airport waiting time.'],
 ['Is the fare fixed?','All published airport, city-to-city, hourly and day-trip fares are fixed and all-inclusive, confirmed upfront before you book.'],
 ['Can I cancel or modify my ride?','Free cancellation with a full refund 24 hours or more before pickup; cancellations less than 24 hours before pickup or no-shows are non-refundable. Please consult the current cancellation policy for full terms.'],
 ['Are child seats and larger vehicles available?','Child seats are available (€10 per seat) and the V-Class accommodates up to seven passengers and six bags.'],
 ['Can I book a private day trip?','Yes. Private trips include Hallstatt, Salzburg, Wachau Valley, Bratislava, Budapest, Prague and Vienna sightseeing. Custom itineraries are also available.'],
 ['Which payments and invoices are available?','You can pay securely online by card via Stripe or choose request-only booking. Business accounts can arrange consolidated VAT invoicing.']
];

const LOCALE_PREFIX_RE=/^\/(de|fr|es|it|zh|ar)(?=\/|$)/i;
const _lm=location.pathname.match(LOCALE_PREFIX_RE);
const _docLang=(document.documentElement.lang||'en').toLowerCase();
const activeLocalePrefix=_lm?'/'+_lm[1].toLowerCase():(/^(?:de|fr|es|it|zh|ar)$/.test(_docLang)?'/'+_docLang:'');

if($('serviceList')&&!$('serviceList').children.length)$('serviceList').innerHTML=services.map((s,i)=>'<a class="service-card" href="'+activeLocalePrefix+'/'+s.url+'/"><span class="service-icon" aria-hidden="true">'+s.icon+'</span><h3>'+esc(t(s.title))+'</h3><p>'+esc(t(s.body))+'</p><span class="text-link">'+esc(t('Explore service'))+'</span></a>').join('');
if($('benefitList')&&!$('benefitList').children.length)$('benefitList').innerHTML=benefits.map(b=>'<article class="benefit"><span class="service-icon" aria-hidden="true">'+b[0]+'</span><h3>'+esc(t(b[1]))+'</h3><p>'+esc(t(b[2]))+'</p></article>').join('');
if($('faqList')&&!$('faqList').children.length)$('faqList').innerHTML=faqs.map(f=>'<details><summary>'+esc(t(f[0]))+'</summary><p>'+esc(t(f[1]))+'</p></details>').join('');
if($('fleetList')&&!$('fleetList').children.length)$('fleetList').innerHTML=data.fleet.map((f,i)=>'<article class="fleet-card"><img loading="lazy" class="fleet-photo" src="/assets/'+images[i]+'.webp" alt="Mercedes-Benz '+names[i]+'"><div class="fleet-data"><span class="vehicle-type">'+esc(t(f.class))+'</span><h3>'+names[i]+'</h3><div class="vehicle-cap"><span>'+esc(t(f.passengers_max+' passengers'))+'</span><span>·</span><span>'+esc(t(f.bags_standard+' bags'))+'</span></div><p class="features">'+esc(f.features.slice(0,2).map(x=>t(x)).join(' · '))+'</p><p class="fleet-fare">'+esc(t('Airport from'))+' <strong>'+euro(f.airport_from_eur_fleet_page)+'</strong></p><button class="btn outline-white" data-fleet="'+i+'">'+esc(t('Select vehicle'))+'</button></div></article>').join('');

$('duration').innerHTML=[3,4,5,6,8,10,12].map(h=>'<option value="'+h+'">'+h+' '+esc(t('hours'))+'</option>').join('');
$('tour').innerHTML=data.day_tours.slice(0,7).map((item,i)=>'<option value="'+i+'">'+esc(t(item.name))+'</option>').join('');

function dateStr(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
// Late in the evening tomorrow 10:00 is inside the 12-hour notice, so start one day later.
{const first=new Date(tomorrow);first.setHours(10,0,0,0);if(first-Date.now()<13*36e5)tomorrow.setDate(tomorrow.getDate()+1)}
$('date').min=dateStr(new Date());$('date').value=dateStr(tomorrow);
$('returnDate').min=$('date').value;$('returnDate').value=$('date').value;
$('date').addEventListener('change',()=>{$('returnDate').min=$('date').value;if($('returnDate').value<$('date').value)$('returnDate').value=$('date').value});

function syncExtraTimeUI(m){
  const fields=q('.booking-fields'), wrap=q('.extra-field'), lbl=q('.extra-field > span'), sel=$('extraTime');
  if(fields&&wrap&&wrap.parentElement!==fields){
    const d=q('.date-input',fields);
    if(d)fields.insertBefore(wrap,d);
    else fields.appendChild(wrap);
  }
  if(fields)fields.classList.toggle('has-extra',Boolean(wrap&&m==='tour'));
  if(!wrap||!sel)return;
  const prev=sel.value||'0';
  wrap.hidden=m!=='tour';
  sel.disabled=m!=='tour';
  if(lbl)lbl.textContent=t('Extra time (optional)');
  const mins=[0,15,30,45,60,75,90,105,120];
  sel.innerHTML=mins.map(v=>'<option value="'+v+'">'+esc(v===0?t('No extra time'):t(v+' minutes'))+'</option>').join('');
  if(Array.from(sel.options).some(o=>o.value===prev))sel.value=prev;
}
function setMode(m){
  if(m!=='transfer'&&mode==='transfer')savedTransfer={pickup:$('pickup').value,drop:$('dropoff').value};
  if(m==='transfer'&&mode!=='transfer'&&savedTransfer){$('pickup').value=savedTransfer.pickup;$('dropoff').value=savedTransfer.drop;$('dropoff').setCustomValidity('')}
  mode=m;
  qa('.mode').forEach(b=>{b.classList.toggle('active',b.dataset.mode===m);b.setAttribute('aria-selected',b.dataset.mode===m?'true':'false')});
  $('tripType').hidden=m!=='transfer';$('dropField').hidden=m!=='transfer';$('dropoff').disabled=m!=='transfer';$('swap').hidden=m!=='transfer';
  $('durationField').hidden=m!=='hourly';$('duration').disabled=m!=='hourly';$('tourField').hidden=m!=='tour';$('tour').disabled=m!=='tour';
  q('.booking-fields').classList.toggle('no-swap',m!=='transfer');
  syncExtraTimeUI(m);
  updateReturn();
  if(m!=='transfer'&&$('pickup').value==='Vienna Airport (VIE)')$('pickup').value='Vienna City Center';
}
function updateReturn(){
  const show=mode==='transfer'&&q('[name=direction]:checked').value==='return';
  $('returnFields').hidden=!show;$('returnDate').required=show;$('returnTime').required=show;$('returnDate').disabled=!show;$('returnTime').disabled=!show;
}
qa('.mode').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
qa('[name=direction]').forEach(b=>b.addEventListener('change',updateReturn));
$('swap').addEventListener('click',()=>{
  const pu=$('pickup'), dr=$('dropoff'), v=pu.value;
  pu.value=dr.value; dr.value=v; dr.setCustomValidity('');
  ['selectedPlace','selectedLat','selectedLon'].forEach(k=>{
    const a=pu.dataset[k], b=dr.dataset[k];
    if(b===undefined)delete pu.dataset[k]; else pu.dataset[k]=b;
    if(a===undefined)delete dr.dataset[k]; else dr.dataset[k]=a;
  });
});

const POPULAR_LOCATIONS=[
  'Vienna International Airport (VIE), Schwechat',
  'Vienna Airport (VIE)',
  'Vienna City Center (Innere Stadt / Stephansplatz)',
  'Vienna City Center',
  'Hotel Sacher Vienna, Philharmoniker Str. 4',
  'Hotel Bristol, Kärntner Ring 1, Vienna',
  'Hotel Imperial, Kärntner Ring 16, Vienna',
  'The Ritz-Carlton, Schubertring 5-7, Vienna',
  'Palais Coburg, Coburgbastei 4, Vienna',
  'Vienna Central Station (Wien Hauptbahnhof)',
  'Vienna West Station (Westbahnhof)',
  'Schönbrunn Palace, Schloßstraße 47, Vienna',
  'Parndorf Designer Outlet, Austria',
  'Baden bei Wien, Austria',
  'Bratislava, Slovakia',
  'Budapest, Hungary',
  'Salzburg, Austria',
  'Salzburg Airport (SZG)',
  'Budapest Airport (BUD)',
  'Munich Airport (MUC)',
  'Prague Airport (PRG)',
  'Hallstatt, Austria',
  'Prague, Czech Republic',
  'Graz, Austria',
  'Innsbruck, Austria',
  'Linz, Austria',
  'Kitzbühel',
  'Zell am See & Kaprun',
  'Semmering & Rax',
  'Munich, Germany'
];

function setupLocationAutocomplete(inputEl){
  if(!inputEl)return;
  const host=inputEl.closest('.input-area');
  if(!host)return;
  inputEl.removeAttribute('list');
  inputEl.setAttribute('autocomplete','off');
  inputEl.setAttribute('role','combobox');
  inputEl.setAttribute('aria-autocomplete','list');
  inputEl.setAttribute('aria-expanded','false');

  const listEl=document.createElement('ul');
  listEl.className='loc-ac-list';
  listEl.id=inputEl.id+'-ac';
  listEl.setAttribute('role','listbox');
  listEl.hidden=true;
  inputEl.setAttribute('aria-controls',listEl.id);
  host.appendChild(listEl);

  let activeIdx=-1, reqSeq=0, timer=null, ctrl=null, focused=false;

  const hide=()=>{
    listEl.hidden=true;
    host.classList.remove('ac-open');
    inputEl.setAttribute('aria-expanded','false');
    inputEl.removeAttribute('aria-activedescendant');
    activeIdx=-1;
  };

  const localMatches=(query)=>{
    const n=query.toLowerCase();
    return POPULAR_LOCATIONS
      .filter(loc=>!n||loc.toLowerCase().includes(n))
      .slice(0,n?4:8)
      .map(label=>({label}));
  };

  const render=(items,statusMsg)=>{
    listEl.replaceChildren();
    activeIdx=-1;
    inputEl.removeAttribute('aria-activedescendant');
    const clean=items.filter(x=>x&&x.label);
    if(!clean.length&&!statusMsg){hide();return}
    clean.forEach((place,idx)=>{
      const li=document.createElement('li');
      li.id=listEl.id+'-opt-'+idx;
      li.setAttribute('role','option');
      li.setAttribute('aria-selected','false');
      li.textContent=place.label;
      li.addEventListener('mousedown',e=>e.preventDefault());
      li.addEventListener('click',()=>{
        inputEl.value=place.label;
        inputEl.dataset.selectedPlace=place.label;
        if(place.lat!=null&&place.lon!=null){
          inputEl.dataset.selectedLat=String(place.lat);
          inputEl.dataset.selectedLon=String(place.lon);
        }else{
          delete inputEl.dataset.selectedLat;
          delete inputEl.dataset.selectedLon;
        }
        inputEl.setCustomValidity('');
        if(inputEl===$('pickup'))$('dropoff')?.setCustomValidity('');
        hide();
      });
      listEl.appendChild(li);
    });
    if(statusMsg){
      const st=document.createElement('li');
      st.setAttribute('role','status');
      st.className='loc-ac-status';
      st.textContent=statusMsg;
      listEl.appendChild(st);
    }
    listEl.hidden=false;
    host.classList.add('ac-open');
    inputEl.setAttribute('aria-expanded','true');
  };

  const searchRemote=(query,seq)=>{
    if(ctrl)ctrl.abort();
    ctrl=new AbortController();
    const params=new URLSearchParams({q:query,limit:'8',lat:'48.2082',lon:'16.3738',lang:'en'});
    fetch('https://photon.komoot.io/api/?'+params.toString(),{signal:ctrl.signal})
      .then(r=>{if(!r.ok)throw new Error('Search failed');return r.json()})
      .then(d=>{
        if(seq!==reqSeq||!focused)return;
        const remote=[];
        (d.features||[]).forEach(feat=>{
          const p=feat.properties||{}, c=feat.geometry?.coordinates||[];
          const lat=Number(c[1]), lon=Number(c[0]);
          const street=[p.housenumber,p.street].filter(Boolean).join(' ');
          const primary=p.name||street||p.city||p.district||p.country;
          if(!primary||!Number.isFinite(lat)||!Number.isFinite(lon))return;
          const ctx=[p.postcode,p.city,p.state,p.country].filter(x=>x&&x!==primary);
          const label=[primary,...ctx].join(', ');
          if(!remote.some(x=>x.label.toLowerCase()===label.toLowerCase()))remote.push({label,lat,lon});
        });
        const merged=localMatches(query);
        const seen=new Set(merged.map(x=>x.label.toLowerCase()));
        remote.forEach(p=>{
          const k=p.label.toLowerCase();
          if(!seen.has(k)&&merged.length<7){seen.add(k);merged.push(p)}
        });
        render(merged,merged.length?'':t('No matching places found — you can still enter a full address.'));
      })
      .catch(err=>{
        if(err.name==='AbortError'||seq!==reqSeq||!focused)return;
        render(localMatches(query),'');
      });
  };

  const updateActive=()=>{
    const opts=qa('[role="option"]',listEl);
    opts.forEach((o,i)=>o.setAttribute('aria-selected',String(i===activeIdx)));
    if(activeIdx>=0&&opts[activeIdx]){
      inputEl.setAttribute('aria-activedescendant',opts[activeIdx].id);
      opts[activeIdx].scrollIntoView({block:'nearest'});
    }else{
      inputEl.removeAttribute('aria-activedescendant');
    }
  };

  inputEl.addEventListener('focus',()=>{
    focused=true;
    const v=inputEl.value.trim();
    if(v.length>=2){
      render(localMatches(v));
      const seq=++reqSeq;
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>searchRemote(v,seq),200);
    }else{
      render(localMatches(v));
    }
  });
  inputEl.addEventListener('input',()=>{
    delete inputEl.dataset.selectedPlace;
    delete inputEl.dataset.selectedLat;
    delete inputEl.dataset.selectedLon;
    window.clearTimeout(timer);
    const seq=++reqSeq;
    if(ctrl)ctrl.abort();
    const v=inputEl.value.trim();
    if(!v){render(localMatches(''));return}
    const loc=localMatches(v);
    if(v.length<2){render(loc);return}
    render(loc,t('Searching places…'));
    timer=window.setTimeout(()=>searchRemote(v,seq),300);
  });
  inputEl.addEventListener('keydown',e=>{
    if(e.key==='Escape'){window.clearTimeout(timer);reqSeq++;if(ctrl)ctrl.abort();hide();return}
    if(listEl.hidden)return;
    const opts=qa('[role="option"]',listEl);
    if(!opts.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      activeIdx=e.key==='ArrowDown'?Math.min(activeIdx+1,opts.length-1):(activeIdx<=0?opts.length-1:activeIdx-1);
      updateActive();
    }else if(e.key==='Enter'&&activeIdx>=0){
      e.preventDefault();
      opts[activeIdx].click();
    }
  });
  inputEl.addEventListener('blur',()=>{
    focused=false;
    window.clearTimeout(timer);
    reqSeq++;
    if(ctrl)ctrl.abort();
    setTimeout(hide,180);
  });
}

setupLocationAutocomplete($('pickup'));
setupLocationAutocomplete($('dropoff'));
function goBooking(){ $('booking').scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>$('pickup').focus({preventScroll:true}),400)}

function routeRender(){
  qa('.route-tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.routeTab===routeTab);b.setAttribute('aria-selected',b.dataset.routeTab===routeTab?'true':'false')});
  if(routeTab==='transfer'){
    const records=data.route_prices.filter(r=>r.home_card_from_eur!=null);
    $('routeList').innerHTML=records.map(r=>{const i=data.route_prices.indexOf(r);const rawPath=r.url.replace('https://tourlytransfer.com','');const href=activeLocalePrefix+rawPath+'/';const kind=r.route.includes('Hallstatt')?'Day trip':'Private transfer';const sub=t(r.home_card_duration+' · '+kind);return '<div class="route-row"><div><h3><a href="'+esc(href)+'">'+esc(t(r.route))+'</a></h3><small>'+esc(sub)+'</small></div><div class="route-price"><small>'+esc(t('From'))+'</small>'+euro(r.home_card_from_eur)+'</div><button type="button" data-route="'+i+'">'+esc(t('Book'))+'</button></div>'}).join('');
  }else{
    const langCode=(document.documentElement.lang||'en').toLowerCase();
    $('routeList').innerHTML=data.day_tours.slice(0,7).map((item,i)=>{const rawPath=item.url.replace('https://tourlytransfer.com','');const href=activeLocalePrefix+rawPath+'/';const durLabel=langCode==='en'?(item.duration_hours+'h'):(item.duration_hours+' '+t('hours'));return '<div class="route-row"><div><h3><a href="'+esc(href)+'">'+esc(t(item.name))+'</a></h3><small>'+esc(durLabel)+' · '+esc(t('Private excursion'))+'</small></div><div class="route-price"><small>'+esc(t('From'))+'</small>'+euro(item.displayed_roundtrip_from_eur['E-Class'])+'</div><button type="button" data-tour="'+i+'">'+esc(t('Book'))+'</button></div>'}).join('');
  }
}
qa('.route-tabs button').forEach(b=>b.addEventListener('click',()=>{routeTab=b.dataset.routeTab;routeRender()}));
if($('routeList'))routeRender();
$('routeList')?.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tour!==undefined){setMode('tour');$('tour').value=b.dataset.tour;$('pickup').value='Vienna City Center'}
  else{
    setMode('transfer');
    const r=data.route_prices[Number(b.dataset.route)];
    if(r.route.includes('Hallstatt')){setMode('tour');$('tour').value='0';$('pickup').value='Vienna City Center';goBooking();return}
    $('pickup').value=r.route.includes('Airport')?'Vienna Airport (VIE)':'Vienna City Center';
    $('dropoff').value=r.route.includes('Airport')?'Vienna City Center':r.route.split(/↔|→/).pop().trim();
    q('[name=direction][value=one]').checked=true;updateReturn();
  }
  goBooking();
});
$('fleetList')?.addEventListener('click',e=>{
  const b=e.target.closest('[data-fleet]');if(!b)return;
  preferred=Number(b.dataset.fleet);goBooking();
  const old=q('.booking-heading h2').textContent;
  q('.booking-heading h2').textContent=t('Plan your {vehicle} journey').replace('{vehicle}',names[preferred]);
  setTimeout(()=>{q('.booking-heading h2').textContent=old},4500);
});

const info=$('infoDialog'), booking=$('bookingDialog');
$('serviceList')?.addEventListener('click',e=>{const c=e.target.closest('[data-service]');if(c){window.location.href=activeLocalePrefix+'/'+services[Number(c.dataset.service)].url+'/'}});
qa('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
[info,booking].forEach(d=>{if(!d)return;d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>{document.body.style.overflow=''});d.addEventListener('cancel',()=>{document.body.style.overflow=''})});

function getBackendTab(){return trip.mode==='hourly'?'hourly':trip.mode==='tour'?'intercity':'airport'}
function getBackendRoute(){return trip.mode==='tour'?(tourRouteKeys[trip.tour]||'vienna_hallstatt'):''}
function getServiceLabel(){
  if(trip.mode==='hourly')return 'Hourly Chauffeur ('+trip.hours+'h)';
  if(trip.mode==='tour')return data.day_tours[trip.tour]?.name||'Private Day Trip';
  const isAir=/airport|flughafen|\bvie\b/i.test(trip.pickup+' '+trip.drop);
  if(isAir)return trip.direction==='return'?'Airport Transfer (Round-Trip)':'Airport Transfer';
  return trip.direction==='return'?'Round-Trip Transfer':'One-Way Transfer';
}
function getDisplayServiceLabel(){
  if(trip.mode==='hourly')return t('Hourly Chauffeur')+' ('+trip.hours+' '+t('hours')+')';
  if(trip.mode==='tour')return t(data.day_tours[trip.tour]?.name||'Private day trip');
  const isAir=/airport|flughafen|\bvie\b/i.test(trip.pickup+' '+trip.drop);
  if(isAir)return t(trip.direction==='return'?'Airport Transfer (Round-Trip)':'Airport Transfer');
  return t(trip.direction==='return'?'Round-Trip Transfer':'One-Way Transfer');
}

function matchingRoute(){
  if(trip.mode!=='transfer'||trip.direction==='return')return null;
  const from=trip.pickup.toLowerCase(),to=trip.drop.toLowerCase();
  if(/ airport|vie\)/.test(from)&&to.includes('vienna'))return data.route_prices[0];
  if(!from.includes('vienna')||from.includes('airport'))return null;
  return data.route_prices.find((r,i)=>i>0&&r.route.split(/↔|→/).pop().trim().toLowerCase()===to)||null;
}

function fallbackPriceFor(i){
  const f=data.fleet[i];
  if(trip.mode==='hourly')return f.hourly_from_eur_fleet_page*trip.hours;
  if(trip.mode==='tour')return data.day_tours[trip.tour].displayed_roundtrip_from_eur[names[i]]??null;
  const route=matchingRoute();
  if(!route)return null;
  if(route===data.route_prices[0])return f.airport_from_eur_fleet_page;
  return route.fare_eur_detail_page[names[i]]??null;
}

function breakdownFor(i){
  const vid=vehicleIds[i];
  return serverQuote?.breakdowns?.[vid]||null;
}

function priceFor(i){
  const bd=breakdownFor(i);
  if(bd&&typeof bd.totalPrice==='number')return bd.totalPrice;
  const p=serverQuote?.prices?.[vehicleIds[i]];
  if(typeof p==='number')return p;
  if(requiresEnquiry)return null;
  return fallbackPriceFor(i);
}

function modeName(){return trip.mode==='transfer'?t(trip.direction==='return'?'Return transfer':'One-way transfer'):trip.mode==='hourly'?t('Hourly chauffeur'):t('Private day trip')}
function destination(){return trip.mode==='transfer'?trip.drop:trip.mode==='hourly'?trip.hours+' '+t('hours'):t(data.day_tours[trip.tour].name)}
function backendDestination(){return trip.mode==='transfer'?trip.drop:trip.mode==='hourly'?trip.hours+' hours':data.day_tours[trip.tour].name}
function tripLine(){return '<div class="mini-trip"><span><b>'+esc(modeName())+'</b> · '+esc(trip.pickup)+' / '+esc(destination())+'</span><span>'+esc(fmtDate(trip.date))+' · '+esc(trip.time)+'</span></div>'}
function priceNote(){
  if(quoteLoading)return t('Calculating live route distance and fixed fare…');
  if(requiresEnquiry)return t('This route requires a custom quote. Complete your details below and our dispatch team will confirm your fare before any payment.');
  if(serverQuote){
    const kmInfo=serverQuote.distance>0?t('Verified route:')+' '+Math.round(serverQuote.distance)+' km'+(serverQuote.duration>0?' (~'+Math.round(serverQuote.duration)+' '+t('minutes')+')':'')+' · ':'';
    return kmInfo+t(serverQuote.isLocal?'Fixed all-inclusive fare.':'Distance-verified fare including applicable highway tolls.');
  }
  return quoteError||t('Fixed all-inclusive fares with professional chauffeur service.');
}

async function fetchLiveQuote(includeContactExtras){
  quoteLoading=true;quoteError='';requiresEnquiry=false;
  if(step===2||step===4)renderStep();
  try{
    const childCount=includeContactExtras?Math.max(0,Number(contact.child||0)):0;
    const res=await fetch('/api/payment/quote/',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        tab:getBackendTab(),
        pickup:trip.pickup,
        dropoff:backendDestination(),
        route:getBackendRoute(),
        hours:trip.hours,
        tripType:trip.direction==='return'?'return':'oneway',
        extraMinutes:trip.extra||0,
        babySeat:childCount>0,
        childSeatCount:Math.max(1,childCount),
        promoCode:appliedPromo
      })
    });
    const json=await res.json().catch(()=>({}));
    if(!res.ok){
      serverQuote=null;
      requiresEnquiry=Boolean(json.requiresEnquiry)||res.status===422;
      quoteError=json.error||t('Could not verify instant pricing; you can submit a custom quote request.');
      if(appliedPromo&&/promo/i.test(quoteError)){
        promoValid=false;promoMessage=quoteError;appliedPromo='';
      }
    }else{
      serverQuote=json;
      requiresEnquiry=false;
      if(appliedPromo){promoValid=true;promoMessage='10% promotional discount ('+appliedPromo.toUpperCase()+') applied.'}
    }
  }catch(_){
    serverQuote=null;
    quoteError=t('Live pricing server unavailable. Continuing with published reference fares.');
  }finally{
    quoteLoading=false;
    if(booking.open)renderStep();
  }
}

$('tripForm').addEventListener('submit',e=>{
  e.preventDefault();
  if(mode==='transfer'&&$('pickup').value.trim().toLowerCase()===$('dropoff').value.trim().toLowerCase()){
    $('dropoff').setCustomValidity(t('Choose a different drop-off location.'));$('dropoff').reportValidity();return;
  }
  const dt=new Date($('date').value+'T'+$('time').value);
  if(!isNaN(dt.getTime())&&dt.getTime()<Date.now()+(mode==='tour'?4:12)*3600*1000-300*1000){
    $('time').setCustomValidity(t(mode==='tour'?'Bookings require at least 4 hours advance notice.':'Bookings require at least 12 hours advance notice.'));$('time').reportValidity();return;
  }
  $('time').setCustomValidity('');
  trip={
    mode,
    pickup:$('pickup').value.trim(),
    drop:$('dropoff').value.trim(),
    date:$('date').value,
    time:$('time').value,
    direction:q('[name=direction]:checked').value,
    returnDate:$('returnDate').value,
    returnTime:$('returnTime').value,
    hours:Number($('duration').value),
    tour:Number($('tour').value),
    extra:Number($('extraTime')?.value??0)
  };
  selected=preferred??0;step=2;contact={};serverQuote=null;appliedPromo='';promoMessage='';promoValid=false;bookingResult=null;
  booking.showModal();document.body.style.overflow='hidden';
  void fetchLiveQuote(false);
});

$('dropoff').addEventListener('input',()=>$('dropoff').setCustomValidity(''));
$('pickup').addEventListener('input',()=>$('dropoff').setCustomValidity(''));
$('time')?.addEventListener('input',()=>$('time').setCustomValidity(''));
$('date')?.addEventListener('change',()=>$('time')?.setCustomValidity(''));

function renderStepper(){
  const labels=['Ride details','Vehicle','Contact','Summary'].map(l=>t(l));
  $('stepper').className='stepper';
  $('stepper').innerHTML=labels.map((label,i)=>'<div class="step '+(step===i+1?'active':step>i+1?'done':'')+'">'+(step>i+1?'✓ ':i+1+'. ')+esc(label)+'</div>').join('');
}

function renderStep(){
  renderStepper();
  $('modalTitle').textContent=step===2?t('Select your vehicle'):step===3?t('Passenger details'):step===4?t('Review your journey'):t(bookingResult?.isEnquiry?'Custom Quote Request Received':'Booking Confirmed');
  let html='';
  if(step===2){
    html=tripLine()+'<p class="modal-note">'+esc(priceNote())+'</p><div class="modal-vehicles">'+data.fleet.map((f,i)=>{
      const p=priceFor(i);
      const label=quoteLoading?t('Calculating…'):(requiresEnquiry?t('Request quote'):((p!=null&&!serverQuote?t('From')+' ':'')+euro(p)));
      return '<button aria-pressed="'+(i===selected)+'" class="modal-vehicle '+(i===selected?'selected':'')+'" data-vehicle="'+i+'"><img src="/assets/'+images[i]+'.webp" alt="'+names[i]+'"><div><small>'+esc(t(f.class))+'</small><h3>'+names[i]+'</h3><p>'+esc(t(f.passengers_max+' passengers'))+' · '+esc(t(f.bags_standard+' bags'))+'</p><strong>'+esc(label)+'</strong></div></button>';
    }).join('')+'</div><div class="modal-actions"><button type="button" class="btn secondary" id="editTrip">'+esc(t('Edit journey'))+'</button><button type="button" class="btn gold" id="toContact"'+(quoteLoading?' disabled':'')+'>'+esc(t('Continue with'))+' '+names[selected]+'</button></div>';
  }else if(step===3){
    const f=data.fleet[selected];
    const maxSeats=Math.min(4,Number(contact.passengers||f.passengers_max));
    html=tripLine()+'<p class="modal-note">'+esc(t('Enter lead passenger details for driver dispatch and booking confirmation.'))+'</p><form id="contactForm"><div class="contact-grid">'+field('first',t('First name'),'text',true)+field('last',t('Last name'),'text',true)+field('email',t('Email'),'email',true)+field('phone',t('Phone / WhatsApp'),'tel',true)+selectField('passengers',t('Passengers'),Array.from({length:f.passengers_max},(_,i)=>i+1))+selectField('bags',t('Suitcases'),Array.from({length:f.bags_standard+1},(_,i)=>i))+selectField('child',t('Child seats (€10 each)'),[0,1,2,3,4].slice(0,maxSeats+1))+field('flight',t('Flight number (optional)'),'text',false)+selectField('water',t('Water preference'),[{value:'Still',label:t('Still')},{value:'Sparkling',label:t('Sparkling')},{value:'None',label:t('None')}])+'<label class="input-area wide"><span>'+esc(t('Special requests (optional)'))+'</span><textarea id="c-notes" rows="2" placeholder="'+esc(t('Hotel name, exact address or special instructions'))+'">'+esc(contact.notes??'')+'</textarea></label></div><p class="modal-note" id="contactErr" style="color:#b42318;display:none"></p><div class="modal-actions"><button type="button" class="btn secondary" id="backVehicle">'+esc(t('Back'))+'</button><button type="submit" class="btn gold">'+esc(t('Review booking'))+'</button></div></form>';
  }else if(step===4){
    const bd=breakdownFor(selected);
    const total=priceFor(selected);
    let breakdownRows='';
    if(bd){
      breakdownRows+=summary(t('Base fare'),euro(bd.basePrice));
      if(bd.extraTimeTotal>0)breakdownRows+=summary(t('Extra time')+' ('+trip.extra+' '+t('minutes')+(trip.mode==='tour'?' · €65/h':'')+')','+'+euro(bd.extraTimeTotal));
      if(bd.extraSurcharge>0)breakdownRows+=summary(bd.surcharge?.name||t('Cross-border fee'),'+'+euro(bd.extraSurcharge));
      if(bd.childSeatTotal>0)breakdownRows+=summary(t('Child safety seats')+' ('+bd.childSeatCount+'×)','+'+euro(bd.childSeatTotal));
      if(bd.promoDiscount>0)breakdownRows+=summary(t('Promo discount')+' ('+(bd.promoCode||'WELCOME10').toUpperCase()+')','-'+euro(bd.promoDiscount));
    }
    html=tripLine()+'<div class="summary-box">'+summary(t('Service'),getDisplayServiceLabel())+summary(t('Pick-up'),trip.pickup)+summary(t('Destination / duration'),destination())+summary(t('Departure'),fmtDate(trip.date)+' · '+trip.time)+(trip.mode==='transfer'&&trip.direction==='return'?summary(t('Return date'),fmtDate(trip.returnDate)+' · '+trip.returnTime):'')+(trip.extra?summary(t('Extra time'),trip.extra+' '+t('minutes')):'')+summary(t('Vehicle'),names[selected])+summary(t('Passenger'),contact.first+' '+contact.last)+summary(t('Travellers / bags'),contact.passengers+' / '+contact.bags)+(Number(contact.child)>0?summary(t('Child seats'),contact.child):'')+summary(t('Email'),contact.email)+breakdownRows+'<div class="summary-row total"><span>'+esc(t('Total fare'))+'</span><strong>'+(requiresEnquiry?esc(t('Request quote')):euro(total))+'</strong></div></div><p class="modal-note">'+esc(priceNote())+'</p><div style="display:flex;gap:8px;align-items:end;margin:10px 0"><label class="input-area" style="flex:1"><span>'+esc(t('Promo code (e.g. WELCOME10)'))+'</span><input id="promoCode" value="'+esc(appliedPromo)+'" placeholder="'+esc(t('Enter promo code'))+'"></label><button type="button" class="btn secondary" id="applyPromo" style="min-height:48px">'+esc(t('Apply'))+'</button></div>'+(promoMessage?'<p class="modal-note" style="color:'+(promoValid?'#166534':'#b42318')+'">'+esc(promoMessage)+'</p>':'')+(requiresEnquiry?'':'<div class="pay-options"><label><input name="pay" type="radio" value="request" checked> '+esc(t('Request-only / Pay later'))+'</label><label><input name="pay" type="radio" value="stripe"> '+esc(t('Pay online by card (Stripe)'))+'</label></div>')+'<label class="checkbox-label"><input type="checkbox" id="termsConsent"> '+esc(t('I accept the'))+' <a href="'+esc(activeLocalePrefix+'/terms/')+'" target="_blank" rel="noopener">'+esc(t('terms'))+'</a> '+esc(t('and'))+' <a href="'+esc(activeLocalePrefix+'/cancellation-policy/')+'" target="_blank" rel="noopener">'+esc(t('cancellation policy'))+'</a>.</label><label class="checkbox-label"><input type="checkbox" id="waitConsent"> '+esc(t('I acknowledge the airport (60 min) and city (15 min) waiting-time policy.'))+'</label><p class="modal-note" id="submitErr" style="color:#b42318;display:none"></p><div class="modal-actions"><button type="button" class="btn secondary" id="backContact">'+esc(t('Back'))+'</button><button type="button" class="btn gold" id="complete" disabled>'+esc(submitting?t('Submitting…'):(requiresEnquiry?t('Send quote enquiry'):t('Confirm booking')))+'</button></div>';
  }else{
    const ref=bookingResult?.reference||bookingResult?.id||'CONFIRMED';
    const waUrl=bookingResult?.whatsapp_url||('https://wa.me/436766663733?text='+encodeURIComponent('Hello TourlyTransfer, my booking reference is '+ref+' for '+trip.pickup+' to '+destination()+' on '+trip.date+' at '+trip.time+'.'));
    html='<div class="success"><span class="check">✓</span><h2>'+esc(t(bookingResult?.isEnquiry?'Your quote enquiry has been received.':'Your booking request is received.'))+'</h2><p>'+esc(t('Reference:'))+' <strong>'+esc(ref)+'</strong>. '+esc(t('Confirmation details have been sent to'))+' <strong>'+esc(contact.email)+'</strong>.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn gold" href="'+esc(waUrl)+'" target="_blank" rel="noopener">'+esc(t('Confirm on WhatsApp'))+'</a><button class="btn dark" type="button" id="finish">'+esc(t('Return to website'))+'</button></div></div>';
  }
  $('modalContent').innerHTML=html;booking.scrollTop=0;bindStep();
}

function field(id,label,type,required){return '<label class="input-area"><span>'+esc(label)+'</span><input id="c-'+id+'" type="'+type+'" value="'+esc(contact[id]??'')+'" '+(required?'required':'')+' autocomplete="off"></label>'}
function selectField(id,label,items){return '<label class="input-area"><span>'+esc(label)+'</span><select id="c-'+id+'">'+items.map(item=>{const val=typeof item==='object'?item.value:item;const text=typeof item==='object'?item.label:item;return '<option value="'+esc(val)+'" '+(String(contact[id]??(typeof items[0]==='object'?items[0].value:items[0]))===String(val)?'selected':'')+'>'+esc(text)+'</option>'}).join('')+'</select></label>'}
function summary(k,v){return '<div class="summary-row"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>'}
function saveContact(){['first','last','email','phone','passengers','bags','child','flight','water','notes'].forEach(n=>contact[n]=$('c-'+n)?.value??'')}

function bindStep(){
  if(step===2){
    qa('[data-vehicle]').forEach(b=>b.addEventListener('click',()=>{selected=Number(b.dataset.vehicle);renderStep()}));
    $('editTrip').onclick=()=>{booking.close();goBooking()};
    $('toContact').onclick=()=>{step=3;renderStep()};
  }else if(step===3){
    $('backVehicle').onclick=()=>{saveContact();step=2;renderStep()};
    $('contactForm').onsubmit=e=>{
      e.preventDefault();saveContact();
      if(Number(contact.child)>Number(contact.passengers)){
        const err=$('contactErr');if(err){err.textContent=t('Child seats cannot exceed passenger count.');err.style.display='block'}return;
      }
      step=4;
      void fetchLiveQuote(true);
    };
  }else if(step===4){
    $('backContact').onclick=()=>{step=3;renderStep()};
    $('applyPromo').onclick=()=>{
      const code=$('promoCode').value.trim();
      appliedPromo=code;promoMessage='';
      void fetchLiveQuote(true);
    };
    const ready=()=>!submitting&&['termsConsent','waitConsent'].every(id=>$(id)?.checked);
    const updateBtn=()=>{$('complete').disabled=!ready()};
    ['termsConsent','waitConsent'].forEach(id=>{if($(id))$(id).onchange=updateBtn});
    qa('[name=pay]').forEach(r=>r.addEventListener('change',()=>{
      if($('complete'))$('complete').textContent=r.value==='stripe'&&r.checked?t('Pay & confirm booking'):t('Confirm booking');
    }));
    $('complete').onclick=async ()=>{
      if(!ready())return;
      submitting=true;$('complete').disabled=true;$('complete').textContent=t('Submitting…');
      const errEl=$('submitErr');if(errEl)errEl.style.display='none';
      const payMethod=q('[name=pay]:checked')?.value||'request';
      const childCount=Math.max(0,Number(contact.child||0));
      const payload={
        tab:getBackendTab(),
        vehicle:vehicleIds[selected],
        route:getBackendRoute(),
        hours:trip.hours,
        tripType:trip.direction==='return'?'return':'oneway',
        extraMinutes:trip.extra||0,
        service:getServiceLabel(),
        pickup:trip.pickup,
        dropoff:backendDestination(),
        pickupExact:trip.pickup,
        dropoffExact:backendDestination(),
        name:(contact.first+' '+contact.last).trim(),
        phone:contact.phone.trim(),
        email:contact.email.trim(),
        date:trip.date,
        time:trip.time,
        flight:(contact.flight||'').trim(),
        passengers:Number(contact.passengers||1),
        luggage:Number(contact.bags||0),
        luggageNotes:[contact.notes,contact.water?'Water: '+contact.water:'',trip.extra?'Extra time: '+trip.extra+' min':''].filter(Boolean).join(' | '),
        babySeat:childCount>0,
        childSeatCount:childCount,
        childSeatDetails:childCount>0?childCount+' certified seat(s)':'',
        waterPreference:contact.water||'Still',
        promoCode:appliedPromo
      };
      try{
        if(requiresEnquiry){
          const r=await fetch('/api/payment/submit-enquiry/',{
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({
              name:payload.name,
              email:payload.email,
              phone:payload.phone,
              service:payload.service,
              route:payload.pickup+' → '+payload.dropoff,
              date:payload.date,
              time:payload.time,
              vehicle:names[selected],
              pax:payload.passengers,
              quote_required:true,
              notes:payload.luggageNotes,
              tab:payload.tab
            })
          });
          const j=await r.json();
          if(!r.ok||!j.ok)throw new Error(j.error||'Could not submit quote request.');
          bookingResult={...j,isEnquiry:true};step=5;submitting=false;renderStep();return;
        }
        if(payMethod==='stripe'){
          const sr=await fetch('/api/payment/create-checkout-session/',{
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify(payload)
          });
          const sj=await sr.json();
          if(sr.ok&&sj.url){window.location.href=sj.url;return}
          if(!sj.enabled===false&&!(sj&&sj.enabled===false)){
            throw new Error(sj.error||'Could not start online payment.');
          }
        }
        const br=await fetch('/api/payment/create-booking-request/',{
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify(payload)
        });
        const bj=await br.json();
        if(!br.ok||!bj.ok)throw new Error(bj.error||'Could not complete booking request.');
        bookingResult={id:bj.id,isEnquiry:false};step=5;submitting=false;renderStep();
      }catch(err){
        submitting=false;
        if(errEl){errEl.textContent=err instanceof Error?err.message:t('Submission failed.');errEl.style.display='block'}
        if($('complete')){$('complete').disabled=false;$('complete').textContent=requiresEnquiry?t('Send quote enquiry'):t('Confirm booking')}
      }
    };
  }else{
    $('finish').onclick=()=>{booking.close();contact={};preferred=null;bookingResult=null};
  }
}

const topBtn=q('.back-top');
if(topBtn){
  window.addEventListener('scroll',()=>{topBtn.hidden=window.scrollY<800},{passive:true});
  topBtn.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
}

const PAGE_PREFILLS={
  '/prague':{mode:'transfer',pickup:'Prague Airport (PRG)',drop:'Prague, Czechia'},
  '/prague/airport-chauffeur':{mode:'transfer',pickup:'Prague Airport (PRG)',drop:'Prague, Czechia'},
  '/prague/transfers-with-stops':{mode:'transfer',pickup:'Prague, Czechia',drop:'Vienna City Center'},
  '/prague/hourly-chauffeur':{mode:'hourly',pickup:'Prague, Czechia'},
  '/prague/business-event-chauffeur':{mode:'hourly',pickup:'Prague, Czechia'},
  '/prague/private-driver-for-a-day':{mode:'hourly',pickup:'Prague, Czechia',hours:'8'},
  '/prague/driver-to-vienna':{mode:'transfer',pickup:'Prague, Czechia',drop:'Vienna City Center'},
  '/prague/driver-to-cesky-krumlov':{mode:'transfer',pickup:'Prague, Czechia',drop:'Český Krumlov, Czechia'},
  '/prague/driver-to-dresden':{mode:'transfer',pickup:'Prague, Czechia',drop:'Dresden, Germany'},
  '/prague/driver-to-berlin':{mode:'transfer',pickup:'Prague, Czechia',drop:'Berlin, Germany'},
  '/prague/driver-to-munich':{mode:'transfer',pickup:'Prague, Czechia',drop:'Munich, Germany'},
  '/prague/driver-to-salzburg':{mode:'transfer',pickup:'Prague, Czechia',drop:'Salzburg, Austria'},
  '/prague/driver-to-karlovy-vary':{mode:'transfer',pickup:'Prague, Czechia',drop:'Karlovy Vary, Czechia'},
  '/prague/driver-to-nuremberg':{mode:'transfer',pickup:'Prague, Czechia',drop:'Nuremberg, Germany'},
  '/prague/driver-to-passau':{mode:'transfer',pickup:'Prague, Czechia',drop:'Passau, Germany'},
  '/prague/day-kutna-hora':{mode:'hourly',pickup:'Prague, Czechia',hours:'8'},
  '/prague/day-karlstejn-castle':{mode:'hourly',pickup:'Prague, Czechia',hours:'5'},
  '/prague/day-terezin-melnik':{mode:'hourly',pickup:'Prague, Czechia',hours:'8'},
  '/prague/day-bohemian-switzerland':{mode:'hourly',pickup:'Prague, Czechia (Bohemian Switzerland day trip)',hours:'10'},
  '/salzburg':{mode:'transfer',pickup:'Salzburg Airport (SZG)',drop:'Salzburg, Austria'},
  '/salzburg/airport-chauffeur':{mode:'transfer',pickup:'Salzburg Airport (SZG)',drop:'Salzburg, Austria'},
  '/salzburg/transfers-with-stops':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Vienna City Center'},
  '/salzburg/hourly-chauffeur':{mode:'hourly',pickup:'Salzburg, Austria'},
  '/salzburg/festival-business-chauffeur':{mode:'hourly',pickup:'Salzburg, Austria'},
  '/salzburg/private-driver-for-a-day':{mode:'hourly',pickup:'Salzburg, Austria',hours:'8'},
  '/budapest':{mode:'transfer',pickup:'Budapest Airport (BUD)',drop:'Budapest, Hungary'},
  '/budapest/airport-chauffeur':{mode:'transfer',pickup:'Budapest Airport (BUD)',drop:'Budapest, Hungary'},
  '/budapest/transfers-with-stops':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Vienna City Center'},
  '/budapest/hourly-chauffeur':{mode:'hourly',pickup:'Budapest, Hungary'},
  '/budapest/business-event-chauffeur':{mode:'hourly',pickup:'Budapest, Hungary'},
  '/budapest/private-driver-for-a-day':{mode:'hourly',pickup:'Budapest, Hungary',hours:'8'},
  '/salzburg/driver-to-vienna':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Vienna City Center'},
  '/salzburg/driver-to-hallstatt':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Hallstatt, Austria'},
  '/salzburg/driver-to-munich':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Munich, Germany'},
  '/salzburg/driver-to-munich-airport':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Munich Airport (MUC)'},
  '/salzburg/driver-to-zell-am-see':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Zell am See, Austria'},
  '/salzburg/driver-to-kitzbuehel':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Kitzbühel, Austria'},
  '/salzburg/driver-to-innsbruck':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Innsbruck, Austria'},
  '/salzburg/driver-to-cesky-krumlov':{mode:'transfer',pickup:'Salzburg, Austria',drop:'Český Krumlov, Czechia'},
  '/budapest/driver-to-vienna':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Vienna City Center'},
  '/budapest/driver-to-bratislava':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Bratislava, Slovakia'},
  '/budapest/driver-to-gyor':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Győr, Hungary'},
  '/budapest/driver-to-brno':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Brno, Czechia'},
  '/budapest/driver-to-zagreb':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Zagreb, Croatia'},
  '/budapest/driver-to-graz':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Graz, Austria'},
  '/budapest/driver-to-ljubljana':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Ljubljana, Slovenia'},
  '/budapest/driver-to-prague':{mode:'transfer',pickup:'Budapest, Hungary',drop:'Prague, Czechia'},
  '/salzburg/day-koenigssee-berchtesgaden':{mode:'hourly',pickup:'Salzburg, Austria',hours:'8'},
  '/salzburg/day-hallstatt-lakes':{mode:'hourly',pickup:'Salzburg, Austria',hours:'8'},
  '/salzburg/day-hohenwerfen-castle':{mode:'hourly',pickup:'Salzburg, Austria',hours:'8'},
  '/salzburg/day-grossglockner-road':{mode:'hourly',pickup:'Salzburg, Austria (Grossglockner day trip)',hours:'10'},
  '/budapest/day-danube-bend':{mode:'hourly',pickup:'Budapest, Hungary',hours:'8'},
  '/budapest/day-lake-balaton':{mode:'hourly',pickup:'Budapest, Hungary (Lake Balaton day trip)',hours:'10'},
  '/budapest/day-eger-wine':{mode:'hourly',pickup:'Budapest, Hungary (Eger day trip)',hours:'10'},
  '/budapest/day-goedoelloe-palace':{mode:'hourly',pickup:'Budapest, Hungary',hours:'5'},
  '/airport-transfer':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:'Vienna City Center'},
  '/services/vienna-airport-transfers':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:'Vienna City Center'},
  '/hourly-chauffeur':{mode:'hourly',pickup:'Vienna City Center'},
  '/services/hourly-chauffeur-service-vienna':{mode:'hourly',pickup:'Vienna City Center'},
  '/chauffeur-service':{mode:'hourly',pickup:'Vienna City Center',hours:'3'},
  '/services/vienna-chauffeur-service':{mode:'hourly',pickup:'Vienna City Center',hours:'3'},
  '/corporate-chauffeur':{mode:'hourly',pickup:'Vienna City Center'},
  '/event-transportation':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:'Vienna City Center'},
  '/austria-private-transfers':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:''},
  '/services':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:'Vienna City Center'},
  '/vienna-sightseeing-tour':{mode:'tour',tour:'6',pickup:'Vienna City Center'},
  '/hallstatt-day-trip':{mode:'tour',tour:'0',pickup:'Vienna City Center'},
  '/salzburg-day-trip':{mode:'tour',tour:'1',pickup:'Vienna City Center'},
  '/wachau-valley-day-trip':{mode:'tour',tour:'2',pickup:'Vienna City Center'},
  '/bratislava-day-trip':{mode:'tour',tour:'3',pickup:'Vienna City Center'},
  '/budapest-day-trip':{mode:'tour',tour:'4',pickup:'Vienna City Center'},
  '/prague-day-trip':{mode:'tour',tour:'5',pickup:'Vienna City Center'},
  '/custom-private-tours':{mode:'tour',pickup:'Vienna City Center'},
  '/vienna-salzburg-transfer':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:'Salzburg'},
  '/vienna-graz-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Graz'},
  '/vienna-linz-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Linz'},
  '/vienna-innsbruck-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Innsbruck'},
  '/vienna-kitzbuhel-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Kitzbühel'},
  '/vienna-zell-am-see-kaprun-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Zell am See & Kaprun'},
  '/vienna-semmering-rax-ski-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Semmering & Rax'},
  '/vienna-budapest-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Budapest'},
  '/vienna-prague-transfer':{mode:'transfer',pickup:'Vienna City Center',drop:'Prague'},
  '/vienna-bratislava-transfer':{mode:'transfer',pickup:'Vienna Airport (VIE)',drop:'Bratislava'}
};

function normSourcePath(raw){
  if(!raw)return '';
  try{
    const u=new URL(raw,location.origin);
    if(u.origin!==location.origin)return '';
    const p=u.pathname.replace(LOCALE_PREFIX_RE,'').replace(/\/+$/,'')||'/';
    return p;
  }catch(_){
    return String(raw).split('?')[0].split('#')[0].replace(LOCALE_PREFIX_RE,'').replace(/\/+$/,'')||'';
  }
}

const qp=new URLSearchParams(location.search);
const curPath=location.pathname.replace(LOCALE_PREFIX_RE,'').replace(/\/+$/,'')||'/';
const isBookingPage=curPath==='/booking';
const directPreset=PAGE_PREFILLS[curPath]||null;
const fromPath=normSourcePath(qp.get('from'))||normSourcePath(document.referrer);
const pagePreset=directPreset||PAGE_PREFILLS[fromPath]||null;

const rawMode=qp.get('mode')||qp.get('service')||(pagePreset?pagePreset.mode:'');
const resolvedMode=rawMode==='daytrip'?'tour':(['transfer','hourly','tour'].includes(rawMode)?rawMode:'transfer');

if(isBookingPage||directPreset){
  const resolvedPickup=qp.get('pickup')??(pagePreset?pagePreset.pickup:'')??'';
  const resolvedDrop=qp.get('drop')??qp.get('dropoff')??(pagePreset?pagePreset.drop:'')??'';
  $('pickup').value=resolvedPickup;
  $('dropoff').value=resolvedDrop;
}else{
  if(qp.has('pickup'))$('pickup').value=qp.get('pickup');
  if(qp.has('drop')||qp.has('dropoff'))$('dropoff').value=qp.get('drop')||qp.get('dropoff');
}

setMode(resolvedMode);

const qTour=qp.get('tour')??(pagePreset?pagePreset.tour:null);
if(qTour!==null&&Number(qTour)>=0&&Number(qTour)<7)$('tour').value=String(Number(qTour));

const qHours=qp.get('hours')??(pagePreset?pagePreset.hours:null);
if(qHours&&Array.from($('duration').options).some(o=>o.value===String(qHours)))$('duration').value=String(qHours);

const qVeh=qp.get('vehicle');
if(qVeh!==null){
  const byId=vehicleIds.indexOf(qVeh);
  if(byId>=0)preferred=byId;
  else if(qVeh!==''&&Number(qVeh)>=0&&Number(qVeh)<4)preferred=Number(qVeh);
}