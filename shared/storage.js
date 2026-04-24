// storage-supabase.js
// Camada de persistência: Supabase com fallback para localStorage
// Expõe a mesma API do PascomStore anterior para compatibilidade

(function(){
  const SUPABASE_URL = 'https://teosjcsistcmeqzbekvw.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_JNdSt_fNpVqIx2IQ4Pu2Ww_bNS8aJfE';
  const TABLE = 'pascom_respostas';
  const LS_KEY = 'pascom_respostas_v2';
  const TWEAKS_KEY = 'pascom_tweaks_v1';

  // Estado local (cache + fallback se API falhar)
  let cache = [];
  let useSupabase = true;
  let supabase = null;
  let subscribers = new Set();

  // BroadcastChannel para abas no mesmo dispositivo
  let channel = null;
  try { channel = new BroadcastChannel('pascom'); } catch(e){}

  function loadLS(){
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
    catch(e) { return []; }
  }
  function saveLS(arr){
    try { localStorage.setItem(LS_KEY, JSON.stringify(arr)); } catch(e){}
  }

  function notify(){
    subscribers.forEach(fn => { try { fn(); } catch(e){} });
    try { channel && channel.postMessage({type:'update'}); } catch(e){}
  }

  // --- Setup Supabase (assume script CDN carregado antes) ---
  function initSupabase(){
    try {
      if(window.supabase && window.supabase.createClient){
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        return true;
      }
    } catch(e){ console.warn('Supabase init falhou', e); }
    useSupabase = false;
    return false;
  }

  async function fetchAll(){
    if(!useSupabase || !supabase){
      cache = loadLS();
      return cache;
    }
    try {
      const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .order('created_at', { ascending: false });
      if(error) throw error;
      cache = (data || []).map(r => ({
        id: r.id,
        text: r.text,
        status: r.status,
        createdAt: new Date(r.created_at).getTime()
      }));
      saveLS(cache);
      return cache;
    } catch(e){
      console.warn('Supabase fetch falhou, usando cache', e);
      cache = loadLS();
      return cache;
    }
  }

  async function add(text){
    const clean = String(text).trim().slice(0,120);
    if(!clean) return null;

    if(useSupabase && supabase){
      try {
        const { data, error } = await supabase
          .from(TABLE)
          .insert({ text: clean, status: 'pending' })
          .select()
          .single();
        if(error) throw error;
        const item = {
          id: data.id, text: data.text, status: data.status,
          createdAt: new Date(data.created_at).getTime()
        };
        cache = [item, ...cache];
        saveLS(cache);
        notify();
        return item;
      } catch(e){
        console.warn('Supabase insert falhou, salvando local', e);
      }
    }
    // Fallback local
    const item = {
      id: 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2,7),
      text: clean,
      status: 'pending',
      createdAt: Date.now()
    };
    cache = [item, ...cache];
    saveLS(cache);
    notify();
    return item;
  }

  async function updateStatus(id, status){
    // Otimista
    cache = cache.map(r => r.id === id ? {...r, status} : r);
    saveLS(cache); notify();
    if(useSupabase && supabase && !String(id).startsWith('local_')){
      try {
        await supabase.from(TABLE).update({ status }).eq('id', id);
      } catch(e){ console.warn('update falhou', e); }
    }
  }

  async function approveAll(){
    cache = cache.map(r => r.status === 'pending' ? {...r, status: 'approved'} : r);
    saveLS(cache); notify();
    if(useSupabase && supabase){
      try {
        await supabase.from(TABLE).update({ status: 'approved' }).eq('status', 'pending');
      } catch(e){ console.warn('approveAll falhou', e); }
    }
  }

  async function remove(id){
    cache = cache.filter(r => r.id !== id);
    saveLS(cache); notify();
    if(useSupabase && supabase && !String(id).startsWith('local_')){
      try { await supabase.from(TABLE).delete().eq('id', id); }
      catch(e){ console.warn('remove falhou', e); }
    }
  }

  async function clear(){
    cache = [];
    saveLS(cache); notify();
    if(useSupabase && supabase){
      try { await supabase.from(TABLE).delete().neq('id', '00000000-0000-0000-0000-000000000000'); }
      catch(e){ console.warn('clear falhou', e); }
    }
  }

  async function generateFake(count){
    const targets = [
      "minha mãe","meu pai","meus filhos","meus colegas de trabalho",
      "quem cruza meu caminho","meu vizinho","meus amigos","meu namorado",
      "minha namorada","meu marido","minha esposa","meus alunos",
      "meus professores","as pessoas tristes","quem precisa de escuta",
      "meu irmão","minha irmã","os jovens da paróquia","meus avós",
      "as crianças","quem está longe da fé","quem duvida","meus seguidores",
      "os doentes","os encarcerados","os moradores de rua","os idosos sozinhos",
      "quem me fere","quem me ama","minha comunidade","o grupo de oração",
      "quem está em luto","os casais em crise","os recém-chegados",
      "quem não acredita em si","meu chefe","meus subordinados",
      "os pobres","as famílias refugiadas","meus primos","pessoas do ônibus",
      "quem me pede conselho","os cansados","os desanimados","os sem esperança",
      "os que buscam sentido","meus filhos adolescentes","os desempregados",
      "as crianças da catequese","quem está doente","os que não conheci ainda",
      "toda pessoa que me olha nos olhos","quem tem fome","quem tem sede de Deus",
      "os presos","os esquecidos","quem trabalha comigo","quem me serve",
      "as pessoas da minha rua","quem me escreve","os pecadores",
      "quem se sente indigno","os meus inimigos","a vizinhança","quem me pede ajuda",
      "os voluntários","o próximo que Deus colocar hoje","os que eu ignoro",
      "quem me contradiz","os perdidos","os convertidos","os que ainda vão crer"
    ];
    const n = Math.max(1, Math.min(200, count|0));
    const rows = [];
    for(let i = 0; i < n; i++){
      rows.push({
        text: targets[Math.floor(Math.random() * targets.length)],
        status: 'pending'
      });
    }
    if(useSupabase && supabase){
      try {
        const { data, error } = await supabase.from(TABLE).insert(rows).select();
        if(error) throw error;
        await fetchAll(); notify();
        return;
      } catch(e){ console.warn('fake insert falhou, local', e); }
    }
    const localItems = rows.map((r,i) => ({
      id: 'local_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2,5),
      ...r,
      createdAt: Date.now() - Math.floor(Math.random()*60000)
    }));
    cache = [...localItems, ...cache];
    saveLS(cache); notify();
  }

  // Realtime subscription via Supabase
  function subscribeRealtime(){
    if(!useSupabase || !supabase) return;
    try {
      supabase
        .channel('pascom-rt')
        .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, async () => {
          await fetchAll(); notify();
        })
        .subscribe();
    } catch(e){ console.warn('RT subscribe falhou', e); }
  }

  function subscribe(fn){
    subscribers.add(fn);
    const onMsg = () => fn();
    const onStorage = (e) => { if(e.key === LS_KEY) { cache = loadLS(); fn(); } };
    try { channel && channel.addEventListener('message', onMsg); } catch(e){}
    window.addEventListener('storage', onStorage);
    return () => {
      subscribers.delete(fn);
      try { channel && channel.removeEventListener('message', onMsg); } catch(e){}
      window.removeEventListener('storage', onStorage);
    };
  }

  // Acesso síncrono ao cache
  const Store = {
    ready: false,
    mode(){ return useSupabase ? 'supabase' : 'local'; },
    all(){ return cache.slice(); },
    approved(){ return cache.filter(r => r.status === 'approved'); },
    pending(){ return cache.filter(r => r.status === 'pending'); },
    rejected(){ return cache.filter(r => r.status === 'rejected'); },
    add, updateStatus, approveAll, remove, clear, generateFake,
    subscribe, refresh: fetchAll,

    tweaks(){
      try { return JSON.parse(localStorage.getItem(TWEAKS_KEY) || '{}'); }
      catch(e) { return {}; }
    },
    saveTweaks(obj){
      localStorage.setItem(TWEAKS_KEY, JSON.stringify(obj));
      try { channel && channel.postMessage({type:'tweaks'}); } catch(e){}
    },

    async init(){
      initSupabase();
      await fetchAll();
      subscribeRealtime();
      // Polling de segurança a cada 3s (para casos sem realtime)
      setInterval(() => { fetchAll().then(() => notify()); }, 4000);
      Store.ready = true;
      notify();
    }
  };

  window.PascomStore = Store;
})();
