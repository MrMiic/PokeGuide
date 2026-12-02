(function(){
  const f=document.getElementById('cf'), st=document.getElementById('st'); if(!f||f.dataset.live!=='1') return;
  const ref=document.referrer; if(ref&&!f.querySelector('[name=page]')){ const i=document.createElement('input'); i.type='hidden'; i.name='page'; i.value=ref; f.appendChild(i); }
  f.addEventListener('submit', async e=>{
    e.preventDefault(); const b=f.querySelector('button'); b.disabled=true; st.hidden=true; st.className='msg';
    try{
      const r=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{'Accept':'application/json'}});
      if(r.ok){ st.textContent='Sent. Thank you! If you left an email you will hear back.'; st.classList.add('ok'); f.reset(); }
      else { const j=await r.json().catch(()=>({})); st.textContent=(j.errors&&j.errors.map(x=>x.message).join(' '))||'Could not send. Please try again in a moment.'; st.classList.add('err'); }
    }catch(err){ st.textContent='Could not send (no connection?). Please try again.'; st.classList.add('err'); }
    st.hidden=false; b.disabled=false;
  });
})();