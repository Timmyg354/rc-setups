import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Download, Share2, Save, CopyPlus, Trash2, Car, Plus, FileText } from 'lucide-react';
import './styles.css';

const LS = {
  setups: 'rcs_setups_v1',
  memory: 'rcs_memory_v1',
  current: 'rcs_current_v1'
};

const initialMemory = {
  vehicle: [], track: [], condition: [], tyre: [], compound: [],
  frontPiston: [], rearPiston: [], frontOil: [], rearOil: [], frontSpring: [], rearSpring: [],
  frontDiff: [], centerDiff: [], rearDiff: [], frontSway: [], rearSway: []
};

const blank = {
  vehicle: '', versionName: '', date: new Date().toISOString().slice(0,10),
  frontRideHeight: '', rearRideHeight: '', frontDroop: '', rearDroop: '', frontCamber: '', rearCamber: '', frontToe: '', rearToe: '',
  frontPiston: '', rearPiston: '', frontOil: '', rearOil: '', frontSpring: '', rearSpring: '', shockNotes: '',
  frontDiff: '', centerDiff: '', rearDiff: '', diffNotes: '',
  frontSway: '', rearSway: '', tyre: '', compound: '', tyreNotes: '',
  track: '', condition: '', airTemp: '', trackTemp: '', trackNotes: '', overallNotes: ''
};

function read(key, fallback){ try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function write(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
function uid(){ return Math.random().toString(36).slice(2,9); }

function App(){
  const [setup, setSetup] = useState(() => read(LS.current, blank));
  const [setups, setSetups] = useState(() => read(LS.setups, []));
  const [memory, setMemory] = useState(() => ({...initialMemory, ...read(LS.memory, {})}));

  const update = (key, value) => {
    const next = {...setup, [key]: value};
    setSetup(next); write(LS.current, next);
  };

  const remember = (data) => {
    const next = {...memory};
    Object.keys(initialMemory).forEach(k => {
      const v = (data[k] || '').trim();
      if(v && !next[k].includes(v)) next[k] = [v, ...next[k]].slice(0, 30);
    });
    setMemory(next); write(LS.memory, next);
  };

  const saveSetup = (newVersion=false) => {
    const data = {...setup, id: newVersion ? uid() : (setup.id || uid()), updatedAt: new Date().toISOString()};
    if(newVersion){ data.version = (setups.filter(s => s.vehicle === setup.vehicle && s.track === setup.track).length + 1); }
    const exists = setups.some(s => s.id === data.id);
    const next = exists && !newVersion ? setups.map(s => s.id === data.id ? data : s) : [data, ...setups];
    setSetups(next); write(LS.setups, next); remember(data); setSetup(data); write(LS.current, data);
    alert(newVersion ? 'Saved as new version' : 'Setup saved');
  };

  const loadSetup = (s) => { setSetup(s); write(LS.current, s); window.scrollTo({top:0, behavior:'smooth'}); };
  const deleteSetup = (id) => { const next = setups.filter(s => s.id !== id); setSetups(next); write(LS.setups, next); };

  const exportPrint = () => window.print();
  const share = async () => {
    const text = `${setup.vehicle || 'RC Setup'}\nTrack: ${setup.track || '-'}\nTyre: ${setup.tyre || '-'} ${setup.compound || ''}\nDiffs: F ${setup.frontDiff || '-'} / C ${setup.centerDiff || '-'} / R ${setup.rearDiff || '-'}\nNotes: ${setup.overallNotes || '-'}`;
    if(navigator.share){ await navigator.share({title:'RC Setup', text}); }
    else { await navigator.clipboard.writeText(text); alert('Setup copied to clipboard'); }
  };

  const savedLabel = useMemo(() => setups.length ? `${setups.length} saved` : 'No saved setups yet', [setups]);

  return <div className="app">
    <header className="hero">
      <div className="brand"><div className="logo">RC</div><div><h1>RC Setups</h1><p>Buggy & Truggy setup manager</p></div></div>
      <div className="saved-pill">{savedLabel}</div>
    </header>

    <main>
      <section className="card top-card">
        <div className="field full"><label>Vehicle</label><SmartInput value={setup.vehicle} onChange={v=>update('vehicle',v)} options={memory.vehicle} placeholder="Type vehicle e.g. RC8B4.1" /></div>
        <div className="field"><label>Version name</label><input value={setup.versionName} onChange={e=>update('versionName',e.target.value)} placeholder="Baseline / Main Final" /></div>
        <div className="field"><label>Date</label><input type="date" value={setup.date} onChange={e=>update('date',e.target.value)} /></div>
      </section>

      <CompactGrid title="Ride Setup" rows={[
        ['Ride Height','frontRideHeight','rearRideHeight'], ['Droop','frontDroop','rearDroop'], ['Camber','frontCamber','rearCamber'], ['Toe','frontToe','rearToe']
      ]} setup={setup} update={update} />

      <section className="card"><h2>Shocks</h2><div className="table three"><b></b><b>Front</b><b>Rear</b>
        <span>Piston</span><SmartInput value={setup.frontPiston} onChange={v=>update('frontPiston',v)} options={memory.frontPiston}/><SmartInput value={setup.rearPiston} onChange={v=>update('rearPiston',v)} options={memory.rearPiston}/>
        <span>Oil</span><SmartInput value={setup.frontOil} onChange={v=>update('frontOil',v)} options={memory.frontOil}/><SmartInput value={setup.rearOil} onChange={v=>update('rearOil',v)} options={memory.rearOil}/>
        <span>Spring</span><SmartInput value={setup.frontSpring} onChange={v=>update('frontSpring',v)} options={memory.frontSpring}/><SmartInput value={setup.rearSpring} onChange={v=>update('rearSpring',v)} options={memory.rearSpring}/>
      </div><Notes label="Shock notes" value={setup.shockNotes} onChange={v=>update('shockNotes',v)} /></section>

      <section className="card"><h2>Diff Oils</h2><div className="grid3">
        <SmartField label="Front" value={setup.frontDiff} onChange={v=>update('frontDiff',v)} options={memory.frontDiff}/>
        <SmartField label="Centre" value={setup.centerDiff} onChange={v=>update('centerDiff',v)} options={memory.centerDiff}/>
        <SmartField label="Rear" value={setup.rearDiff} onChange={v=>update('rearDiff',v)} options={memory.rearDiff}/>
      </div><Notes label="Diff notes" value={setup.diffNotes} onChange={v=>update('diffNotes',v)} /></section>

      <section className="card"><h2>Sway Bars</h2><div className="grid2">
        <SmartField label="Front" value={setup.frontSway} onChange={v=>update('frontSway',v)} options={memory.frontSway}/>
        <SmartField label="Rear" value={setup.rearSway} onChange={v=>update('rearSway',v)} options={memory.rearSway}/>
      </div></section>

      <section className="card"><h2>Tyres</h2><div className="grid2">
        <SmartField label="Tyre" value={setup.tyre} onChange={v=>update('tyre',v)} options={memory.tyre}/>
        <SmartField label="Compound" value={setup.compound} onChange={v=>update('compound',v)} options={memory.compound}/>
      </div><Notes label="Tyre notes" value={setup.tyreNotes} onChange={v=>update('tyreNotes',v)} /></section>

      <section className="card"><h2>Track Conditions</h2><div className="grid2">
        <SmartField label="Track" value={setup.track} onChange={v=>update('track',v)} options={memory.track}/>
        <SmartField label="Condition" value={setup.condition} onChange={v=>update('condition',v)} options={memory.condition}/>
        <TextField label="Air temp" value={setup.airTemp} onChange={v=>update('airTemp',v)} placeholder="e.g. 28°C" />
        <TextField label="Track temp" value={setup.trackTemp} onChange={v=>update('trackTemp',v)} placeholder="e.g. 38°C" />
      </div><Notes label="Track notes" value={setup.trackNotes} onChange={v=>update('trackNotes',v)} /></section>

      <section className="card"><h2>Overall Notes</h2><textarea className="big" value={setup.overallNotes} onChange={e=>update('overallNotes',e.target.value)} placeholder="What changed? What did the car do?" /></section>

      <section className="card saved"><h2>Saved Setups</h2>{setups.length===0 && <p className="muted">Saved setups will appear here.</p>}{setups.map(s=><div className="setup-row" key={s.id}>
        <button onClick={()=>loadSetup(s)}><Car size={16}/><span><strong>{s.vehicle || 'Unnamed vehicle'}</strong><small>{s.track || 'No track'} • {s.versionName || `V${s.version || 1}`}</small></span></button>
        <button className="icon" onClick={()=>deleteSetup(s.id)}><Trash2 size={17}/></button>
      </div>)}</section>
    </main>

    <nav className="actions">
      <button onClick={()=>saveSetup(false)}><Save size={18}/>Save</button>
      <button onClick={()=>saveSetup(true)}><CopyPlus size={18}/>New V</button>
      <button onClick={exportPrint}><FileText size={18}/>PDF</button>
      <button onClick={share}><Share2 size={18}/>Share</button>
    </nav>
  </div>
}

function SmartInput({value,onChange,options=[],placeholder=''}){
  const id = useMemo(()=>`dl_${uid()}`,[]);
  return <><input list={id} value={value || ''} onChange={e=>onChange(e.target.value)} placeholder={placeholder || 'Type or select'} /><datalist id={id}>{options.map(o=><option value={o} key={o}/>)}</datalist></>;
}
function SmartField(p){ return <div className="field"><label>{p.label}</label><SmartInput {...p}/></div> }
function TextField({label,value,onChange,placeholder}){ return <div className="field"><label>{label}</label><input value={value || ''} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></div> }
function Notes({label,value,onChange}){ return <div className="notes"><label>{label}</label><textarea value={value || ''} onChange={e=>onChange(e.target.value)} placeholder="Add notes" /></div> }
function CompactGrid({title,rows,setup,update}){ return <section className="card"><h2>{title}</h2><div className="table three ride"><b></b><b>Front</b><b>Rear</b>{rows.map(([label,f,r])=><React.Fragment key={label}><span>{label}</span><input value={setup[f]} onChange={e=>update(f,e.target.value)} placeholder="--"/><input value={setup[r]} onChange={e=>update(r,e.target.value)} placeholder="--"/></React.Fragment>)}</div></section> }

createRoot(document.getElementById('root')).render(<App/>);
