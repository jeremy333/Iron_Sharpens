/* Iron Sharpens – exercise drawings (start / move pictures) for the Full-body strength workout.
   Loaded only when "Show how-to pictures" is opened. Each move: [name, start text, move text, start pose, move pose]. */
const Exercises = (() => {
const S=[[70,114],[71,88],[70,62],[71,27]],H=[73,12];
const st=(x)=>({b:S,h:H,f:[80,114],a:[[71,29],[72,46],[75,63]],...x});
const E=[
["Squat","Stand tall, feet shoulder width","Sit back and down, chest up, heels flat",st({}),{b:[[70,114],[84,92],[59,84],[76,52]],h:[83,37],f:[80,114],a:[[76,54],[93,54],[110,52]],m:"M36 50V80"}],
["Push-up","Hands under shoulders, body straight","Lower chest near floor, push back up",{b:[[27,110],[51,101],[76,92],[110,80]],h:[124,73],f:[31,117],a:[[110,81],[112,98],[110,115]]},{b:[[25,111],[50,108],[76,105],[111,102]],h:[126,98],f:[29,117],a:[[111,102],[95,95],[108,115]],m:"M111 62V84"}],
["Row","Lean forward, back flat, arms hang","Pull weights to ribs, elbows back",{b:[[66,114],[74,90],[56,72],[88,54]],h:[102,47],f:[76,114],a:[[88,55],[89,72],[90,89]],d:1},{b:[[66,114],[74,90],[56,72],[88,54]],h:[102,47],f:[76,114],a:[[88,55],[72,46],[75,69]],d:1,m:"M112 92V68"}],
["Hinge: deadlift","Push hips back, back flat, weights low","Drive hips forward, stand tall",{b:[[66,114],[71,89],[50,73],[83,58]],h:[96,51],f:[76,114],a:[[83,59],[81,76],[78,92]],d:1},st({d:1,m:"M106 84V52"})],
["Hinge: hip bridge","On your back, knees bent, feet flat","Squeeze and lift hips, then lower",{b:[[101,113],[91,89],[72,111],[36,111]],h:[21,108],f:[111,114],a:[[37,113],[53,115],[69,115]]},{b:[[101,113],[92,86],[68,95],[36,111]],h:[21,108],f:[111,114],a:[[37,113],[53,115],[69,115]],m:"M66 82V58"}],
["Lunge","Stand tall, feet together","Step forward, back knee near floor",st({}),{b:[[100,114],[100,88],[74,84],[75,49]],k:[[74,84],[66,109],[41,109]],h:[77,34],f:[110,114],a:[[75,51],[77,68],[80,84]],m:"M34 48V78"}],
["Overhead press","Weights at shoulders, belly tight","Press straight up, then lower",{v:1,s:40,A:[[52,55],[52,36]],d:1},{v:1,s:40,A:[[55,24],[58,7]],d:1,m:"M118 48V18"}],
["Pulldown","Sit tall, arms up, grip the bar","Pull bar to upper chest, elbows down",{v:2,s:52,A:[[52,38],[44,22]]},{v:2,s:52,A:[[51,66],[45,50]],m:"M128 24V52"}],
["Plank","Forearms down, elbows under shoulders","Lift knees, body straight, hold",{b:[[35,114],[60,113],[76,92],[108,96]],h:[121,90],f:[31,115],a:[[108,97],[108,115],[125,115]]},{b:[[22,111],[47,107],[73,102],[108,96]],h:[121,90],f:[26,117],a:[[108,97],[108,115],[125,115]],m:"M60 94V72"}]];
const G="#467436",O="#B5793C",L="#94AF87";
const P=(p,c,w=8)=>`<polyline points="${p.join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const db=([x,y],w=8)=>`<path d="M${x-w} ${y}H${x+w}" stroke="#777" stroke-width="3"/><path d="M${x-w} ${y-5}v10M${x+w} ${y-5}v10" stroke="#777" stroke-width="5" stroke-linecap="round"/>`;
const mir=p=>p.map(([x,y])=>[150-x,y]);
function fig(q,n,t){let s=P([[8,121],[142,121]],"#b9bcb2",2);
if(q.v){const y=q.s,sit=q.v==2,h=y+32,leg=sit?[[69,h],[60,94],[60,115]]:[[69,h],[67,94],[66,115]],arm=[[63,y],...q.A],hd=q.A[1];
if(sit)s+=P([[75,-6],[75,hd[1]]],"#999",2)+`<rect x="52" y="88" width="46" height="6" rx="3" fill="#999"/><path d="M75 94V120" stroke="#999" stroke-width="4"/>`;
s+=P(leg,G)+P(mir(leg),G)+`<path d="M63 ${y}H87L81 ${h}H69Z" fill="${G}" stroke="${G}" stroke-width="8" stroke-linejoin="round"/><circle cx="75" cy="${y-18}" r="9" fill="${G}"/>`;
if(sit)s+=P([[34,hd[1]],[116,hd[1]]],"#777",4);
s+=P(arm,O,7)+P(mir(arm),O,7);if(q.d)s+=db(hd)+db(mir([hd])[0]);
}else{if(q.k)s+=P([...q.k,[39,117]],L);s+=P([q.f,...q.b],G)+P(q.b.slice(2),G,12)+`<circle cx="${q.h[0]}" cy="${q.h[1]}" r="9" fill="${G}"/>`+P(q.a,O,7);if(q.d)s+=db(q.a[2]);}
if(q.m){const [x,a,b]=q.m.match(/\d+/g).map(Number),k=b>a?-1:1;s+=`<path d="M${x} ${a}V${b}" stroke="#B42318" stroke-width="3" stroke-linecap="round"/><path d="M${x-6} ${b+k*2}H${x+6}L${x} ${b-k*8}Z" fill="#B42318"/>`;}
return `<div><svg viewBox="0 -8 150 134" role="img" aria-label="${n}: ${t}">${s}</svg><div class="sub"><b>${n}.</b> ${t}</div></div>`;}
const open = new Set();                       // which moves are expanded, kept when the page redraws
document.addEventListener('toggle', e => {
  const k = e.target.dataset && e.target.dataset.move;
  if (k) e.target.open ? open.add(k) : open.delete(k);
}, true);
return { html: () => `<div class="moves">${E.map(e => `<details data-move="${e[0]}" ${open.has(e[0]) ? 'open' : ''}><summary>${e[0]}</summary>
  <div class="pics">${fig(e[3], 'Start', e[1])}${fig(e[4], 'Move', e[2])}</div></details>`).join('')}</div>` };
})();
