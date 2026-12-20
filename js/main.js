(function(){
  const header=document.querySelector('.site-header');
  const toggle=document.querySelector('.menu-toggle');
  const nav=document.querySelector('.nav');
  const setScroll=()=>header&&header.classList.toggle('scrolled',window.scrollY>12);
  setScroll();window.addEventListener('scroll',setScroll,{passive:true});
  if(toggle&&nav){
    const setMenuOpen=open=>{
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
      nav.classList.toggle('open',open);
      document.body.classList.toggle('menu-open',open);
    };
    toggle.addEventListener('click',()=>setMenuOpen(toggle.getAttribute('aria-expanded')!=='true'));
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenuOpen(false)));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){setMenuOpen(false);toggle.focus()}});
    window.matchMedia('(min-width: 761px)').addEventListener('change',e=>{if(e.matches)setMenuOpen(false)});
  }
  const revealObserver = 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches
    ? new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      }), { threshold: .13 })
    : null;
  function initReveals(root) {
    root.querySelectorAll('.reveal, [data-reveal]').forEach((el, i) => {
      if (!revealObserver) {
        el.classList.add('visible');
        return;
      }
      el.classList.add('reveal');
      el.style.setProperty('--i', i % 5);
      revealObserver.observe(el);
    });
  }
  initReveals(document);
  document.addEventListener('cms:render', event => initReveals(event.target));
  const counters=document.querySelectorAll('.stat strong');if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const countObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;const node=entry.target,match=node.textContent.trim().match(/^(\d+)(.*)$/);countObserver.unobserve(node);if(!match)return;const end=Number(match[1]),suffix=match[2],start=performance.now(),duration=900;const tick=now=>{const progress=Math.min((now-start)/duration,1),eased=1-Math.pow(1-progress,3);node.textContent=Math.round(end*eased)+suffix;if(progress<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}),{threshold:.6});counters.forEach(node=>countObserver.observe(node))}
  const y=new Date().getFullYear();document.querySelectorAll('[data-year]').forEach(el=>el.textContent=y);
  const config=window.DENTISTREE_CONFIG||{};
  // Static hrefs remain usable without JavaScript; configured numbers take precedence.
  document.querySelectorAll('[data-treatment]').forEach(link=>{
    const number=String(config.whatsapp||'').replace(/\D/g,'');
    if(!number)return;
    const message='Hi, I would like to know more about the '+link.dataset.treatment+'.';
    link.href='https://wa.me/'+number+'?text='+encodeURIComponent(message);
  });
  document.querySelectorAll('[data-contact="phone"]').forEach(el=>{if(config.phone){el.href='tel:'+config.phone;el.textContent=config.phone}else el.textContent='Contact details to be added'});
  document.querySelectorAll('[data-contact="email"]').forEach(el=>{if(config.email){el.href='mailto:'+config.email;el.textContent=config.email}else el.textContent='Email details to be added'});
  document.querySelectorAll('[data-contact="whatsapp"]').forEach(link=>{
    if(!config.whatsapp)return;
    const url=new URL(link.href);
    url.pathname='/'+config.whatsapp.replace(/\D/g,'');
    link.href=url.href;
  });
  document.querySelectorAll('[data-contact="instagram"]').forEach(el=>{if(config.instagram){const value=config.instagram.trim();el.href=value.startsWith('http')?value:'https://www.instagram.com/'+value.replace(/^@/,'');el.target='_blank';el.rel='noopener';el.textContent='Visit DentisTree on Instagram'}else{el.removeAttribute('href');el.setAttribute('aria-disabled','true')}});
  document.querySelectorAll('[data-contact="map-link"]').forEach(el=>{if(config.mapsLink)el.href=config.mapsLink});  const map=document.querySelector('.map-placeholder');if(map&&config.mapsEmbedUrl){try{const url=new URL(config.mapsEmbedUrl);if(url.protocol==='https:'&&url.hostname==='www.google.com'&&url.pathname.startsWith('/maps/embed')){const frame=document.createElement('iframe');frame.src=url.href;frame.title='DentisTree location in Kannur';frame.loading='lazy';frame.referrerPolicy='no-referrer-when-downgrade';frame.allowFullscreen=true;map.replaceChildren(frame);map.classList.add('map-ready')}}catch(_){}}
  const form=document.querySelector('#appointment-form');if(form){const status=form.querySelector('.form-status');form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const values=new FormData(form);const name=String(values.get('patientName')||'').trim();if(status){status.replaceChildren();const title=document.createElement('strong');title.textContent='Demo request prepared';const copy=document.createElement('span');copy.textContent='Thank you, '+name+'. This static demo does not send or store submissions. Use a configured handoff below, or contact the clinic once details are added.';status.append(title,copy);const details=['Patient: '+name,'Phone: '+values.get('phone'),'Email: '+(values.get('email')||'Not provided'),'Preferred date: '+(values.get('date')||'Not specified'),'Preferred treatment: '+(values.get('treatment')||'Not specified'),'Message: '+(values.get('message')||'Not provided')].join('\n');let href='',label='';if(config.formHandoff==='mailto'&&config.email){href='mailto:'+encodeURIComponent(config.email)+'?subject='+encodeURIComponent('DentisTree appointment enquiry')+'&body='+encodeURIComponent(details);label='Continue via email'}else if(config.formHandoff==='whatsapp'&&config.whatsapp){href='https://wa.me/'+config.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent(details);label='Continue via WhatsApp'}if(href){const link=document.createElement('a');link.href=href;link.textContent=label;link.className='text-link';if(config.formHandoff==='whatsapp')link.target='_blank';link.rel='noopener';const row=document.createElement('p');row.style.margin='12px 0 0';row.append(link);status.append(row)}status.classList.add('show');status.focus()}})}
})();


