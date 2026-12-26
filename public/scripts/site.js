'use strict';
(()=>{
 const q=(s,e=document)=>e.querySelector(s), qa=(s,e=document)=>Array.from(e.querySelectorAll(s));
 const closeMenus=()=>qa('.nav-trigger').forEach(t=>{t.setAttribute('aria-expanded','false');t.nextElementSibling.hidden=true});
 qa('.nav-trigger').forEach(t=>t.addEventListener('click',e=>{const open=t.getAttribute('aria-expanded')!=='true';closeMenus();if(open){t.setAttribute('aria-expanded','true');t.nextElementSibling.hidden=false}}));
 document.addEventListener('click',e=>{if(!e.target.closest('.nav-group'))closeMenus();if(!e.target.closest('.language')){const m=q('#locale-menu'),b=q('.language-button');if(m&&b){m.hidden=true;b.setAttribute('aria-expanded','false')}}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()});
 const menu=q('#menuToggle'),nav=q('#navLinks');if(menu&&nav){menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'×':'☰';if(!open)closeMenus()});qa('a',nav).forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.textContent='☰';closeMenus()}))}
 const lang=q('.language-button'),locale=q('#locale-menu');if(lang&&locale)lang.addEventListener('click',()=>{const open=locale.hidden;locale.hidden=!open;lang.setAttribute('aria-expanded',String(open))});

 qa('.demo-form').forEach(form=>{
  q('.demo-fill',form)?.addEventListener('click',()=>{
    const samples={company:'Sample Company',contact:'Alex Morgan',email:'demo@example.com',spend:'€1,000',name:'Alex Morgan',phone:'+43 000 0000',notes:'Sample journey request.'};
    Object.entries(samples).forEach(([k,v])=>{const e=q('[name="'+k+'"]',form);if(e)e.value=v});
  });
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const resultEl=q('.demo-result',form);
    const submitBtn=q('[type="submit"]',form);
    const originalText=submitBtn?submitBtn.textContent:'';
    if(submitBtn){submitBtn.disabled=true;submitBtn.textContent='Sending…'}
    if(resultEl){resultEl.hidden=true;resultEl.style.background='';resultEl.style.color=''}

    const fd=new FormData(form);
    const payload={};
    fd.forEach((val,key)=>{if(val instanceof File){if(val.name)payload[key]=val.name}else{payload[key]=String(val)}});
    if(payload.company&&!payload.name){
      payload.name=payload.contact||payload.company;
      payload.service='Corporate Account Application';
    }
    try{
      const res=await fetch('/api/payment/submit-enquiry/',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload)
      });
      const data=await res.json();
      if(!res.ok||!data.ok){
        throw new Error(data.error||'Could not submit your enquiry. Please try again.');
      }
      if(resultEl){
        resultEl.innerHTML='';
        const strong=document.createElement('strong');
        strong.textContent='Reference '+data.reference+': ';
        resultEl.appendChild(strong);
        resultEl.appendChild(document.createTextNode(data.message||'Your request has been received. '));
        if(data.whatsapp_url){
          const a=document.createElement('a');
          a.href=data.whatsapp_url;
          a.target='_blank';
          a.rel='noopener';
          a.style.textDecoration='underline';
          a.style.marginLeft='6px';
          a.textContent='Continue on WhatsApp →';
          resultEl.appendChild(a);
        }
        resultEl.hidden=false;
      }
      form.reset();
    }catch(err){
      if(resultEl){
        resultEl.style.background='#fef2f2';
        resultEl.style.color='#991b1b';
        resultEl.textContent=err instanceof Error?err.message:'Submission failed.';
        resultEl.hidden=false;
      }
    }finally{
      if(submitBtn){submitBtn.disabled=false;submitBtn.textContent=originalText}
    }
  });
 });

 qa('[data-faq-filter]').forEach(btn=>btn.addEventListener('click',()=>{qa('[data-faq-filter]').forEach(b=>b.classList.toggle('active',b===btn));qa('[data-faq-category]').forEach(d=>{d.hidden=btn.dataset.faqFilter!=='All'&&d.dataset.faqCategory!==btn.dataset.faqFilter})}));
 const search=q('#blogSearch');if(search){let category='All';const update=()=>{const query=search.value.trim().toLowerCase();let count=0;qa('[data-blog-title]').forEach(card=>{const yes=(category==='All'||category===card.dataset.blogCategory)&&card.dataset.blogTitle.includes(query);card.hidden=!yes;if(yes)count++});q('#blogCount').textContent=count+' guide'+(count===1?'':'s');q('#blogEmpty').hidden=count!==0};search.addEventListener('input',update);qa('[data-blog-filter]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.blogFilter;qa('[data-blog-filter]').forEach(x=>x.classList.toggle('active',x===b));update()}))}

 const curPath=location.pathname||'/';
 if(curPath.replace(/\/+$/,'')!=='/booking'){
  qa('a[href]').forEach(a=>{
   const raw=a.getAttribute('href');
   if(!raw||raw.startsWith('http')||raw.startsWith('mailto:')||raw.startsWith('tel:')||raw.startsWith('#'))return;
   try{
    const url=new URL(raw,location.origin);
    if(url.origin===location.origin&&url.pathname.replace(/\/+$/,'')==='/booking'&&!url.searchParams.has('from')){
     url.searchParams.set('from',curPath);
     a.setAttribute('href',url.pathname+url.search+url.hash);
    }
   }catch(_){}
  });
 }
})();
