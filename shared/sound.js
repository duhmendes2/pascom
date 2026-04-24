// Som sintetizado via Web Audio — chime suave para quando palavra chega no painel
(function(){
  let ctx = null;
  function ensure(){
    if(!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch(e) { return null; }
    }
    return ctx;
  }
  function chime(base){
    const c = ensure(); if(!c) return;
    if(c.state === 'suspended') c.resume().catch(()=>{});
    const now = c.currentTime;
    // Dois harmônicos com envelope suave
    [base, base * 1.5].forEach((freq, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.06 - i * 0.02, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      o.connect(g).connect(c.destination);
      o.start(now);
      o.stop(now + 2.3);
    });
  }
  window.PascomSound = {
    arrive(){
      // aleatória entre algumas notas suaves (pentatônica)
      const notes = [392.00, 440.00, 523.25, 587.33, 659.25]; // G4 A4 C5 D5 E5
      chime(notes[Math.floor(Math.random() * notes.length)]);
    },
    unlock(){ ensure(); if(ctx && ctx.state === 'suspended') ctx.resume().catch(()=>{}); }
  };
})();
