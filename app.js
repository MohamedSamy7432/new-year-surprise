(function () {
  var base = window.CONFIG || {};
  var SAVE_KEY = 'surprise-config-v1';
  var C = merge(base, load());

  function load(){ try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch(e){ return {}; } }
  function merge(a,b){ var o={},k; for(k in a) o[k]=a[k]; for(k in b){ if(k==='password') continue; if(b[k]!==undefined&&b[k]!=='') o[k]=b[k]; } return o; }
  function $(s){ return document.querySelector(s); }
  function el(tag,cls,html){ var n=document.createElement(tag); if(cls)n.className=cls; if(html!=null)n.innerHTML=html; return n; }
  function toast(msg){ var t=$('#toast'); if(!t){t=el('div','toast');t.id='toast';document.body.appendChild(t);} t.textContent=msg; t.classList.add('on'); clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('on');},2400); }

  var ORDER=['lock','envelope','letter','photos','music','closing'];
  var cur=null;

  /* ---------- theme ---------- */
  if (C.theme){ var r=document.documentElement.style;
    if(C.theme.paper) r.setProperty('--paper',C.theme.paper);
    if(C.theme.ink) r.setProperty('--ink',C.theme.ink);
    if(C.theme.rose) r.setProperty('--rose',C.theme.rose);
    if(C.theme.gold) r.setProperty('--gold',C.theme.gold);
  }

  /* ---------- hydrate ---------- */
  $('#lock-sub').textContent = C.lockSubtitle || 'اكتبي الكلمة اللي بينّا';
  $('#lock-hint').textContent = C.passwordHint || '';
  $('#env-hint').textContent = C.envelopeLabel || 'Open it';
  $('#letter-to').textContent = C.herName || '';
  $('#letter-sign').textContent = C.signature || '';

  var body=$('#letter-body'); body.innerHTML='';
  (C.message||[]).forEach(function(line,i){
    var p=el('p',null,escapeHtml(line)); p.style.setProperty('--d',(i*420+250)+'ms'); body.appendChild(p);
  });

  function escapeHtml(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

  var strip=$('#strip'); strip.innerHTML='';
  (C.photos||[]).forEach(function(p){
    var f=el('figure','frame');
    var img=new Image(); img.src=p.src; img.alt=p.caption||''; img.loading='lazy';
    f.appendChild(img);
    if(p.caption) f.appendChild(el('figcaption',null,escapeHtml(p.caption)));
    strip.appendChild(f);
  });

  $('#music-title').textContent = C.songTitle || '';
  $('#music-sub').textContent = C.songBy || '';
  if((C.photos||[])[0]) $('#cover').src = C.photos[0].src;
  var audio=$('#audio'); if(C.song) audio.src=C.song;
  $('#closing-line').textContent = C.closingLine || '';

  /* closing illustration: line-art heart + stars */
  $('#art').innerHTML =
    '<svg viewBox="0 0 200 175" fill="none" stroke="#b08d57" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">'+
      '<path d="M100 152C58 122 28 99 28 71c0-17 13-30 30-30 13 0 24 7 42 26 18-19 29-26 42-26 17 0 30 13 30 30 0 28-30 51-72 81z"/>'+
      '<path d="M44 55c-4 3-6 8-6 13" opacity=".45"/>'+
      '<circle cx="50" cy="30" r="1.5" fill="#b0736a" stroke="none"/>'+
      '<circle cx="152" cy="36" r="1.1" fill="#b0736a" stroke="none"/>'+
      '<circle cx="170" cy="86" r="1.4" fill="#b08d57" stroke="none"/>'+
      '<circle cx="30" cy="104" r="1" fill="#b08d57" stroke="none"/>'+
      '<path d="M150 18v9M145.5 22.5h9" opacity=".65"/><path d="M40 132v7M36.5 135.5h7" opacity=".65"/>'+
      '<path d="M118 16v5M115.5 18.5h5" opacity=".4"/>'+
    '</svg>';

  /* ---------- navigation ---------- */
  var dots=$('#dots');
  ORDER.slice(1).forEach(function(){ dots.appendChild(document.createElement('i')); });

  function go(name){
    if(name===cur) return;
    if(cur===null){ var first=$('#scene-'+name); if(first){ first.classList.add('is-active'); } cur=name; if(name!=='lock'){ dots.classList.add('show'); var k=ORDER.slice(1).indexOf(name); Array.prototype.forEach.call(dots.children,function(d,i){ d.classList.toggle('on', i===k); }); } return; }
    var from=$('#scene-'+cur), to=$('#scene-'+name);
    if(!to) return;
    if(from) from.classList.remove('is-active');
    to.classList.add('is-active');
    cur=name;
    var unlocked = name!=='lock';
    dots.classList.toggle('show', unlocked);
    Array.prototype.forEach.call(dots.children,function(d,i){
      d.classList.toggle('on', unlocked && i === ORDER.slice(1).indexOf(name));
    });
    if(name==='letter') replayLines();
    if(name==='closing' && !audio.paused) { /* keep playing */ }
    window.scrollTo(0,0);
  }
  function replayLines(){
    Array.prototype.forEach.call(body.children,function(p,i){
      p.style.animation='none'; void p.offsetWidth;
      p.style.animation=''; p.style.setProperty('--d',(i*420+250)+'ms');
    });
  }

  /* lock */
  function norm(s){ return String(s).replace(/\s+/g,'').toLowerCase(); }
  var tries=0;
  $('#lock-form').addEventListener('submit',function(e){
    e.preventDefault();
    var val=($('#pw').value||'').trim();
    var accepted=(Array.isArray(C.extraPasswords)?C.extraPasswords:[]).concat(C.password?[C.password]:[]).map(norm);
    var ok = accepted.length ? accepted.indexOf(norm(val))>=0 : true;
    if(ok){
      $('#lock-err').textContent='';
      try{ sessionStorage.setItem('surprise-open','1'); }catch(err){}
      go('envelope');
    } else {
      tries++;
      var box=$('#scene-lock');
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      $('#lock-err').textContent = tries>=3 ? 'مش هي. جرّبي تاني ❤' : 'الكلمة مش صح';
      $('#pw').value='';
    }
  });

  /* envelope */
  var env=$('#env'), envBusy=false;
  env.addEventListener('click',function(){
    if(envBusy) return; envBusy=true;
    env.classList.add('open');
    playAudio();
    setTimeout(function(){ go('letter'); envBusy=false; }, 1500);
  });

  function playAudio(){ var p=audio.play(); if(p&&p.catch) p.catch(function(){}); }

  /* next buttons */
  Array.prototype.forEach.call(document.querySelectorAll('[data-go]'),function(b){
    b.addEventListener('click',function(){ go(b.getAttribute('data-go')); });
  });
  $('#again').addEventListener('click',function(){ audio.pause(); audio.currentTime=0; go('lock'); });

  /* swipe */
  var sx=0, sy=0;
  document.addEventListener('touchstart',function(e){ sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
  document.addEventListener('touchend',function(e){
    if(cur==='lock'||cur==='photos') return;
    var dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
    if(Math.abs(dx)<60||Math.abs(dy)>70) return;
    var i=ORDER.indexOf(cur);
    if(dx<0 && i<ORDER.length-1) go(ORDER[i+1]);
    if(dx>0 && i>1) go(ORDER[i-1]);
  },{passive:true});

  /* music player */
  var play=$('#play'), fill=$('#fill'), timeEl=$('#time'), vinyl=$('#vinyl');
  function fmt(s){ s=Math.max(0,Math.floor(s||0)); return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2); }
  play.addEventListener('click',function(){
    if(audio.paused){ playAudio(); } else { audio.pause(); }
  });
  audio.addEventListener('play',function(){ play.innerHTML='&#10073;&#10073;'; vinyl.classList.add('spin'); });
  audio.addEventListener('pause',function(){ play.innerHTML='&#9654;'; vinyl.classList.remove('spin'); });
  audio.addEventListener('timeupdate',function(){
    if(audio.duration){ fill.style.width=(audio.currentTime/audio.duration*100)+'%'; timeEl.textContent=fmt(audio.currentTime); }
  });
  audio.addEventListener('loadedmetadata',function(){ timeEl.textContent=fmt(0); });

  /* ---------- editor ---------- */
  var params=new URLSearchParams(location.search);
  if(params.get('edit')!==null){ setupEditor(); }
  var startAt='lock';
  if(params.get('scene')){ var s=params.get('scene'); startAt = ORDER.indexOf(s)>=0?s:'lock'; }

  function setupEditor(){
    var fab=$('#edit-fab'); fab.hidden=false;
    var box=$('#editor');
    box.innerHTML=
      '<h2>تعديل الصفحة — بيتحفظ على الموبايل ده بس</h2>'+
      '<label>كلمة السر</label><input id="e-pw" type="text">'+
      '<label>اسمها</label><input id="e-name" type="text">'+
      '<label>الرسالة (كل سطر لوحده)</label><textarea id="e-msg"></textarea>'+
      '<label>التوقيع</label><input id="e-sign" type="text">'+
      '<label>الصور</label><input id="e-photos" type="file" accept="image/*" multiple>'+
      '<div class="thumbs" id="e-thumbs"></div>'+
      '<label>الأغنية (mp3)</label><input id="e-song" type="file" accept="audio/*">'+
      '<label>آخر سطر</label><input id="e-last" type="text">'+
      '<div class="row"><button id="e-close">قفل</button><button id="e-save" class="primary">حفظ</button></div>'+
      '<p class="note">الحفظ هنا بيخليك تشوف شكله على موبايلك. عشان اللينك اللي تبعتهولها يبقى فيه الكلام والصور دي، ابعتهم لـ Instinct على تليجرام وهو يحطهم وينشر تاني.</p>';
    box.hidden=true;
    $('#e-pw').value=C.password||''; $('#e-name').value=C.herName||'';
    $('#e-msg').value=(C.message||[]).join('\n'); $('#e-sign').value=C.signature||'';
    $('#e-last').value=C.closingLine||'';
    var thumbs=$('#e-thumbs'); function paintThumbs(){ thumbs.innerHTML=''; (C.photos||[]).forEach(function(p){ var i=new Image(); i.src=p.src; thumbs.appendChild(i); }); }
    paintThumbs();
    fab.addEventListener('click',function(){ box.hidden=false; });
    $('#e-close').addEventListener('click',function(){ box.hidden=true; });
    $('#e-photos').addEventListener('change',function(e){
      var files=Array.prototype.slice.call(e.target.files||[]).slice(0,8);
      if(!files.length) return;
      var out=[],done=0;
      files.forEach(function(f,idx){
        shrink(f,function(dataUrl){
          out[idx]={src:dataUrl,caption:(C.photos&&C.photos[idx]&&C.photos[idx].caption)||''};
          if(++done===files.length){ C.photos=out.filter(Boolean); paintThumbs(); rebuildStrip(); toast('الصور اتظبطت — دوس حفظ'); }
        });
      });
    });
    $('#e-song').addEventListener('change',function(e){
      var f=(e.target.files||[])[0]; if(!f) return;
      var rd=new FileReader();
      rd.onload=function(){ C.song=rd.result; audio.src=rd.result; toast('الأغنية اتظبطت — دوس حفظ'); };
      rd.readAsDataURL(f);
    });
    $('#e-save').addEventListener('click',function(){
      C.password=$('#e-pw').value.trim(); C.herName=$('#e-name').value;
      C.message=$('#e-msg').value.split('\n').map(function(s){return s.trim();}).filter(Boolean);
      C.signature=$('#e-sign').value; C.closingLine=$('#e-last').value;
      try{
        localStorage.setItem(SAVE_KEY,JSON.stringify({password:C.password,herName:C.herName,message:C.message,signature:C.signature,closingLine:C.closingLine,photos:C.photos,song:C.song}));
        toast('اتحفظ على الموبايل ✓');
      }catch(err){ toast('الصور/الأغنية كتير على المساحة — ابعتهم لـ Instinct'); }
      $('#letter-to').textContent=C.herName; $('#letter-sign').textContent=C.signature;
      body.innerHTML=''; (C.message||[]).forEach(function(line,i){ var p=el('p',null,escapeHtml(line)); p.style.setProperty('--d',(i*420+250)+'ms'); body.appendChild(p); });
      $('#closing-line').textContent=C.closingLine;
      box.hidden=true;
    });
  }

  function rebuildStrip(){
    strip.innerHTML='';
    (C.photos||[]).forEach(function(p){
      var f=el('figure','frame'); var img=new Image(); img.src=p.src; img.alt=p.caption||'';
      f.appendChild(img); if(p.caption) f.appendChild(el('figcaption',null,escapeHtml(p.caption)));
      strip.appendChild(f);
    });
  }
  function shrink(file,cb){
    var img=new Image(), url=URL.createObjectURL(file);
    img.onload=function(){
      var max=1200, w=img.width, h=img.height, sc=Math.min(1,max/Math.max(w,h));
      var c=document.createElement('canvas'); c.width=Math.round(w*sc); c.height=Math.round(h*sc);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url);
      cb(c.toDataURL('image/jpeg',0.82));
    };
    img.src=url;
  }

  go(startAt);
})();
