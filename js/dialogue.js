
  (() => {
    const STORAGE_KEY = 'phoNho_seenIntro';
    const DEFAULT_LINES = [
      "Chào thị trưởng mới! Sếp Ckeem đích thân ra đón đâym.",
      "Tiền thì ít mà đòi xây cả phố... nhớ kéo đường trước nhém.",
      "Cứ cắm điện nước đủ là dân kéo về ầm ầm luômn.",
      "Thôi bớt nhìn sếp, bấm bắt đầu rồi xây lẹ đi... gâum!"
    ];
    const overlay = document.getElementById('npc-intro-overlay');
    const card = document.getElementById('npc-dialog-card');
    const nameEl = document.getElementById('npc-speaker-name');
    const textEl = document.getElementById('npc-dialog-text');
    const dotsEl = document.getElementById('npc-dots');
    const nextBtn = document.getElementById('npc-next-btn');
    const skipBtn = document.getElementById('npc-skip-btn');
    if (!overlay || !card || !textEl || !nextBtn || !skipBtn) return;

    let lines = DEFAULT_LINES.slice();
    let idx = 0, charPos = 0, typing = false, timer = null;
    let generation = 0, letters = 0, nextTick = 2, lastBark = -Infinity;
    let activeVoice = null, greeted = false, unlockPending = null;
    const soundBtn = document.getElementById('npc-sound-btn');
    const visible = () => overlay.classList.contains('show') && !document.hidden;
    const api = () => window.phoIntroAudio75;
    const syncIcon = () => {
      const on = !api()?.muted() && api()?.status() === 'running';
      soundBtn.setAttribute('aria-label',on?'Tắt âm thanh':'Bật âm thanh / thử tiếng gâu');
      soundBtn.title=soundBtn.getAttribute('aria-label');
      soundBtn.setAttribute('aria-pressed',String(on));
      document.getElementById('npc-sound-wave').style.display=on?'':'none';
      document.getElementById('npc-sound-slash').style.display=on?'none':'';
    };
    const unlock = (hello=false, force=false) => {
      try {
        const ac=force?api()?.enable():api()?.unlock();
        if(!ac){syncIcon();return;}
        const token=generation;
        const ready=()=>{syncIcon();if(hello && visible() && token===generation && !greeted && !api()?.muted() && ac.state==='running') bark(true);};
        if(ac.state==='running'){ready();return;}
        if(!unlockPending){unlockPending=Promise.resolve(ac.resume()).catch(()=>{}).finally(()=>{unlockPending=null;syncIcon();});}
        unlockPending.then(ready).catch(()=>{});
      }catch(_){syncIcon();}
    };
    for(const evt of ['pointerdown','touchstart','click']) document.addEventListener(evt,e=>{if(visible()&&!soundBtn.contains(e.target))unlock(false);},{capture:true,passive:true});
    const cancelVoice = () => {
      const v=activeVoice;activeVoice=null;if(!v)return;
      try {
        const t=v.ac.currentTime,g=v.gain.gain;
        if(v.ac.state!=='running'){v.gain.disconnect();for(const o of v.oscs)try{o.stop();}catch(_){};return;}
        if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{const level=Math.max(.001,g.value);g.cancelScheduledValues(t);g.setValueAtTime(level,t);}
        g.linearRampToValueAtTime(0,t+.008);for(const o of v.oscs)try{o.stop(t+.010);}catch(_){}
      }catch(_){try{v.gain.disconnect();}catch(_){}}
    };
    window.stopIntroVoice75=()=>{cancelVoice();window.stopNoirBark140?.();syncIcon();};
    // V77: embedded mono PCM sample, extracted from supplied pug recording.
    const barkPCM77 = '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';
    let barkBuffer77 = null, barkContext77 = null;
    const sample77 = ac => {
      if(barkContext77===ac && barkBuffer77)return barkBuffer77;
      const raw=atob(barkPCM77), buf=ac.createBuffer(1,raw.length/2,24000), dst=buf.getChannelData(0);
      for(let i=0;i<dst.length;i++){let v=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);dst[i]=(v>=32768?v-65536:v)/32768;}
      barkContext77=ac;barkBuffer77=buf;return buf;
    };
    // V140: separate short, lower-pitched SFX using the same PCM buffer and SFX bus.
    let noirVoice140=null;
    window.stopNoirBark140=()=>{const v=noirVoice140;noirVoice140=null;if(!v)return;try{v.src.stop();}catch(_){};try{v.gain.disconnect();}catch(_){}};
    window.playNoirBark140=(accent=false)=>{
      if(document.hidden||!document.body.classList.contains('corrupted-mode')||noirVoice140)return false;
      const out=api()?.output();if(!out)return false;
      const nodes=[];
      try{
        const {ac,bus}=out,t=ac.currentTime,src=ac.createBufferSource(),gain=ac.createGain(),tone=ac.createBiquadFilter();
        nodes.push(src,gain,tone);src.buffer=sample77(ac);
        const rate=accent?.82:.96,dur=src.buffer.duration/rate;
        src.playbackRate.value=rate;tone.type='lowpass';tone.frequency.value=2100;tone.Q.value=.45;
        const end=t+dur,peak=accent?.58:.42;
        gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(peak,t+Math.min(.018,dur*.2));gain.gain.setValueAtTime(peak,end-Math.min(.045,dur*.3));gain.gain.linearRampToValueAtTime(.001,end);
        src.connect(tone).connect(gain).connect(bus);const v={src,gain};noirVoice140=v;
        src.onended=()=>{if(noirVoice140===v)noirVoice140=null;for(const n of nodes)try{n.disconnect();}catch(_){}};
        src.start(t);return true;
      }catch(_){noirVoice140=null;for(const n of nodes)try{n.disconnect();}catch(_){};return false;}
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)window.stopNoirBark140();});
    window.addEventListener('pagehide',window.stopNoirBark140);
    const bark = (accent=false) => {
      if(!visible())return false;
      const out=api()?.output();syncIcon();
      if(!out||activeVoice||(!accent&&performance.now()-lastBark<105))return false;
      const nodes=[];
      try{
        const {ac,bus}=out,t=ac.currentTime,src=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter();
        nodes.push(src,gain,filter);src.buffer=sample77(ac);
        const rate=(accent?1.33:1.845)*(.96+Math.random()*.08),dur=src.buffer.duration/rate;
        src.playbackRate.value=rate;
        gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(accent?.71:.585,t+.016);gain.gain.setValueAtTime(accent?.71:.585,t+dur-.028);gain.gain.linearRampToValueAtTime(.001,t+dur);
        filter.type='lowpass';filter.frequency.value=2900;filter.Q.value=.55;src.connect(filter).connect(gain).connect(bus);
        const voice={ac,oscs:[src],gain};activeVoice=voice;
        src.onended=()=>{if(activeVoice===voice)activeVoice=null;for(const n of nodes)try{n.disconnect();}catch(_){}};
        src.start(t);src.stop(t+dur+.002);
        lastBark=performance.now();greeted=true;console.log('[SFX]',ac.state,'soft sample V78');return true;
      }catch(_){activeVoice=null;for(const n of nodes)try{n.disconnect();}catch(_){};return false;}
    };
    window.playDogBark=()=>{cancelVoice();if(!bark(true))unlock(true);};
    soundBtn.addEventListener('click',e=>{e.stopPropagation();const on=soundBtn.getAttribute('aria-pressed')==='true';cancelVoice();if(on){api()?.toggleOff();syncIcon();}else{greeted=false;unlock(true,true);}});
    const renderDots = () => {
      dotsEl.innerHTML = '';
      lines.forEach((_, i) => {
        const d = document.createElement('span');
        d.className = 'npc-dot' + (i === idx ? ' active' : '');
        dotsEl.appendChild(d);
      });
    };
    const stopTyping = () => {
      generation++;
      if (timer !== null) { clearTimeout(timer); timer = null; }
      typing = false; cancelVoice();
    };
    const updateNextLabel = () => {
      nextBtn.textContent = (idx >= lines.length - 1) ? 'Gâu luôn sếp!' : 'Gâu tiếp ▸';
    };
    const playLine = (i) => {
      stopTyping(); idx=i; charPos=0; letters=0; nextTick=3;
      const full=lines[idx] || '', chars=Array.from(full), token=generation;
      textEl.textContent=''; typing=true; renderDots(); updateNextLabel();
      if(i>0 && !bark(true)){greeted=false;unlock(true);}
      const step=()=>{
        if(token!==generation || !overlay.classList.contains('show')) return;
        if(charPos>=chars.length){typing=false;timer=null;return;}
        const ch=chars[charPos++]; textEl.textContent=chars.slice(0,charPos).join('');
        if(/\p{L}/u.test(ch) && ++letters>=nextTick){letters=0;nextTick=3+(Math.random()<.45?1:0);bark();}
        if(charPos>=chars.length){typing=false;timer=null;return;}
        const pause=/[.!?…]/.test(ch)?(chars[charPos]===ch?35:155):/[,;:\n]/.test(ch)?75:0;
        timer=setTimeout(step,32+pause);
      };
      timer=setTimeout(step, i>0?170:32);
    };
    const closeDialog = () => {
      stopTyping(); overlay.classList.remove('show');
      document.body.classList.remove('npc-intro-open');
      try { localStorage.setItem(STORAGE_KEY, '1'); } catch (_) {}
    };
    const advance = () => {
      if(typing){stopTyping();textEl.textContent=lines[idx] || '';if(!greeted)unlock(true);return;}
      if(idx+1<lines.length)playLine(idx+1);else closeDialog();
    };
    window.showNpcIntro = (customLines, speakerName, customVoice) => {
      lines = (Array.isArray(customLines) && customLines.length > 0) ? customLines : DEFAULT_LINES.slice();
      if (nameEl) nameEl.textContent = speakerName || 'Sếp Ckeem';
      greeted=false;overlay.classList.add('show'); document.body.classList.add('npc-intro-open');syncIcon();playLine(0);
    };
    card.addEventListener('click', (e) => {
      if (skipBtn.contains(e.target) || soundBtn.contains(e.target)) return;
      if(nextBtn.contains(e.target)) advance();
      else if(typing){stopTyping();textEl.textContent=lines[idx] || ''; if(!greeted)unlock(true);}
      else if(!greeted)unlock(true);
    });
    skipBtn.addEventListener('click', (e) => {e.stopPropagation();closeDialog();});
    new MutationObserver(()=>{if(!overlay.classList.contains('show'))stopTyping();}).observe(overlay,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelVoice();});
    window.addEventListener('pagehide',stopTyping);
  })();
  