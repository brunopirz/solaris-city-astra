import {dist,district,clamp} from './physics.js'
import {missions} from './story.js'
import {drawMap,mapClick} from './map.js'
import {icon,logo} from './icons.js'
import {guns,venues,wardrobe,wares} from './economy.js'
import {fresh,readSave} from './session.js'
import {catalog} from './fleet.js'
const $=s=>document.getElementById(s)
const fmt=n=>'$'+Math.floor(n).toLocaleString('pt-BR')
const clock=h=>[Math.floor(h),Math.floor(h*60)%60].map(n=>('0'+n).slice(-2)).join(':')
const caption=id=>id===0?'Prólogo':id<16?'Capítulo '+('0'+id).slice(-2):'Atividade '+(id-15)
const row=(n,label,extra='',cls='')=>'<button data-action="'+n+'" class="'+cls+'"><span>'+label+'</span>'+extra+'</button>'
const nav=(act,label,ico,extra='')=>row(act,icon(ico)+label,extra||icon('next'))
const controls=[
 ['W A S D','Mover / dirigir'],['Shift · X','Correr / andar'],['Espaço','Pular / freio de mão'],['E','Interagir / sair do veículo'],
 ['F','Entrar no veículo'],['Mouse','Olhar ao redor'],['Dir. · Esq.','Mirar / atacar'],['1 · 2 · 3','Punhos / Faísca / Raio'],
 ['R','Recarregar'],['C · T','Câmera / rádio no veículo'],['Tab · M','Inventário / mapa'],['J · Esc','Missões / pausa'],
 ['Enter','Avançar diálogo']]
const primary=(n,text)=>row(n,text,icon('next'),'primary')
const render=(id,html)=>{const el=$(id);if(el.cache!==html){el.innerHTML=html;el.cache=html}}
export class UI{
 constructor(g){
  this.g=g;this.menu=$('menu');this.mode='';this.lastDraw=0
  this.menu.addEventListener('click',e=>{
   const a=e.target.closest('button')?.dataset.action
   if(a){g.audio.start();g.audio.fx('click');this.action(a)}
   if(e.target.id==='bigmap'){
    let p=mapClick(e)
    const v=venues.find(v=>dist(v,p)<17)
    if(v)p={x:v.x,z:v.z}
    g.waypoint={x:clamp(p.x,-393,431),z:clamp(p.z,-393,393)}
    this.show('map')
   }
  })
  this.menu.addEventListener('input',e=>{
   const key=e.target.name
   if(!key)return
   g.settings[key]=+e.target.value
   if(e.target.type==='range')e.target.nextElementSibling.textContent=g.settings[key]
   if(key==='quality'){g.quality=g.settings.quality||1;g.resize()}
   g.save(true)
  })
 }
 toast(text){
  const t=$('toast');t.textContent=text;t.classList.add('visible')
  clearTimeout(this.timer);this.timer=setTimeout(()=>t.classList.remove('visible'),3500)
 }
 play(){this.show('play');this.g.keys.lock()}
 key(key){
  const m=this.mode
  if(key==='Enter'&&['intro','complete','title','fail'].includes(m)){
   this.g.audio.start();this.action({intro:'advance',complete:'next',title:readSave()?'continue':'new',fail:'retry'}[m]);return true
  }
  if(m==='intro'&&['Space','Escape'].includes(key)){this.action(key==='Space'?'advance':'play');return true}
  if(key==='Escape'){
   if(m==='play')this.show('pause')
   else if(m==='pause')this.play()
   else if(!['title','complete','fail'].includes(m))this.back()
   return true
  }
  const panel={KeyM:'map',Tab:'inventory',KeyJ:'jobs'}[key]
  if(panel&&m==='play'){this.returnTo='play';this.show(panel);return true}
  if(panel&&m===panel){this.back();return true}
 }
 back(){this.front?this.show('title'):this.returnTo==='play'?this.play():this.show('pause')}
 action(a){
  const g=this.g,d=g.data
  const [key,num]=a.split('/'),i=Number(num)
  switch(key){
   case 'back':return this.back()
   case 'play':return this.play()
   case 'mute':g.settings.volume=g.settings.volume?0:55;g.save(true);return this.show('title')
   case 'new':if(readSave())return this.show('confirm')
   case 'restart':g.load(fresh());return g.begin(0)
   case 'continue':{
    const data=readSave()
    if(!data)return this.show('title')
    g.load(data)
    if(!data.job&&data.story<16)return g.resumeMain()
    return this.play()
   }
   case 'save':if(g.save())this.toast('Partida salva • '+clock(d.hour));return
   case 'home':if(g.save()){g.load(fresh());g.fleet.after(0);this.show('title')}return
   case 'advance':if(++this.line<missions[d.job.id].intro.length)return this.show('intro')
    return this.play()
   case 'next':return g.resumeMain()
   case 'retry':return g.recover()
   case 'decide':g.choice=i;return this.play()
   case 'main':return g.resumeMain()
   case 'job':return g.begin(i)
   case 'reset':return g.begin(d.job.id)
   case 'route':g.waypoint=null;return this.show('map')
   case 'gps':g.waypoint={x:venues[i].x,z:venues[i].z};return this.show('map')
   case 'buy':{
    const [label,cost,buy]=wares(g,this.venue)[i]
    if(cost>d.cash)return this.toast('Dinheiro insuficiente')
    if(buy()===false)return this.toast(this.venue.type==='garage'?'Libere uma vaga na rua':'Vida e energia já restauradas')
    d.cash-=cost;g.audio.fx('step');this.toast(label+(cost?'   − '+fmt(cost):''));g.save()
    return this.show('shop')
   }
   case 'gun':g.combat.reload=0;d.gun=i;break
   case 'wear':d.dress=i;g.hero.userData.dress(wardrobe[i][1]);break
   case 'med':if(!d.med||d.hp>=100)return this.toast(d.med?'Vida cheia':'Sem kits médicos')
    d.med--;d.hp=100;break
   case 'repair':{
    const car=g.car||g.fleet.near(g.pos,6)
    if(!car||car.hp>=100||!d.repair)return this.toast(!d.repair?'Sem kits de reparo':'Aproxime-se de um veículo danificado')
    d.repair--;car.hp=100;break
   }
   default:this.returnTo=this.mode;return this.show(a)
  }
  g.save();this.show('inventory')
 }
 show(mode){
  const g=this.g,d=g.data,main=this.menu
  this.mode=mode;this.opened=performance.now();g.keys.clear()
  if(mode==='title')this.front=true
  if(['play','intro','pause','complete','fail'].includes(mode))this.front=false
  if(mode!=='play'&&document.pointerLockElement)document.exitPointerLock()
  $('hud').hidden=mode!=='play'
  main.className=mode;main.innerHTML=''
  if(mode==='play')return
  const job=d.job,m=job&&missions[job.id]
  if(mode==='title'){
   const saved=readSave()
   main.innerHTML=`<div class="start">${logo}<div class="subtitle"><i></i> MARÉ ALTA <i></i></div>
    <div class="actions">${row(saved?'continue':'new',icon('play')+(saved?'Continuar':'Iniciar jogo'),icon('next'),'primary')}
    ${saved?nav('new','Nova partida','jobs'):''}
    ${nav('settings','Configurações','settings')}${nav('controls','Controles','keys')}</div></div>
    <div class="location">${icon('pin')} Ocean Beach <b></b> 17:15</div>
    <button class="sound" data-action="mute" aria-label="Alternar som">${icon(g.settings.volume?'sound':'mute')}</button>`
   return
  }
  if(mode==='intro'){
   const [speaker,...words]=m.intro[this.line].split(' — ')
   main.innerHTML=`<aside><small>${caption(job.id)}</small><h2>${m.title}</h2></aside>
    <section><small>${speaker}</small><p>${words.join(' — ')}</p>${row('advance',this.line+1===m.intro.length?'Jogar':'Avançar','<kbd>Enter</kbd>')}</section>`
   return
  }
  let title='',body='',tag=district(g.pos)+'   •   '+clock(d.hour)
  if(mode==='pause'){
   title='Pausa'
   body=primary('play','Continuar')+nav('map','Mapa','map','M')+nav('jobs','Missões','jobs','J')+nav('inventory','Inventário','bag','Tab')+
   nav('save','Salvar partida','save')+nav('settings','Configurações','settings')+nav('controls','Controles','keys')+row('home','Salvar e voltar ao início')
  }
  if(mode==='controls'){
   title='Controles';tag='Solaris City'
   body=controls.map(([key,desc])=>'<label>'+desc+'<kbd>'+key+'</kbd></label>').join('')
  }
  if(mode==='confirm'){
   tag='Solaris City';title='Nova partida'
   body='<p>O progresso salvo neste navegador será substituído. Deseja recomeçar?</p>'+primary('restart','Recomeçar')+row('back','Cancelar')
  }
  if(mode==='settings'){
   title='Configurações';tag='Solaris City'
   const options=[[0,'Adaptável'],[1,'Alta'],[.72,'Média'],[.46,'Leve']]
   body='<label>Qualidade<select name="quality">'+options.map(([n,t])=>'<option value="'+n+'" '+(g.settings.quality===n?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
   [['volume','Volume',100,0],['music','Música',100,0],['sensitivity','Sensibilidade',2.5,.25,.05],['traffic','Veículos',38,8],['crowd','Pedestres',46,6]].map(([k,l,max,min,step=1])=>
   `<label>${l}<input name="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${g.settings[k]}"><b>${g.settings[k]}</b></label>`).join('')
  }
  if(mode==='choice'){
   title=g.step.text;tag=m.title;this.returnTo='play'
   body=g.step.options.map((s,i)=>row('decide/'+i,s,icon('next'))).join('')
  }
  if(mode==='complete'){
   const {id,message}=this.result
   tag=id===15?'Fim da campanha':'Missão concluída'
   title=missions[id].title
   body='<p>'+message+'</p><h3>+ '+fmt(missions[id].reward)+'</h3>'+primary('next',id===15?'Explorar a cidade':id>=16?'Voltar à cidade':'Próximo capítulo')
  }
  if(mode==='fail'){
   tag=m?.title||'Solaris City';title=g.arrest?'Detido':m?'Missão falhou':'Hospital'
   body='<p>'+this.result.message+(d.hp<=0?' Despesas de recuperação de até $80.':'')+'</p>'+primary('retry',m?'Tentar novamente':'Voltar à cidade')
  }
  if(mode==='shop'){
   tag=this.venue.desc;title=this.venue.name;this.returnTo='play'
   body='<h3>'+fmt(d.cash)+'</h3>'+wares(g,this.venue).map(([name,cost],i)=>row('buy/'+i,name,cost?fmt(cost):icon('next'))).join('')
  }
  if(mode==='inventory'){
   title='Inventário';tag='Caio • '+fmt(d.cash)
   body='<h3>Equipamento • '+d.ammo+' de reserva</h3>'+d.owned.map(i=>row('gun/'+i,guns[i][0],(i===d.gun?'✓ ':'')+(i?d.mag[i]+' / '+guns[i][1]:''))).join('')+
    '<h3>Itens</h3>'+row('med','Usar kit médico','× '+d.med)+row('repair','Reparar veículo','× '+d.repair)+
    '<h3>Vestuário</h3>'+d.clothes.map(i=>row('wear/'+i,wardrobe[i][0],i===d.dress?'✓':'Vestir')).join('')+
    '<p>Caixas encontradas • '+d.found.length+' / 5</p>'
  }
  if(mode==='jobs'){
   title='Missões';tag='História • '+d.story+' / 16'
   body=(job?'<p>'+m.title+' • '+g.step.text+'</p>'+row('reset','Reiniciar missão atual'):'')+
    (job?.id>=16?primary('main',d.story<16?'Retomar campanha':'Encerrar atividade'):'')+
    '<h3>Atividades • '+d.done.length+' / 20</h3><p>Escolha um trabalho para começar. A campanha fica em pausa.</p>'+
    missions.slice(16).map(({title,reward},i)=>row('job/'+(i+16),(d.done.includes(i+16)?'✓ ':'')+title,fmt(reward))).join('')
  }
  if(mode==='map'){
   title='Solaris City'
   body='<p>Clique no mapa para traçar a rota. O destino da missão aparece em amarelo.</p>'+
    (g.waypoint?primary('route','Limpar rota'):'')+
    venues.map((v,i)=>row('gps/'+i,v.icon+'   ·   '+v.name,Math.round(dist(g.pos,v))+' m')).join('')+
    '<p>V  Veículo pessoal　?  Evento</p>'
  }
  const close=!['fail','complete'].includes(mode)
  main.innerHTML=(mode==='map'?'<canvas width="1024" height="1024" id="bigmap"></canvas>':'')+
   `<section class="panel"><header><small>${tag}</small>${close?'<button class="round" data-action="'+(mode==='pause'?'play':'back')+'" aria-label="Voltar">'+icon('close')+'</button>':''}</header>
   <h2>${title}</h2><div class="rows">${body}</div></section>`
  if(mode==='map')drawMap($('bigmap'),g,true)
 }
 update(){
  if(this.mode!=='play')return
  const g=this.g,d=g.data,s=g.step,p=g.pos,c=g.car,t=g.target
  const m=d.job&&missions[d.job.id]
  const distance=t?Math.round(dist(t,p))+' m':''
  let extra=s?.type==='fight'?d.kills+' / '+s.count:s?.type==='escape'?'Quebre a linha de visão':''
  if(d.job?.remaining!=null)extra+=' '+Math.ceil(d.job.remaining)+' s'
  render('goal',m?`<small>${caption(d.job.id)} • ${d.job.index+1}/${m.steps.length}</small><strong>${m.title}</strong>${s.text}<b>${extra}</b>`:'<small>Exploração livre</small>J  •  Atividades')
  render('money','<small>'+clock(d.hour)+'　'+(d.rain?'Chuva':g.night>.55?'Noite':'Céu limpo')+'</small>'+fmt(d.cash)+
   (g.level?'<div class="stars" style="color:'+(g.people.lost>1?'#75e6ff':'#ffac5a')+'">'+('★'.repeat(g.level)+'☆'.repeat(6-g.level))+'</div>':''))
  if(performance.now()-this.lastDraw>63){
   drawMap($('mini'),g);this.lastDraw=performance.now()
  }
  render('place',district(p)+'<small><kbd>M</kbd> Mapa　<kbd>J</kbd> Missões</small>')
  render('bars',icon('heart')+'<i><b style="width:'+Math.floor(d.hp)+'%"></b></i>'+icon('bolt')+'<i><b style="width:'+Math.floor(g.stamina)+'%"></b></i>')
  render('weapon',guns[d.gun][0]+'　'+(g.combat.reload>0?'Recarregando':d.gun?d.mag[d.gun]+' / '+d.ammo:'<kbd>Tab</kbd>'))
  render('speed',c?'<small>'+catalog[c.type][0]+' • '+Math.floor(c.hp)+'%</small>'+Math.round(c.speed*3.6)+' <em>km/h</em><small>'+g.audio.stations[d.radio]+'</small>':'')
  const prompt=g.interaction()
  render('prompt',g.people.capture>0?'Detenção em '+Math.ceil(3-g.people.capture)+' s':prompt&&(!c||c.speed<7)?
    '<kbd>'+(!c&&prompt.label.startsWith('Entrar')?'F':'E')+'</kbd> '+prompt.label:
    s?.type==='fight'&&!d.gun?'<kbd>2</kbd> Equipar Faísca':'')
  $('hurt').style.opacity=clamp(g.hurt,0,.5)
  render('aim',g.aim||g.combat.attack>0?(g.combat.flash>0?'<b>×</b>':'+'):'')
  const el=$('marker')
  let visible=false
  if(t&&dist(p,t)>2){
   const pt=g.camera.position.clone().set(t.x,t.enemy?2.3:3.1,t.z).project(g.camera)
   visible=pt.z>0&&pt.z<1&&Math.abs(pt.x)<.94
   el.style.left=(pt.x+1)*50+'%';el.style.top=clamp((1-pt.y)*50,9,87)+'%'
   el.style.color=t.enemy?'#ff655e':g.waypoint?'#64ffeb':'#ffcf58'
   render('marker',distance+'<i></i>')
  }
  el.hidden=!visible
 }
}
