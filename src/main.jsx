import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Input, Chip } from '@heroui/react';
import './theme.css';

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
  useEffect(() => {
    let active = true;
    if (!product.cid) { setStatus('Для соды отдельная модель пока недоступна: это кристалл из ионов.'); return; }
    if (!window.$3Dmol) { setStatus('Не удалось загрузить 3D-просмотр. Проверь интернет и обнови страницу.'); return; }
    fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${product.cid}/SDF?record_type=3d`)
      .then(response => { if (!response.ok) throw new Error(); return response.text(); })
      .then(data => { if (!active) return; const viewer = window.$3Dmol.createViewer(element.current, {backgroundColor:'#f4f6fb'}); viewer.addModel(data,'sdf'); viewer.setStyle({}, {stick:{radius:0.16}, sphere:{scale:0.3}}); viewer.zoomTo(); viewer.render(); setStatus('Поворачивай модель пальцем или мышью'); })
      .catch(() => { if (active) setStatus('Не удалось загрузить модель. Проверь интернет и попробуй снова.'); });
    return () => { active = false; };
  }, [product]);
  return <><div className="viewer" ref={element} aria-label="Пространственная модель молекулы"/><p className="viewer-status" role="status">{status}</p></>;
}
function App() {
  const [query,setQuery] = useState(''); const [selected,setSelected] = useState([]); const [product,setProduct] = useState(null);
  const visible = products.filter(p => `${p.name} ${p.formula}`.toLowerCase().includes(query.toLowerCase().trim()));
  const match = recipes.find(r => r.composition === [...selected].sort().join(','));
  const addAtom = id => setSelected(current => current.length < 8 ? [...current,id] : current);
  return <main className="shell"><header className="topbar"><a className="logo" href="#top"><span>✳</span> Molecula</a><a className="header-link" href="#builder">Конструктор ↗</a></header>
    <section className="intro" id="top"><Chip color="accent" variant="soft">МАЛЕНЬКАЯ НАУКА</Chip><h1>Большой мир<br/><span>маленьких молекул.</span></h1><p>Исследуй привычные вещи, рассматривай молекулы в 3D и собирай свои первые соединения.</p><Button variant="primary" onPress={() => document.getElementById('library').scrollIntoView({behavior:'smooth'})}>Исследовать библиотеку ↗</Button><div className="intro-art" aria-hidden="true"><i></i><b>H</b><b>O</b><b>H</b><small>H₂O</small></div></section>
    <section className="library" id="library"><div className="section-heading"><div><p className="eyebrow">ИССЛЕДУЙ ВОКРУГ</p><h2>Библиотека веществ</h2><p>Знакомые вещи состоят из удивительных частиц.</p></div><span className="count">{products.length} веществ</span></div><label className="search-label" htmlFor="search">Поиск по названию или формуле</label><Input id="search" className="search" placeholder="Например, вода или H₂O" value={query} onChange={e=>setQuery(e.target.value)}/><div className="product-grid">{visible.map(p=><Card key={p.id} className="product-card"><Card.Content><button className="product-action" onClick={()=>setProduct(p)}><span className={`product-icon ${p.id}`}>{p.icon}</span><span className="product-category">{p.category}</span><strong>{p.name}</strong><span className="product-footer"><span>{p.formula}</span><span>↗</span></span></button></Card.Content></Card>)}{!visible.length && <p className="empty">Ничего не найдено. Попробуй другое название.</p>}</div></section>
    <section className="builder" id="builder"><div className="section-heading"><div><p className="eyebrow">ПОПРОБУЙ САМ</p><h2>Собери молекулу</h2><p>Нажми на атом или перетащи его на рабочее поле.</p></div><span className="count">✦ Лаборатория</span></div><Card className="builder-card"><Card.Content><div className="workspace" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault(); const id=e.dataTransfer.getData('text/plain'); if(atoms.some(a=>a.id===id)) addAtom(id);}}><div className="workspace-top"><span>ТВОЯ МОЛЕКУЛА</span><Button size="sm" variant="ghost" onPress={()=>setSelected([])}>Очистить ↺</Button></div><div className="workspace-atoms">{selected.length ? selected.map((id,i)=><button key={i} className={`atom ${atoms.find(a=>a.id===id).color}`} onClick={()=>setSelected(selected.filter((_,index)=>index!==i))} aria-label={`Убрать ${id}`}>{id}<sup>×</sup></button>) : <div className="placeholder"><span>＋</span><p>Добавь сюда атомы</p></div>}</div><div className="result">{match ? <><strong>{products.find(p=>p.id===match.id).name} · {products.find(p=>p.id===match.id).formula}</strong><Button size="sm" variant="primary" onPress={()=>setProduct(products.find(p=>p.id===match.id))}>Посмотреть в 3D ↗</Button></> : <span>Для воды попробуй добавить два H и один O</span>}</div></div><div className="atom-heading"><strong>Выбери атомы</strong><span>нажми или перетащи</span></div><div className="atom-grid">{atoms.map(a=><button key={a.id} className="atom-choice" draggable onDragStart={e=>e.dataTransfer.setData('text/plain',a.id)} onClick={()=>addAtom(a.id)}><span className={`atom ${a.color}`}>{a.id}</span><strong>{a.name}</strong><small>{a.id}</small></button>)}</div></Card.Content></Card></section><footer>✳ молекула <span>Маленькие открытия каждый день.</span></footer>
    {product && <div className="overlay" onClick={()=>setProduct(null)}><Card className="detail" role="dialog" aria-modal="true" aria-label={product.name} onClick={e=>e.stopPropagation()}><Card.Content><div className="detail-head"><div><p className="eyebrow">{product.category.toUpperCase()}</p><h2>{product.name}</h2><strong className="detail-formula">{product.formula}</strong></div><Button isIconOnly variant="ghost" aria-label="Закрыть" onPress={()=>setProduct(null)}>✕</Button></div><MoleculeViewer key={product.id} product={product}/><p className="detail-description">{product.desc}</p><a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${product.cid || 'Sodium-bicarbonate'}`} target="_blank" rel="noreferrer">Подробнее в PubChem ↗</a></Card.Content></Card></div>}</main>;
}
createRoot(document.getElementById('root')).render(<App/>);
