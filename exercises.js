/* Iron Sharpens – exercise drawings (start / move pictures) for the suggested workouts.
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

/* ---- more moves, drawn from joints (side view unless front:1) ----
   hip, sh = hip and shoulder; mid = optional middle of the back; hd = head;
   L = legs [[knee, ankle, toe], ...] (first is the near leg); A = arms [[elbow, hand], ...] from the shoulder;
   p = props; m = arrow ['V', x, from, to] or ['H', y, from, to]. */
const LA="#D9B48A";
const line=(a,b,c="#999",w=4)=>`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const PROPS={
  bench:`<rect x="22" y="80" width="40" height="7" rx="2" fill="#999"/><path d="M28 87V120M56 87V120" stroke="#999" stroke-width="4"/>`,
  box:`<rect x="78" y="104" width="44" height="17" rx="2" fill="#c9cbc4"/>`,
  chair:`<path d="M36 50V120M36 84H66V120" fill="none" stroke="#999" stroke-width="4" stroke-linecap="round"/>`,
  wall:`<path d="M126 -10V121" stroke="#b9bcb2" stroke-width="5"/>`,
  rower:`<path d="M10 112H128" stroke="#999" stroke-width="4"/><rect x="110" y="96" width="6" height="16" fill="#999"/><circle cx="132" cy="96" r="10" fill="none" stroke="#999" stroke-width="3"/>`,
  mat:`<path d="M8 118H142" stroke="#c9cbc4" stroke-width="5" stroke-linecap="round"/>`,
};
function jfig(q,n,t){
  let s=P([[8,121],[142,121]],"#b9bcb2",2)+(q.p||[]).map(k=>PROPS[k]||k).join('');
  if(q.front){
    const [l,r]=q.L, [al,ar]=q.A;
    s+=P(l,G)+P(r,G)+`<path d="M62 ${q.sy}H88L83 ${q.hy}H67Z" fill="${G}" stroke="${G}" stroke-width="8" stroke-linejoin="round"/><circle cx="75" cy="${q.sy-18}" r="9" fill="${G}"/>`+P([[63,q.sy],...al],O,7)+P([[87,q.sy],...ar],O,7);
    if(q.band)s+=`<path d="M${q.band[0]} ${q.band[2]}L${q.band[1]} ${q.band[2]}" stroke="${O}" stroke-width="3" stroke-dasharray="4 3"/>`;
  }else{
    const back=(q.L||[])[1], near=(q.L||[])[0], ab=(q.A||[])[1], an=(q.A||[])[0];
    if(ab)s+=P([q.sh,...ab],LA,6);
    if(back)s+=P([q.hip,...back],L);
    s+=P([q.hip,...(q.mid?[q.mid]:[]),q.sh],G,12);
    if(near)s+=P([q.hip,...near],G);
    s+=`<circle cx="${q.hd[0]}" cy="${q.hd[1]}" r="9" fill="${G}"/>`;
    if(an)s+=P([q.sh,...an],O,7);
    if(q.d)(q.d===2?[an,ab]:[an]).forEach(a=>{if(a)s+=db(a[a.length-1]);});
    if(q.band)s+=`<path d="M${an[1][0]} ${an[1][1]}L${q.band[0]} ${q.band[1]}" stroke="${O}" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  }
  if(q.m){const [dir,c,a,b]=q.m,k=b>a?1:-1;
    s+=dir==='V'?`<path d="M${c} ${a}V${b}" stroke="#B42318" stroke-width="3" stroke-linecap="round"/><path d="M${c-6} ${b-k*2}H${c+6}L${c} ${b+k*8}Z" fill="#B42318"/>`
      :`<path d="M${a} ${c}H${b}" stroke="#B42318" stroke-width="3" stroke-linecap="round"/><path d="M${b-k*2} ${c-6}V${c+6}L${b+k*8} ${c}Z" fill="#B42318"/>`;}
  return `<div><svg viewBox="0 -16 150 142" role="img" aria-label="${n}: ${t}">${s}</svg><div class="sub"><b>${n}.</b> ${t}</div></div>`;
}
const stand=(x={})=>({hip:[70,62],sh:[71,27],hd:[73,12],L:[[[71,88],[70,114],[80,115]],[[69,88],[68,114],[78,115]]],A:[[[72,46],[74,64]],[[70,46],[71,64]]],...x});
const E2=[
["Biceps curl","Arms hang, weights at your sides","Curl weights up to shoulders, elbows still",stand({d:1}),stand({d:1,A:[[[72,46],[88,34]]],m:['V',104,58,32]})],
["Triceps dip","Hands on a bench behind you, arms straight","Bend elbows to lower hips, push back up",
  {p:['bench'],hip:[66,76],sh:[62,42],hd:[64,27],L:[[[96,80],[102,114],[112,115]]],A:[[[58,60],[50,80]]]},
  {p:['bench'],hip:[68,98],sh:[63,62],hd:[65,47],L:[[[96,92],[104,114],[114,115]]],A:[[[44,66],[50,80]]],m:['V',126,62,92]}],
["Step-up","One foot on the step","Push through that heel to stand on the step",
  {p:['box'],hip:[62,62],sh:[63,27],hd:[65,12],L:[[[86,74],[90,102],[100,103]],[[61,88],[60,114],[70,115]]],A:[[[64,46],[66,64]]]},
  {p:['box'],hip:[94,46],sh:[95,11],hd:[97,-4],L:[[[95,72],[94,102],[104,103]],[[93,72],[92,102],[102,103]]],A:[[[96,30],[98,48]]],m:['V',128,70,40]}],
["Calf raise","Stand tall, feet flat","Rise onto your toes, then lower slowly",stand({}),
  stand({hip:[70,54],sh:[71,19],hd:[73,4],L:[[[71,80],[70,104],[80,115]],[[69,80],[68,104],[78,115]]],A:[[[72,38],[74,56]],[[70,38],[71,56]]],m:['V',104,100,74]})],
["Band chest press","Band behind you, hands at chest","Press hands straight forward, then return",
  stand({p:[`<path d="M18 8V121" stroke="#999" stroke-width="4"/>`],A:[[[56,46],[82,40]]],band:[18,40]}),
  stand({p:[`<path d="M18 8V121" stroke="#999" stroke-width="4"/>`],A:[[[90,32],[110,32]]],band:[18,40],m:['H',14,96,124]})],
["Lateral band walk","Band around knees, knees bent, feet hip width","Step sideways against the band, keep tension",
  {front:1,sy:34,hy:66,L:[[[68,66],[62,90],[64,115]],[[82,66],[88,90],[86,115]]],A:[[[56,52],[60,66]],[[94,52],[90,66]]],band:[63,87,86]},
  {front:1,sy:34,hy:66,L:[[[68,66],[52,90],[48,115]],[[82,66],[98,90],[104,115]]],A:[[[56,52],[60,66]],[[94,52],[90,66]]],band:[53,97,86],m:['H',112,112,138]}],
["Sit-to-stand","Sit near the front of a chair, arms crossed","Stand up without using your hands, sit back slowly",
  {p:['chair'],hip:[60,82],sh:[66,47],hd:[70,32],L:[[[90,82],[92,114],[102,115]]],A:[[[80,54],[70,44]]]},
  stand({p:['chair'],hip:[82,62],sh:[83,27],hd:[85,12],L:[[[83,88],[82,114],[92,115]],[[81,88],[80,114],[90,115]]],A:[[[94,40],[86,34]]],m:['V',118,70,40]})],
["Wall push-up","Hands on the wall, body straight and leaning","Bend elbows to bring chest to the wall, push back",
  {p:['wall'],hip:[76,64],sh:[92,30],hd:[99,17],L:[[[64,90],[56,114],[64,116]]],A:[[[108,31],[124,31]]]},
  {p:['wall'],hip:[82,64],sh:[104,34],hd:[111,22],L:[[[68,90],[56,114],[64,116]]],A:[[[108,52],[124,34]]],m:['H',90,96,118]}],
["Farmer's carry","Heavy weights in each hand, stand tall","Walk with short steps, shoulders back, belly tight",stand({d:2}),
  stand({d:2,L:[[[80,88],[84,114],[94,115]],[[62,88],[56,112],[64,115]]],m:['H',8,96,128]})],
["Side plank","Lie on your side, elbow under shoulder","Lift hips so your body is a straight line, hold",
  {p:['mat'],hip:[76,110],sh:[42,95],hd:[30,86],L:[[[100,113],[124,114],[130,108]]],A:[[[42,114],[62,114]],[[56,102],[70,108]]]},
  {p:['mat'],hip:[78,98],sh:[42,95],hd:[30,86],L:[[[102,106],[124,114],[130,108]]],A:[[[42,114],[62,114]],[[58,88],[76,92]]],m:['V',90,112,86]}],
["Bird-dog","Hands and knees, back flat","Reach one arm forward and the other leg back, hold",
  {p:['mat'],hip:[54,80],sh:[96,80],hd:[110,72],L:[[[54,114],[34,116]],[[58,114],[38,116]]],A:[[[96,97],[96,114]],[[93,97],[93,114]]]},
  {p:['mat'],hip:[54,80],sh:[96,80],hd:[110,72],L:[[[54,114],[34,116]],[[34,80],[12,78]]],A:[[[96,97],[96,114]],[[114,76],[132,72]]],m:['H',100,30,10]}],
["Dead bug","On your back, arms up, knees bent over hips","Lower one arm and the opposite leg toward the floor",
  {p:['mat'],hip:[78,108],sh:[38,108],hd:[24,104],L:[[[80,82],[100,82]],[[76,82],[96,82]]],A:[[[40,88],[42,66]],[[36,88],[38,66]]]},
  {p:['mat'],hip:[78,108],sh:[38,108],hd:[24,104],L:[[[80,82],[100,82]],[[100,100],[124,106]]],A:[[[40,88],[42,66]],[[24,96],[8,102]]],m:['V',118,84,100]}],
["Hamstring stretch","Sit tall, legs straight in front","Reach toward your toes, back long, hold 30 seconds",
  {p:['mat'],hip:[50,110],sh:[52,76],hd:[54,61],L:[[[80,112],[110,112],[114,102]]],A:[[[60,94],[76,104]]]},
  {p:['mat'],hip:[50,110],sh:[80,86],hd:[94,80],L:[[[80,112],[110,112],[114,102]]],A:[[[96,96],[110,104]]],m:['H',66,64,90]}],
["Hip flexor stretch","Kneel on one knee, front knee over ankle","Shift hips forward, tall back, hold 30 seconds",
  {p:['mat'],hip:[66,80],sh:[67,45],hd:[69,30],L:[[[94,86],[94,114],[104,115]],[[52,112],[30,114]]],A:[[[70,64],[74,80]]]},
  {p:['mat'],hip:[76,84],sh:[74,48],hd:[76,33],L:[[[98,88],[96,114],[106,115]],[[56,112],[34,114]]],A:[[[76,66],[80,82]]],m:['H',62,90,116]}],
["Cat-cow","Hands and knees; round your back up (cat)","Let your belly drop and look up (cow)",
  {p:['mat'],hip:[54,82],mid:[75,66],sh:[96,82],hd:[106,90],L:[[[54,114],[34,116]]],A:[[[96,98],[96,114]]]},
  {p:['mat'],hip:[54,78],mid:[75,90],sh:[96,78],hd:[110,66],L:[[[54,114],[34,116]]],A:[[[96,96],[96,114]]],m:['V',75,56,76]}],
["Single-leg stand","Stand tall near a wall or chair","Lift one knee and balance, 30 seconds each side",
  stand({A:[[[84,40],[98,48]],[[58,40],[44,48]]]}),stand({L:[[[71,88],[70,114],[80,115]],[[86,72],[84,96],[92,98]]],A:[[[84,40],[98,48]],[[58,40],[44,48]]],m:['V',112,100,74]})],
["Side leg raise","Stand tall, hold a chair for balance","Lift one leg out to the side, lower slowly",
  {front:1,sy:34,hy:66,L:[[[68,66],[67,90],[66,115]],[[82,66],[83,90],[84,115]]],A:[[[56,52],[44,60]],[[94,52],[90,66]]],p:[`<path d="M26 60V120M26 60H44M40 60V120" fill="none" stroke="#999" stroke-width="4"/>`]},
  {front:1,sy:34,hy:66,L:[[[68,66],[67,90],[66,115]],[[82,66],[100,84],[116,100]]],A:[[[56,52],[44,60]],[[94,52],[90,66]]],p:[`<path d="M26 60V120M26 60H44M40 60V120" fill="none" stroke="#999" stroke-width="4"/>`],m:['V',134,112,86]}],
["Rowing machine","Catch: knees bent, arms reach forward","Drive with legs, lean back, pull handle to ribs",
  {p:['rower'],hip:[50,104],sh:[66,72],hd:[74,58],L:[[[78,78],[104,100],[110,96]]],A:[[[84,82],[104,86]]]},
  {p:['rower'],hip:[50,104],sh:[40,70],hd:[34,56],L:[[[80,100],[106,104],[110,96]]],A:[[[30,90],[54,86]]],m:['H',60,96,70]}],
];
const ALL={}; E.forEach(e=>ALL[e[0]]=()=>fig(e[3],'Start',e[1])+fig(e[4],'Move',e[2])); E2.forEach(e=>ALL[e[0]]=()=>jfig(e[3],'Start',e[1])+jfig(e[4],'Move',e[2]));
/* which drawings go with each suggested workout (everyday moves like walking, jogging and push-ups have none) */
const FOR={
  'Full-body strength':E.map(e=>e[0]),
  'Upper-body strength':['Row','Overhead press','Biceps curl','Triceps dip'],
  'Lower-body strength':['Squat','Lunge','Hinge: deadlift','Hinge: hip bridge','Step-up','Calf raise'],
  'Bodyweight circuit':['Squat','Lunge','Plank','Step-up'],
  'Resistance band workout':['Band chest press','Row','Squat','Lateral band walk','Overhead press'],
  'Chair & wall strength':['Sit-to-stand','Wall push-up','Row','Calf raise'],
  'Work-day strength (carry/lift)':["Farmer's carry",'Hinge: deadlift'],
  'Core & back':['Plank','Side plank','Bird-dog','Dead bug','Hinge: hip bridge'],
  'Stretch / yoga':['Hamstring stretch','Hip flexor stretch','Cat-cow'],
  'Balance training':['Single-leg stand','Side leg raise','Sit-to-stand'],
  'Mobility flow':['Cat-cow','Squat','Hip flexor stretch'],
  'Rowing machine':['Rowing machine'],
};
const open = new Set();                       // which moves are expanded, kept when the page redraws
document.addEventListener('toggle', e => {
  const k = e.target.dataset && e.target.dataset.move;
  if (k) e.target.open ? open.add(k) : open.delete(k);
}, true);
return { has: name => !!FOR[name], names: () => Object.keys(ALL), one: k => ALL[k](),
  html: name => `<div class="moves">${(FOR[name] || []).map(k => `<details data-move="${k}" ${open.has(k) ? 'open' : ''}><summary>${k}</summary>
  <div class="pics">${ALL[k]()}</div></details>`).join('')}</div>` };
})();
