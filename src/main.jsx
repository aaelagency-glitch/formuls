import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Input, Chip } from '@heroui/react';
import './theme.css';
import './improvements.css';

const products = [
  { id:'water', name:'Вода', formula:'H₂O', icon:'💧', cid:962, desc:'Один атом кислорода и два атома водорода. Вода растворяет многие вещества.', category:'В природе' },
  { id:'soda', name:'Пищевая сода', formula:'NaHCO₃', icon:'🧂', desc:'Сода состоит из ионов натрия и гидрокарбоната. С кислотой она выделяет пузырьки углекислого газа.', category:'На кухне' },
  { id:'co2', name:'Углекислый газ', formula:'CO₂', icon:'🫧', cid:280, desc:'Один атом углерода и два атома кислорода. Углекислый газ содержится в воздухе.', category:'В природе' },
  { id:'carbonic', name:'Угольная кислота', formula:'H₂CO₃', icon:'🧪', cid:767, desc:'Молекула, связанная с углекислым газом и водой.', category:'В лаборатории' },
  { id:'vinegar', name:'Уксусная кислота', formula:'CH₃COOH', icon:'🍋', cid:176, desc:'Уксус содержит уксусную кислоту, растворённую в воде.', category:'На кухне' },
  { id:'sugar', name:'Сахароза', formula:'C₁₂H₂₂O₁₁', icon:'🍬', cid:5988, desc:'Сахароза состоит из углерода, водорода и кислорода.', category:'На кухне' },
];
const atoms = [{id:'H',name:'Водород',color:'hydrogen'}, {id:'O',name:'Кислород',color:'oxygen'}, {id:'C',name:'Углерод',color:'carbon'}, {id:'N',name:'Азот',color:'nitrogen'}];
const recipes = [{composition:'H,H,O', id:'water'}, {composition:'C,O,O',id:'co2'}];

function MoleculeViewer({ product }) {
  const element = useRef(null);
  const [status,setStatus] = useState('Загружаем модель…');
  const [attempt,setAttempt] = useState(0);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setFailed(false); setStatus('Загружаем модель…');
    if (!product.cid) { setStatus('Для соды отдельная модель пока недоступна: это кристалл из ионов.'); return; }
    const loadLibrary = () => window.$3Dmol ? Promise.resolve() : new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = 'https://cdn.jsdelivr.net/npm/3dmol@2.5.5/build/3Dmol-min.js'; script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
    });
    loadLibrary().then(() => fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${product.cid}/SDF?record_type=3d`))
      .then(response => { if (!response.ok) throw new Error(); return response.text(); })
      .then(data => { if (!active) return; element.current.replaceChildren(); const viewer = window.$3Dmol.createViewer(element.current, {backgroundColor:'#f4f6fb'}); viewer.addModel(data,'sdf'); viewer.setStyle({}, {stick:{radius:0.16}, sphere:{scale:0.3}}); viewer.zoomTo(); viewer.render(); setStatus('Поворачивай модель пальцем или мышью'); })
      .catch(() => { if (active) { setStatus('Не удалось загрузить модель. Проверь интернет и попробуй снова.'); setFailed(true); } });
    return () => { active = false; };
  }, [product,attempt]);
  return <><div className="viewer" ref={element} aria-label="Пространственная модель молекулы"/><p className="viewer-status" role="status">{status}</p>{failed && <Button size="sm" variant="secondary" onPress={()=>setAttempt(value=>value+1)}>Попробовать снова</Button>}{product.cid && !failed && <div className="legend" aria-label="Цвета атомов"><span><i className="legend-h"/>Водород</span><span><i className="legend-o"/>Кислород</span><span><i className="legend-c"/>Углерод</span><span><i className="legend-n"/>Азот</span></div>}</>;
}
function AtomChoice({ atom, addAtom, workspaceRef }) {
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState(null);
  function finish(event) {
    if (!drag.current) return;
    const moved = drag.current.moved; suppressClick.current = moved; const rect = workspaceRef.current?.getBoundingClientRect();
    if (moved && rect && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) addAtom(atom.id);
    drag.current = null; setPreview(null);
  }
  return <><button className="atom-choice" onPointerDown={event=>{ drag.current={x:event.clientX,y:event.clientY,moved:false}; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event=>{ if (!drag.current) return; if (Math.hypot(event.clientX-drag.current.x,event.clientY-drag.current.y)>10) drag.current.moved=true; if(drag.current.moved) setPreview({x:event.clientX,y:event.clientY}); }} onPointerUp={finish} onPointerCancel={()=>{drag.current=null;setPreview(null);}} onClick={()=>{if(!suppressClick.current) addAtom(atom.id); suppressClick.current=false;}}><span className={`atom ${atom.color}`}>{atom.id}</span><strong>{atom.name}</strong><small>{atom.id}</small></button>{preview && <span className={`atom drag-preview ${atom.color}`} style={{left:preview.x,top:preview.y}} aria-hidden="true">{atom.id}</span>}</>;
}
function App() {
  const [query,setQuery] = useState(''); const [selected,setSelected] = useState([]); const [product,setProduct] = useState(null);
  const [discoveries,setDiscoveries] = useState([]);
  const workspaceRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocus = useRef(null);
  const visible = products.filter(p => `${p.name} ${p.formula}`.toLowerCase().includes(query.toLowerCase().trim()));
  const match = recipes.find(r => r.composition === [...selected].sort().join(','));
  const addAtom = id => setSelected(current => current.length < 8 ? [...current,id] : current);
  useEffect(() => { if (match) setDiscoveries(current => current.includes(match.id) ? current : [...current,match.id]); }, [match]);
  useEffect(() => {
    if (!product) return;
    previousFocus.current = document.activeElement;
    dialogRef.current?.showModal();
    return () => { dialogRef.current?.close(); previousFocus.current?.focus(); };
  }, [product]);
  return <main className="shell"><header className="topbar"><a className="logo" href="#top"><span>✳</span> Molecula</a><a className="header-link" href="#builder">Конструктор ↗</a></header>
    <section className="intro" id="top"><Chip color="accent" variant="soft">МАЛЕНЬКАЯ НАУКА</Chip><h1>Большой мир<br/><span>маленьких молекул.</span></h1><p>Исследуй привычные вещи, рассматривай молекулы в 3D и собирай их состав.</p><div className="intro-actions"><Button variant="primary" onPress={() => document.getElementById('library').scrollIntoView({behavior:'smooth'})}>Библиотека ↗</Button><Button variant="secondary" onPress={() => document.getElementById('builder').scrollIntoView({behavior:'smooth'})}>Собрать состав ↗</Button></div><div className="intro-art" aria-hidden="true"><i></i><b>H</b><b>O</b><b>H</b><small>H₂O</small></div></section>
    <section className="library" id="library"><div className="section-heading"><div><p className="eyebrow">ИССЛЕДУЙ ВОКРУГ</p><h2>Библиотека веществ</h2><p>Знакомые вещи состоят из удивительных частиц.</p></div><span className="count">{products.length} веществ</span></div><label className="search-label" htmlFor="search">Поиск по названию или формуле</label><Input id="search" className="search" placeholder="Например, вода или H₂O" value={query} onChange={e=>setQuery(e.target.value)}/><div className="product-grid">{visible.map(p=><Card key={p.id} className="product-card"><Card.Content><button className="product-action" onClick={()=>setProduct(p)}><span className={`product-icon ${p.id}`}>{p.icon}</span><span className="product-category">{p.category}</span><strong>{p.name}</strong><span className="product-footer"><span>{p.formula}</span><span>↗</span></span></button></Card.Content></Card>)}{!visible.length && <p className="empty">Ничего не найдено. Попробуй другое название.</p>}</div></section>
    <section className="builder" id="builder"><div className="section-heading"><div><p className="eyebrow">ПОПРОБУЙ САМ</p><h2>Собери состав молекулы</h2><p>Добавь атомы нажатием или перетащи их на поле. Здесь мы считаем атомы, а связи можно увидеть в 3D.</p></div><span className="count">✦ Лаборатория</span></div><Card className="builder-card"><Card.Content><div className="workspace" ref={workspaceRef}><div className="workspace-top"><span>ТВОИ АТОМЫ</span><Button size="sm" variant="ghost" onPress={()=>setSelected([])}>Очистить ↺</Button></div><div className="workspace-atoms">{selected.length ? selected.map((id,i)=><button key={i} className={`atom ${atoms.find(a=>a.id===id).color}`} onClick={()=>setSelected(selected.filter((_,index)=>index!==i))} aria-label={`Убрать ${id}`}>{id}<sup>×</sup></button>) : <div className="placeholder"><span>＋</span><p>Добавь сюда атомы</p></div>}</div><div className="result" aria-live="polite">{match ? <><div><strong>✦ Открытие: {products.find(p=>p.id===match.id).name} · {products.find(p=>p.id===match.id).formula}</strong><p>Теперь посмотри, как атомы соединены в пространстве!</p></div><Button size="sm" variant="primary" onPress={()=>setProduct(products.find(p=>p.id===match.id))}>Посмотреть в 3D ↗</Button></> : <span>Для воды попробуй добавить два H и один O</span>}</div></div><div className="atom-heading"><strong>Выбери атомы</strong><span>нажми или перетащи</span></div><div className="atom-grid">{atoms.map(a=><AtomChoice key={a.id} atom={a} addAtom={addAtom} workspaceRef={workspaceRef}/>)}</div><div className="progress-note"><strong>Твои открытия: {discoveries.length} / {recipes.length}</strong><span>{discoveries.length === 0 ? 'Начни с воды — это первый шаг к своему городу.' : discoveries.length === 1 ? 'Попробуй собрать ещё и углекислый газ: C + O + O.' : 'Все первые составы собраны! Город появится в следующей главе.'}</span></div></Card.Content></Card></section><footer>✳ Molecula <span>Маленькие открытия каждый день.</span></footer>
    {product && <dialog ref={dialogRef} className="detail-dialog" aria-label={product.name} onCancel={event=>{event.preventDefault();setProduct(null);}} onClick={event=>{if(event.target===event.currentTarget)setProduct(null);}}><Card className="detail"><Card.Content><div className="detail-head"><div><p className="eyebrow">{product.category.toUpperCase()}</p><h2>{product.name}</h2><strong className="detail-formula">{product.formula}</strong></div><Button isIconOnly variant="ghost" aria-label="Закрыть" onPress={()=>setProduct(null)}>✕</Button></div><MoleculeViewer key={product.id} product={product}/><p className="detail-description">{product.desc}</p><a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${product.cid || 'Sodium-bicarbonate'}`} target="_blank" rel="noreferrer">Подробнее в PubChem ↗</a></Card.Content></Card></dialog>}</main>;
}
createRoot(document.getElementById('root')).render(<App/>);
