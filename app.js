// State AI Safety Jobs: loads the published tracker CSV and draws the role list.
// Loaded by index.html. After editing, bump the ?v= number on its <script> tag so browsers fetch the new copy.
{
// The published CSV of the tracker's "Website feed" tab. Everything on this page comes from it.
const FEED_URL='https://docs.google.com/spreadsheets/d/e/2PACX-1vSWQqoTtPGuMfZ4PuD72SyN_g2upPJC_HEPJ_-DnvNOlN-ZDdS9kC1UfF_iE74SF2gNqNjP5PsnOfpx/pub?gid=7&single=true&output=csv';
const SIGNUP_URL='https://airtable.com/appRgfGy30cw2pGil/pag782FARZKkf6D01/form?prefill_Lead%20Source=Microsite&hide_Lead%20Source=true';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// RFC 4180 CSV: quoted fields may hold commas, quotes ("") and line breaks.
const parseCSV=text=>{
  const rows=[];let row=[],f='',q=false,i=0;
  text=String(text).replace(/^﻿/,'');
  while(i<text.length){
    const c=text[i];
    if(q){
      if(c==='"'){if(text[i+1]==='"'){f+='"';i+=2;continue}q=false;i++;continue}
      f+=c;i++;continue;
    }
    if(c==='"'){q=true;i++;continue}
    if(c===','){row.push(f);f='';i++;continue}
    if(c==='\r'){i++;continue}
    if(c==='\n'){row.push(f);rows.push(row);row=[];f='';i++;continue}
    f+=c;i++;
  }
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()!==''));
};

const now=new Date();
const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
// Closing dates are calendar days in the visitor's own time zone, never UTC.
const parseDate=s=>{
  s=String(s||'').trim();let m;
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)))return new Date(+m[1],m[2]-1,+m[3]);
  if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)))return new Date(+m[3],m[1]-1,+m[2]);
  return null;
};
const days=d=>d?Math.round((d-today)/864e5):Infinity;
const mon=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
const leftTxt=n=>n===0?'Closes today':n===1?'Closes tomorrow':n<=10?'Closes in '+n+' days':n+' days left';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

const AGENCY={
  'NY|attorney general':'New York Attorney General',
  'NY|dfs':'New York Department of Financial Services',
  'CA|doj':'California Department of Justice',
  'CA|attorney general':'California Department of Justice',
  'CA|cal oes':'California Governor’s Office of Emergency Services (Cal OES)',
  'CA|cal oes (via ccst)':'Cal OES, through the California Council on Science and Technology',
  'CA|dept of technology (via ccst)':'California Department of Technology, through the California Council on Science and Technology'
};
const agencyName=(st,a)=>AGENCY[st+'|'+a.trim().toLowerCase()]||a;

const fieldOf=t=>{
  if(/attorney|counsel/i.test(t))return 'legal';
  if(/\b(analyst|data|technologist|engineer)/i.test(t)||/\bIT\b/.test(t))return 'tech';
  return 'policy';
};
const safeUrl=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:''}catch{return ''}};

// Display-only typography for pay ranges: "$90,582 - $114,585" becomes "$90,582–$114,585". Escaped where it is used.
const fmtPay=s=>String(s).replace(/(\d)\s*[-–]\s*(\$)/g,'$1–$2');

// Requirements arrive as one long paragraph. Start a new line at each labeled part
// ("Minimum:", "Preferred:", "Apply on CalCareers:") and at sentences that start with "Apply",
// and bold the labels. Every piece goes through esc().
const LABEL=/^([A-Z][A-Za-z\/-]*(?: [A-Za-z\/-]+){0,3}):\s+/;
const fmtReq=s=>{
  const p=String(s).trim().split(/([.;])\s+(?=[A-Z][A-Za-z\/-]*(?: [A-Za-z\/-]+){0,3}:\s|Apply\s)/);
  const out=[];
  for(let i=0;i<p.length;i+=2)out.push(p[i]+(p[i+1]||''));
  return out.map(seg=>{
    const m=seg.match(LABEL);
    return '<p'+(/^Apply\s/.test(seg)?' class="apply"':'')+'>'+(m?'<strong>'+esc(m[1])+':</strong> '+esc(seg.slice(m[0].length)):esc(seg))+'</p>';
  }).join('');
};

const toRoles=rows=>{
  if(!rows.length)throw new Error('empty feed');
  const h=rows[0].map(x=>x.trim().toLowerCase());
  const col=name=>h.indexOf(name);
  const need=['state','title','relevance','closes'];
  if(need.some(n=>col(n)<0))throw new Error('feed is missing expected columns');
  const get=(r,name)=>{const i=col(name);return i<0?'':String(r[i]??'').trim()};
  return rows.slice(1).map(r=>{
    const st=get(r,'state').toUpperCase(),rel=get(r,'relevance'),title=get(r,'title');
    const closeStr=get(r,'closes'),close=parseDate(closeStr);
    return {st,title,tier:rel==='Direct'?'core':rel==='Adjacent'?'rel':'',
      agency:agencyName(st,get(r,'agency')),unit:get(r,'unit'),pay:get(r,'salary'),
      url:safeUrl(get(r,'posting link')),does:get(r,'public summary'),req:get(r,'requirements'),
      close,bad:closeStr!==''&&!close,field:fieldOf(title)};
  }).filter(r=>r.title&&r.tier&&!r.bad&&days(r.close)>=0)
    .sort((a,b)=>days(a.close)-days(b.close)||a.title.localeCompare(b.title));
};

// Static, data-free SVG arrow for the posting button.
const ARROW='<svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h9.5M7.5 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// One ledger row. DOM order (title, agency, deadline, summary, pay, posting) is also the reading order;
// the grid places the deadline in the left column and pay with the posting button in the right one.
const row=r=>{
  const n=days(r.close);
  const yr=r.close&&r.close.getFullYear()!==today.getFullYear();
  const when=r.close
    ?`<p class="when"><span class="sr">Closes </span><time class="d" datetime="${iso(r.close)}">${esc(mon(r.close))}${yr?`<span class="yr"> ${r.close.getFullYear()}</span>`:''}</time><span class="sr">. </span><span class="left${n<=10?' hot':''}">${esc(leftTxt(n))}</span></p>`
    :`<p class="when"><span class="d nd">No set deadline</span><span class="sr">. </span><span class="left">Reviewed as received</span></p>`;
  const does=r.does?`<p class="does">${esc(r.does)}</p>`:'';
  const req=r.req?`<details class="req"><summary>Requirements and how to apply</summary><div class="reqbody">${fmtReq(r.req)}</div></details>`:'';
  const pay=r.pay?`<p class="pay"><span class="sr">Pay: </span>${esc(fmtPay(r.pay))}</p>`:'';
  const pdf=r.url&&/\.pdf$/i.test(new URL(r.url).pathname);
  const go=r.url?`<a class="go" href="${esc(r.url)}" target="_blank" rel="noopener">View official posting<span class="sr"> for ${esc(r.title)}${pdf?', PDF':''} (opens in new tab)</span>${pdf?'<span class="pdf" aria-hidden="true">PDF</span>':''}${ARROW}</a>`:'';
  return `<article class="role" data-st="${esc(r.st)}" data-tier="${esc(r.tier)}">
    <div class="head">
      <h3>${esc(r.title)}</h3>
      <p class="org"><strong>${esc(r.agency)}</strong>${r.unit?`<span class="dot" aria-hidden="true">·</span><span class="sr">, </span>${esc(r.unit)}`:''}</p>
    </div>
    ${when}
    ${does||req?`<div class="body">${does}${req}</div>`:''}
    ${pay||go?`<div class="side">${pay}${go}</div>`:''}
  </article>`;
};

let open=[],st='all',fd='all',failed=false;
const resetBtn='<button type="button" data-reset>Show all roles</button>';
const draw=()=>{
  if(failed)return;
  const filtered=st!=='all'||fd!=='all';
  const pick=open.filter(r=>(st==='all'||r.st===st)&&(fd==='all'||r.field===fd));
  for(const id of ['core','rel']){
    const list=pick.filter(r=>r.tier===id);
    $(id).innerHTML=list.length?list.map(row).join('')
      :filtered?`<p class="empty">No roles in this section match your filters. ${resetBtn}</p>`
      :'<p class="empty">No open roles here right now. <a href="#join">Join our talent database</a> and we will reach out about opportunities that could be a fit for you.</p>';
    $(id+'N').textContent=String(list.length);
    $(id).removeAttribute('aria-busy');
  }
  $('shown').innerHTML=filtered?`Showing ${pick.length} of ${open.length} open roles. ${resetBtn}`:'';
};
const resetAll=()=>{
  st='all';fd='all';
  for(const g of ['gState','gField'])for(const x of $(g).querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.v==='all'));
  draw();
};
// Anonymous usage counts (see analytics.js). Never send personal data. If PostHog is blocked, these do nothing.
const track=(name,props)=>{try{window.posthog&&window.posthog.capture(name,props)}catch{}};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-reset]')){resetAll();track('filters_reset');return}
  const go=e.target.closest('a.go');
  if(go){
    const card=go.closest('.role');
    track('posting_clicked',{role:card.querySelector('h3').textContent,agency:card.querySelector('.org strong').textContent,state:card.dataset.st,section:card.dataset.tier==='core'?'direct':'related',posting_url:go.href});
    return;
  }
  const a=e.target.closest('a[href^="https://airtable.com/"], a[href="#join"]');
  if(a)track('signup_opened',{method:a.getAttribute('href')==='#join'?'jump_to_signup':'new_tab'});
});
const bind=(gid,set)=>{
  const g=$(gid);
  g.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    for(const x of g.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));
    set(b.dataset.v);draw();
    track('filter_changed',{filter:gid==='gState'?'state':'field',value:b.dataset.v});
  });
};
bind('gState',v=>{st=v});
bind('gField',v=>{fd=v});

// "Sign up here" opens the Airtable form inside the signup card.
$('showForm').addEventListener('click',e=>{
  const box=$('formbox');
  if(!box.querySelector('iframe')){
    const f=document.createElement('iframe');
    f.src='https://airtable.com/embed/appRgfGy30cw2pGil/pag782FARZKkf6D01/form?prefill_Lead%20Source=Microsite&hide_Lead%20Source=true';
    f.title='Secure AI Project talent database signup form';
    box.replaceChildren(f);box.hidden=false;
    e.currentTarget.setAttribute('aria-expanded','true');
  }
  box.querySelector('iframe').focus();
  track('signup_opened',{method:'embedded'});
});

const fig=(id,text)=>{const el=$(id);el.textContent=text;el.classList.remove('wait')};
const figures=()=>{
  fig('fCount',String(open.length));
  const dated=open.filter(r=>r.close);
  if(dated.length){
    const n=days(dated[0].close);
    fig('fNext',mon(dated[0].close));
    $('fNextSub').textContent='next deadline, '+(n===0?'today':n===1?'tomorrow':'in '+n+' days');
  }else if(open.length){fig('fNext','Rolling');$('fNextSub').textContent='reviewed as received'}
  else fig('fNext','–');
};

const fail=()=>{
  failed=true;
  $('msg').innerHTML=`<div class="err"><strong>We couldn't load the open roles just now.</strong><p>Please refresh the page in a minute. In the meantime you can <a href="${esc(SIGNUP_URL)}" target="_blank" rel="noopener">join our talent database</a>.</p></div>`;
  for(const id of ['core','rel']){$(id).innerHTML='<p class="empty">Roles are unavailable right now.</p>';$(id).removeAttribute('aria-busy')}
  fig('fCount','–');fig('fNext','–');
};

(async()=>{
  try{
    const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),15000);
    const res=await fetch(FEED_URL,{cache:'no-store',signal:ctl.signal,credentials:'omit'});
    clearTimeout(t);
    if(!res.ok)throw new Error('HTTP '+res.status);
    const text=await res.text();
    if(/^\s*</.test(text))throw new Error('feed returned HTML, not CSV');
    open=toRoles(parseCSV(text));
    figures();draw();
  }catch(e){console.error('Could not load roles:',e);fail()}
})();
}
