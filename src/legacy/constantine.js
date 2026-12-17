// Jeu « Constantine et le Sanctuaire Vivant » : logique et dessin, pilotés par la scène Phaser.

export const cv=document.createElement('canvas');cv.width=480;cv.height=300;const X=cv.getContext('2d');
const inp=document.getElementById('game');const gcv=()=>inp.querySelector('canvas')||inp;X.imageSmoothingEnabled=false;
const W=384,H=240,$=i=>document.getElementById(i),ov=$('ov'),hud=$('hud'),tb=$('tb');
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot,pick=a=>a[Math.random()*a.length|0];
const touch=matchMedia('(pointer:coarse)').matches;
let VW=480,VH=300;function setRes(w,h){if(cv.width!==w){cv.width=w;cv.height=h}X.imageSmoothingEnabled=false;VW=w;VH=h}

/* ================= DONNÉES DU SCÉNARIO ================= */
const RES=[{k:'s',n:'Sève',c:'#9be15d'},{k:'e',n:'Éclats purifiés',c:'#7fe9ff'},{k:'g',n:'Graines',c:'#ffd166'}];
const TOOLS=[
 {n:'Lance-Graines',s:'Graines',key:'Clic',act:0,d:'Tir de base : +25 % de dégâts par niveau.'},
 {n:'Arrosoir de Pluie',s:'Arrosoir',key:'1',act:0,cd:12,d:'Soigne Constantine, la Graine-Lumière et les tourelles.'},
 {n:'Clé des Fées',s:'Clé',key:'2',act:1,cd:14,d:'Pose une tourelle de lierre. Au Sanctuaire, réparations moitié prix.'},
 {n:'Bouclier-Feuille',s:'Bouclier',key:'3',act:1,cd:12,d:'Une bulle de feuilles bloque tous les coups quelques secondes.'},
 {n:'Lanterne Solaire',s:'Lanterne',key:'4',act:2,cd:10,d:'Rayon qui traverse les ennemis et fait fondre le goudron.'},
 {n:'Souffle-Vent',s:'Souffle',key:'5',act:2,cd:8,d:'Repousse les ennemis et dissipe les projectiles proches.'},
 {n:'Filet des Marées',s:'Filet',key:'6',act:3,cd:12,d:'Immobilise un groupe d\'ennemis sous le curseur.'},
 {n:'Cœur de Mère Nature',s:'Cœur',key:'7',act:4,d:'Purification ultime de tout l\'écran quand la jauge verte est pleine.'}
];
const toolCost=l=>({s:Math.round(14*Math.pow(l,1.6)),e:l>=2?(l-1)*2:0});
const RANKS=['Apprenti','Jardinier','Gardien','Légende'];
const EN={
 visq:{n:'Visqueux',hp:12,sp:26,r:6,dmg:8},
 pouf:{n:'Pouffeur',hp:7,sp:56,r:5,dmg:14},
 golem:{n:'Golem de Suie',hp:46,sp:16,r:8,dmg:15},
 rouil:{n:'Rouilleux',hp:22,sp:24,r:7,dmg:10}
};
const COMP={
 sol:{n:'Sol, le Chien Soleil',d:'fonce sur les ennemis et les brûle de lumière',vil:'+25 % de production des Fleurs-Soleil'},
 methis:{n:'Méthis, le Chat Biométhane',d:'son ronronnement soigne Constantine et la Graine',vil:'alimente le Chaudron en épluchures'},
 tiede:{n:'Tiède, la Taupe Géothermale',d:'creuse des trous qui immobilisent les ennemis',vil:'chauffe les serres'},
 ondine:{n:'Ondine, la Loutre des Marées',d:'glisse sur l\'eau et renverse les ennemis',vil:'fait tourner les Roues des Marées'}
};
const CST_N=['Petit','Adulte','Légendaire'],CST_C=[10,30],cst=k=>(G.cst&&G.cst[k])||0;
const CINFO={sol:{f:'Pétrole (le Grand Gluant)',look:'Chien doré au poil court, oreilles en forme de rayons. Sa queue brille quand il est content.',an:'Il laisse des traces de lumière en courant, et refuse de dormir à l\'ombre.'},
 methis:{f:'Gaz (la Bulle-Mère)',look:'Chat dodu vert tendre, pelage tacheté de feuilles.',an:'De petites bulles bleues flottent quand il ronronne. Il adore les épluchures.'},
 tiede:{f:'Charbon (le Mineur de Cendres)',look:'Taupe rousse, lunettes de mineur, pattes rougeoyantes.',an:'Une vapeur douce s\'élève de son dos : les serres l\'adorent en hiver.'},
 ondine:{f:'Fioul (la Chaudière Folle)',look:'Loutre turquoise, moustaches en écume.',an:'Des gouttes et des reflets d\'eau tournent autour d\'elle quand elle joue.'}};
const HAB={
 blandine:{n:'Blandine l\'Hirondelle',d:'Elle annonce les catastrophes et repère les graines : +1 graine chaque matin.'},
 greg:{n:'Greg Jackson, l\'Énergéticien',d:'Il ouvre l\'Atelier des Énergies : +10 % d\'énergie.'},
 zizou:{n:'Zizou, le Champion du Pré',d:'Il ouvre le Terrain d\'entraînement et t\'offre un point de compétence.'},
 celineS:{n:'Céline Stein, la Tisseuse de Réseaux',d:'Elle relie les bâtiments : +15 % d\'énergie, sans perte.'},
 celineD:{n:'Céline Dion, la Voix des Marées',d:'Son chant calme les tempêtes et donne de la Joie.'}
};
const TERR=[
 {n:'Vagues d\'entraînement',f:'Prologue',fam:'visq',waves:3,tint:'#33452f',hab:'blandine'},
 {n:'Marais de Goudron',f:'Pétrole',fam:'visq',waves:10,tint:'#2d2a24',mini:'Gros Visqueux',champ:'Le Grand Gluant',comp:'sol',hab:'greg'},
 {n:'Plaines Brumeuses',f:'Gaz',fam:'pouf',waves:10,tint:'#36473f',mini:'Gros Pouffeur',champ:'La Bulle-Mère',comp:'methis',hab:'zizou'},
 {n:'Mines de Cendres',f:'Charbon',fam:'golem',waves:10,tint:'#38333d',mini:'Golem Contremaître',champ:'Le Mineur de Cendres',comp:'tiede',hab:'celineS'},
 {n:'Port Rouillé',f:'Fioul',fam:'rouil',waves:10,tint:'#3b302a',mini:'Gros Rouilleux',champ:'La Chaudière Folle',comp:'ondine',hab:'celineD'},
 {n:'Raffinerie Noire',f:'Repaire du Troll',fam:'mix',waves:7,tint:'#1f1726'},
 {n:'Échos de la Faille',f:'Vagues infinies',fam:'mix',waves:999,tint:'#241a33'}
];
const BL={
 ble:{n:'Champs de Blé-d\'Or',cat:'food',v:14,act:0,cost:{s:12,g:1},multi:1,gr:'ble'},
 fleur:{n:'Fleurs-Soleil',cat:'energy',v:14,solar:1,act:0,cost:{s:14,g:1},multi:1,gr:'fleur'},
 chaum:{n:'Chaumière',cat:'joy',v:8,act:0,cost:{s:10},multi:1},
 moulin:{n:'Moulin-Chanteur',cat:'energy',v:13,act:1,cost:{s:22},multi:1,gr:'moulin'},
 coq:{n:'Grotte aux Coquillages',cat:'store',v:34,act:1,cost:{s:24,e:1},gr:'coq'},
 verger:{n:'Verger de Pommiers-Lune',cat:'food',v:12,joy:4,act:1,cost:{s:18,g:1}},
 chaudron:{n:'Chaudron de Méthis',cat:'energy',v:12,act:2,cost:{s:26,e:2},gr:'chaudron'},
 pre:{n:'Pré des Animaux Heureux',cat:'joy',v:16,act:2,cost:{s:22}},
 terrain:{n:'Terrain d\'entraînement',cat:'joy',v:5,act:2,cost:{s:24,e:2}},
 taverne:{n:'Taverne',cat:'joy',v:12,act:2,cost:{s:26}},
 serre:{n:'Serre de Tiède',cat:'food',v:16,act:3,cost:{s:30,e:3},gr:'serre'},
 roue:{n:'Roue des Marées',cat:'energy',v:16,act:4,cost:{s:34,e:3},gr:'roue'},
 kiosque:{n:'Kiosque de Céline Dion',cat:'joy',v:20,act:4,cost:{s:30,e:2}},
 lavande:{n:'Champ de lavande',cat:'joy',v:12,act:1,cost:{s:16,g:1},fr:.5},
 ruche:{n:'Ruche',cat:'food',v:6,act:1,cost:{s:18},fr:1.5,art:null},
 boul:{n:'Boulangerie',cat:'food',v:10,joy:6,act:1,cost:{s:24,e:1},art:'antje'},
 grenier:{n:'Grenier',cat:'store',v:24,act:1,cost:{s:20}},
 atelier:{n:'Atelier des Énergies',cat:'energy',v:8,act:1,cost:{s:24,e:2},hab:'greg'},
 farine:{n:'Moulin à farine',cat:'food',v:9,act:2,cost:{s:24,e:1}},
 fleuri:{n:'Fleuristerie',cat:'joy',v:10,act:2,cost:{s:22,g:1},art:'cedric'},
 peintre:{n:'Atelier du peintre',cat:'joy',v:10,act:2,cost:{s:22,e:1},art:'quentin'},
 ponton:{n:'Ponton de l\'étang',cat:'food',v:6,act:2,cost:{s:20},fr:1,art:'charly'},
 reserve:{n:'Réserve d\'eau',cat:'store',v:20,act:3,cost:{s:28,e:2}},
 poste:{n:'Poste du Réseau',cat:'energy',v:10,act:3,cost:{s:30,e:3},hab:'celineS'}
};
BL.verger.fr=1;BL.terrain.hab='zizou';BL.kiosque.hab='celineD';
const ART={aurelien:{n:'Aurélien',m:'Forgeron',c:'#8a8a9a',l:['Apporte-moi de la Sève et des Éclats, je forge tes outils.','Un bras bien outillé en vaut deux !']},
 antje:{n:'Antje',m:'Boulangère',c:'#f4e0b0',l:['Pain tout chaud ! Le blé du village fait le meilleur pain.','Un ventre plein, c\'est de la Joie en plus.']},
 cedric:{n:'Cédric',m:'Fleuriste',c:'#c06bff',l:['Mes fleurs attirent les abeilles de la ruche.','La lavande pousse mieux à chaque niveau.']},
 quentin:{n:'Quentin',m:'Peintre',c:'#ff8a3d',l:['Je peins les cartes de tes compagnons.','Ce village a de plus en plus de couleurs !']},
 charly:{n:'Charly',m:'Pêcheur',c:'#5ad1e6',l:['L\'étang regorge de poissons pour les Friandises !','Chut… ça mord !']}};
const HLINE={blandine:['Je surveille le ciel pour toi, Constantine !','Cette nuit, le vent risque de souffler…'],greg:['Bienvenue à l\'Atelier des Énergies !','Chaque kilowatt partagé compte.'],zizou:['Une petite tête au Terrain d\'entraînement ?','L\'entraînement, c\'est la clé.'],celineS:['Un bon réseau partage l\'énergie sans gaspiller.','Tout est relié, ici.'],celineD:['Mon chant calme les tempêtes !','Le village a du cœur.']};
const CATN={food:'Nourriture',energy:'Énergie',store:'Stockage',joy:'Joie'};
const GR={
 ble:{t:'Blé-d\'Or',r:'Agriculture locale',x:'Manger ce qu\'on récolte près de chez soi évite de longs transports.'},
 fleur:{t:'Fleur-Soleil',r:'Panneau solaire photovoltaïque',x:'Il produit seulement le jour, et moins par temps couvert.'},
 moulin:{t:'Moulin-Chanteur',r:'Éolienne',x:'Elle dépend du vent et s\'arrête par calme plat.'},
 roue:{t:'Roue des Marées',r:'Hydrolienne',x:'Les courants marins sont prévisibles, mais varient avec les marées.'},
 coq:{t:'Coquillage de Lune',r:'Batterie',x:'Stocker l\'énergie du jour permet de tenir la nuit.'},
 chaudron:{t:'Chaudron de Méthis',r:'Méthaniseur et biométhane',x:'Les déchets organiques deviennent un gaz renouvelable.'},
 serre:{t:'Serre de Tiède',r:'Géothermie et pompe à chaleur',x:'La chaleur du sol peut chauffer les bâtiments.'},
 reseau:{t:'Réseau de Céline Stein',r:'Réseau électrique intelligent',x:'Partager l\'énergie entre bâtiments limite le gaspillage.'},
 fossile:{t:'Armées fossiles',r:'Pétrole, charbon, gaz, fioul',x:'Les brûler émet du CO₂, qui dérègle le climat.'}
};
const DEF=[{k:'haie',n:'Haies Brise-Vent',act:1,cost:{s:30,g:1},d:'Protègent des tempêtes de vent'},{k:'saule',n:'Saules-Chanteurs',act:2,cost:{s:36,g:2},d:'Protègent des inondations'},{k:'parefeu',n:'Arbres-Pare-Feu',act:3,cost:{s:40,g:2},d:'Protègent des incendies'},{k:'mousse',n:'Murs de Mousse',act:3,cost:{s:40,e:3},d:'Une catastrophe de moins chaque nuit'}];
const SK=[
 {k:'gard',z:'a',n:'Gardien',d:'Dégâts et soins +10 % et pause entre vagues +1 s, par rang',fx:r=>`dégâts et soins +${10*r} %, pause +${r} s`},
 {k:'vif',z:'a',n:'Nageur Vif',d:'Vitesse +6 % et recharge de la roulade −8 %, par rang',fx:r=>`vitesse +${6*r} %, roulade −${8*r} %`},
 {k:'elu',z:'a',n:'Élu de Mère Nature',d:'Rang 1 : 4 bénédictions proposées au lieu de 3. Chaque rang : +3 % de coffres sur les ennemis normaux',fx:r=>r?`4 choix, coffres +${3*r} %`:'3 choix'},
 {k:'cult',z:'v',n:'Cultivateur',d:'Production +10 % et +1 graine par champion, par rang',fx:r=>`production +${10*r} %, +${r} graine(s) par champion`},
 {k:'bat',z:'v',n:'Bâtisseur',d:'Constructions 8 % moins chères et 10 % de chances qu\'un bâtiment résiste la nuit, par rang',fx:r=>`−${8*r} % de sève, ${10*r} % de résistance`},
 {k:'veil',z:'v',n:'Veilleur',d:'12 % de chances par rang de parer une catastrophe sans défense, avec la récompense',fx:r=>`${12*r} % de parade gratuite`}
];
const BLESS=[{k:'pluie',n:'Pluie douce',d:'Régénération en vague, cultures +20 %',a:'Régénération 0,8 PV/s',v:'Champs et vergers +20 %'},{k:'vent',n:'Vent favorable',d:'Constantine nage 15 % plus vite, moulins +20 %',a:'Vitesse +15 %',v:'Moulins +20 %'},{k:'soleil',n:'Soleil généreux',d:'Dégâts +15 %, Fleurs-Soleil +20 %',a:'Dégâts +15 %',v:'Fleurs-Soleil +20 %'}];
const CAT=[
 {k:'tempete',n:'Tempête de vent',hit:['moulin','fleur','ble','chaum'],par:()=>G.def.haie||G.hab.includes('celineD'),pn:'Haies Brise-Vent ou chant de Céline Dion',les:'Des haies brise-vent cassent les rafales avant qu\'elles n\'atteignent les moulins et les champs.'},
 {k:'sable',n:'Tempête de sable',hit:['fleur'],par:()=>G.comp.includes('sol'),pn:'Sol nettoie les fleurs',les:'Des panneaux solaires couverts de poussière produisent beaucoup moins : il faut les nettoyer.'},
 {k:'calme',n:'Calme plat',hit:['moulin'],par:()=>count('coq')>0,pn:'Coquillages de Lune',les:'Les moulins se sont arrêtés faute de vent ; des Coquillages de Lune auraient gardé l\'énergie de la veille.'},
 {k:'inond',n:'Inondation',hit:['ble','coq','verger'],par:()=>G.def.saule||G.comp.includes('ondine'),pn:'Saules-Chanteurs ou Ondine',les:'Les arbres et les haies retiennent l\'eau et protègent les cultures des crues.'},
 {k:'feu',n:'Incendie',hit:['verger','taverne','chaum','pre'],par:()=>G.def.parefeu,pn:'Arbres-Pare-Feu',les:'Des essences moins inflammables freinent la propagation du feu.'},
 {k:'seche',n:'Sécheresse',minAct:3,hit:['ble','verger','serre'],par:()=>G.tools[1]>=3,pn:'Arrosoir de Pluie niveau 3',les:'Garder des réserves d\'eau aide les cultures à traverser les sécheresses.'}
];
const BOONS=[
 {k:'eventail',n:'Tir en éventail',d:'+2 graines par tir',max:3},
 {k:'perce',n:'Graines perforantes',d:'Les graines traversent un ennemi de plus',max:3},
 {k:'explo',n:'Graines explosives',d:'Chaque impact éclate en pollen autour de la cible',max:2},
 {k:'ricochet',n:'Ricochet',d:'Chaque graine rebondit vers un autre ennemi',max:2},
 {k:'cadence',n:'Bras agiles',d:'Cadence de tir +30 %',max:4},
 {k:'force',n:'Sève concentrée',d:'Dégâts +35 %',max:4},
 {k:'eclair',n:'Chaîne solaire',d:'Tous les 6 tirs, un éclair frappe 3 ennemis',max:2},
 {k:'racines',n:'Racines',d:'15 % de chances d\'immobiliser l\'ennemi touché',max:3},
 {k:'petales',n:'Orbite de pétales',d:'Deux pétales tranchants tournent autour de toi',max:3},
 {k:'roulade',n:'Roulade pollinisante',d:'La roulade explose en pollen et revient 30 % plus vite',max:2},
 {k:'vampire',n:'Sève vivante',d:'Chaque purification rend 2 PV',max:3},
 {k:'vitalite',n:'Écorce épaisse',d:'+30 PV max et soins complets',max:3},
 {k:'epines',n:'Graine épineuse',d:'La Graine-Lumière gagne +60 PV et pique ceux qui l\'attaquent',max:2},
 {k:'outils',n:'Mains de fée',d:'Recharge des outils 30 % plus rapide',max:2},
 {k:'seve',n:'Récolte abondante',d:'Sève ramassée +60 %',max:2}
];
const bn=k=>A&&A.boons[k]||0;
const STAGES=['Souche','Pousse','Jeune arbre','Grand arbre','Grand arbre en boutons','Arbre en fleurs'];

/* ================= SAUVEGARDE ================= */
const KEY='constantine-save-v1';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const fresh=()=>({v:1,act:0,terr:[0,1,2,3,4,5,6].map(()=>({best:0,lib:false,cp:false})),res:{s:30,e:0,g:3},tools:[1,1,0,0,0,0,0,0],st:{kills:{},parried:0,clean:0},ach:[],plots:Array(19).fill(null),cst:{},fr:0,def:{},comp:[],hab:[],sk:{cult:0,bat:0,gard:0,vif:0,elu:0,veil:0},sp:0,grim:[],bless:null,seen:Date.now(),prod:Date.now(),troll:false,won:false,cycle:0,echo:0,intro:false,runs:0});
let G=null,hasSave=false;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1){G=Object.assign(fresh(),s);while(G.plots.length<19)G.plots.push(null);hasSave=true}}catch(e){}
if(!G)G=fresh();
function save(){G.seen=Date.now();try{localStorage.setItem(KEY,JSON.stringify(G))}catch(e){}}
const sk=k=>G.sk[k]||0;
const rank=()=>G.won?3:G.act>=4?2:G.act>=2?1:0;
const stage=()=>G.troll?5:Math.min(G.act,4);
const FOGY=372,fogged=i=>i>=14&&stage()<2;
function syncTools(){TOOLS.forEach((t,i)=>{if(G.act>=t.act&&!G.tools[i])G.tools[i]=1})}
function addGrim(k){if(GR[k]&&!G.grim.includes(k)){G.grim.push(k);return true}return false}
function count(id){return G.plots.filter(p=>p&&p.id===id&&!p.broken&&p.l>0).length}
function blessK(){return G.bless&&G.bless.day===today()?G.bless.k:null}
function gauges(){
 let f=0,eD=0,eS=0,st=0,j=0;const bk=blessK();
 for(const p of G.plots){if(!p||p.broken||!p.l)continue;const b=BL[p.id],v=b.v*lvM(p.l);
  if(b.cat==='food'){f+=v*(bk==='pluie'?1.2:1);if(b.joy)j+=b.joy*lvM(p.l)}
  else if(b.cat==='energy'){if(b.solar)eS+=v*(bk==='soleil'?1.2:1)*(G.comp.includes('sol')?1+.25*(1+.5*cst('sol')):1);else eD+=v*(p.id==='moulin'&&bk==='vent'?1.2:1)}
  else if(b.cat==='store')st+=v;else j+=v}
 j+=G.hab.length*5+G.comp.length*5;
 const m=(1+.5*Math.min(j,100)/100)*(1+.1*sk('cult'));
 let em=m*(G.hab.includes('greg')?1.1:1)*(G.hab.includes('celineS')?1.15:1);
 f*=m;eD*=em;eS*=em;
 const day=eS+eD,night=eD+Math.min(st,eS);
 const g={food:Math.min(100,f),energy:Math.min(100,(Math.min(day,100)+Math.min(night,100))/2),store:Math.min(100,st),joy:Math.min(100,j),day,night};
 g.rate=.5+(g.food+g.energy)/40*(1+.1*sk('cult'))*(1+.04*G.comp.reduce((a,k)=>a+cst(k),0));return g;
}
let simNight=0,forceSky=null,admin=false,admInst=false,admInf=false;
try{admin=location.hash==='#admin'||localStorage.getItem('constantine-admin')==='1'}catch(e){}
const isNight=()=>{if(simNight)return true;if(forceSky)return forceSky==='nuit';const h=new Date().getHours();return h>=20||h<7};

/* ================= SPRITES ================= */
function shade(hex,k){const n=parseInt(hex.slice(1,7),16);let r=n>>16,g=n>>8&255,b=n&255;if(k>0){r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}else{r*=1+k;g*=1+k;b*=1+k}return'#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
function spr(rows,pal,white,ol){const h=rows.length,w=Math.max(...rows.map(r=>r.length)),c=document.createElement('canvas');c.width=w+2;c.height=h+2;const x=c.getContext('2d');
 const at=(i,y)=>y>=0&&y<h&&i>=0&&pal[rows[y][i]];
 for(let y=-1;y<=h;y++)for(let i=-1;i<=w;i++){if(at(i,y))continue;if(at(i-1,y)||at(i+1,y)||at(i,y-1)||at(i,y+1)){x.fillStyle=white?'#ffffffaa':ol||'#140a1ecc';x.fillRect(i+1,y+1,1,1)}}
 rows.forEach((r,y)=>[...r].forEach((ch,i)=>{const col=pal[ch];if(!col)return;let c2=col;if(!white&&col.length===7&&col!=='#000000'&&col!=='#000'){if(!at(i,y-1))c2=shade(col,.22);else if(!at(i,y+1))c2=shade(col,-.28);else if(!at(i-1,y))c2=shade(col,.08);else if(!at(i+1,y))c2=shade(col,-.14)}x.fillStyle=white?'#fff':c2;x.fillRect(i+1,y+1,1,1)}));return c}
const HATS=[["......GG......",".....GLLG.....","....GGGGGG...."],["....YYYYYY....","..YYYYYYYYYY..","....BBBBBB...."],["...G..LL..G...","...GGGGGGGG...","....CCCCCC...."],["...Y.Y..Y.Y...","...YYYYYYYY...","....YGGGGY...."]];
const BODY=["....PPPPPP....","...PPPPPPPP...","..PPWWPPWWPP..","..PPWKPPWKPP..","..PhPPPPPPhP..","...PPPmmPPP..."];
const LOW=[["..PBPPPPPPBP..","...BBBBBBBB..."],["..PPPPPPPPPP..","...pPPPPPPp..."],["..PPCPPPPCPP..","..CpPPPPPPpC.."],["..PPPPPPPPPP..","...pPYYYYPp..."]];
const LEG=[["..P.P.PP.P.P..",".P..P.PP.P..P.","P...P.PP.P...P"],["..P.P.PP.P.P..","..P.P.PP.P.P..",".P.P..PP..P.P."]];
const OPAL={h:'#ffb0d0',m:'#7a1040',P:'#ff3d8b',p:'#b81d62',W:'#fff',K:'#170a33',Y:'#ffd166',G:'#5ac94a',L:'#b6f09c',B:'#3d6fd6',C:'#2f8f3a'};
const CONST=HATS.map((h,r)=>LEG.map(l=>spr([...h,...BODY,...LOW[r],...l],OPAL)));
const statueS=spr([...HATS[0],...BODY,...LOW[1],...LEG[0]],{h:'#9aa3b5',m:'#6f7688',P:'#9aa3b5',p:'#6f7688',W:'#c9d0dc',K:'#4a5060',Y:'#c9d0dc',G:'#9aa3b5',L:'#c9d0dc',B:'#9aa3b5',C:'#9aa3b5'});
const SPR={
 visq:[["...kkkk...",".kkkhkkkk.","kkWKkkWKkk","kkkkkkkkkk","kkkkhkkkkk",".kkkkkkkk.","kk.kkkk.kk"],{k:'#1a1418',h:'#4a4458',W:'#fff',K:'#000'}],
 pouf:[["...hhhh...",".hhgggghh.","hggggggggh","ggKggggKgg","ggrggggrgg","gggKKKKggg",".gggggggg.","..g.gg.g.."],{h:'#d4f0a8',g:'#9cc46e',K:'#2b3a20',r:'#ff9ec4'}],
 golem:[["...dddddd...","..dccccccd..","..dcoccocd..","..dccccccd..","dddccccccddd","dcdcoccccdcd","dcdccoccccdc","dcdcccocccdc","dddccccccddd","...cccccc...","...cc..cc...","...cc..cc...","..ddd..ddd.."],{d:'#3e3e46',c:'#1e1e24',o:'#c8c8d6'}],
 rouil:[["...rrrr...","..rRRRRr..",".rRoRRoRr.",".rRRRRRRr.","rrrrrrrrrr","rMrMrrMrMr","rrrrrrrrrr",".d.d..d.d.","......d..."],{r:'#8a4a2a',R:'#b0643a',o:'#ffd166',M:'#4a2a1a',d:'#111'}]
};
const IMG={},IMGW={};for(const k in SPR){IMG[k]=spr(SPR[k][0],SPR[k][1],0,'#b98be8a0');IMGW[k]=spr(SPR[k][0],SPR[k][1],1)}
const CSPR={
 sol:spr(["r.r.......r","yryy....yy.","yyyyy...yyy","yWKyy....yr","yyyyyyyyyy.","nyyyyyyyyy.",".yyyyyyyyy.",".yy.yy.yy..",".dd.dd.dd.."],{y:'#ffc83d',r:'#fff08a',W:'#fff',K:'#2a1a0a',n:'#3a2a1a',d:'#c8902a'}),
 methis:spr(["g...g.....","gg.gg.....","gggggg...g","gWKgWKg..g","ggpgggg.g.","gggggggggg",".gLggLgggg",".ggggggggg","..g.g..g.g"],{g:'#8ee07a',L:'#3f8a35',W:'#fff',K:'#1a2a10',p:'#ff9ec4'}),
 tiede:spr(["...bbbb...","..bbbbbb..",".bGGbbGGb.",".bGwbbGwb.","bbbbppbbbb","bbbbbbbbbb",".bbbbbbbb.","oo.b..b.oo"],{b:'#b0643a',G:'#c8a040',w:'#9be7ff',p:'#ff9ec4',o:'#ff7a3d'}),
 ondine:spr(["..tt........",".tWKt.......","ttttte......","wtttttt.....",".tttttttt...","..ttttttttt.","..tLtttttttt","..t.t..t..tt"],{t:'#3ec8c8',L:'#2a9a9a',W:'#fff',K:'#0a2a2a',e:'#e8fbff',w:'#e8fbff'})
};
const HUM=["..hhh..",".hhhhh.",".hfffh.",".fKfKf.","..fmf..",".sssss.","fsSsSsf",".sssss.",".l...l.",".b...b."],LONGH=["..hhh..",".hhhhh.","hhfffhh","hfKfKfh","h.fmf.h",".sssss.","fsSsSsf",".sssss.","sssssss",".b...b."];
const HSPR={
 blandine:spr(["...bb..","..bWKb.","bbbbbby",".bbbbb.","..bWb..","...y..."],{b:'#2a3a8a',W:'#fff',K:'#000',y:'#ffd166'}),
 greg:spr(HUM,{h:'#4a2e1a',f:'#f0c8a0',K:'#2a1a0a',m:'#c87a6a',s:'#ffd166',S:'#e8a020',l:'#3a3a5a',b:'#222'}),
 zizou:spr(HUM,{h:'#2a2a2a',f:'#c89870',K:'#1a0a0a',m:'#a86a5a',s:'#3d6fd6',S:'#fff',l:'#f4f4f4',b:'#222'}),
 celineS:spr(LONGH,{h:'#e0a040',f:'#f4d0b0',K:'#2a1a0a',m:'#d07070',s:'#ff3d8b',S:'#ffd0e8',b:'#333'}),
 celineD:spr(LONGH,{h:'#5a3418',f:'#f0c8a0',K:'#2a1a0a',m:'#c85a6a',s:'#9b5be0',S:'#e8d0ff',b:'#333'})
};
const ASPR={};for(const k in ART)ASPR[k]=spr(k==='antje'?LONGH:HUM,{h:k==='antje'?'#e8c060':k==='quentin'?'#8a3a1a':'#4a3020',f:'#f0c8a0',K:'#2a1a0a',m:'#c87a6a',s:ART[k].c,S:shade(ART[k].c,-.25),l:'#4a3a2a',b:'#222'});
const villCols=['#ff9ec4','#9be7ff','#ffd166','#b6f09c','#d4b0ff','#ffb38a'];
const VILL=villCols.map(c=>spr(["..PPP..",".PPPPP.",".PKPKP.",".PPPPP.","P.P.P.P"],{P:c,K:'#170a33'}));
function draw(img,x,y,s=1,flip=false,alpha=1){const w=img.width*s,h=img.height*s;X.save();X.globalAlpha=alpha;X.translate(Math.round(x),Math.round(y));if(flip)X.scale(-1,1);X.drawImage(img,-Math.round(w/2),-Math.round(h/2),w,h);X.restore()}
function px(x,y,w,h,c){X.fillStyle=c;X.fillRect(Math.round(x),Math.round(y),w,h)}
function txt(s,x,y,c='#fff',al='left',sz=8){X.font=sz+'px "Press Start 2P",monospace';X.textAlign=al;X.textBaseline='top';X.fillStyle='#000';X.fillText(s,x+1,y+1);X.fillStyle=c;X.fillText(s,x,y)}
function circ(x,y,r,c,a=1){X.globalAlpha=a;X.fillStyle=c;X.beginPath();X.arc(x,y,r,0,7);X.fill();X.globalAlpha=1}

/* ================= DÉCORS ================= */
function seeded(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const WW=576,WH=440,CLIFF=104,PLAZA={x:288,y:226},PORTAL={x:288,y:96},FORGE={x:236,y:128},HALL={x:338,y:130},RIVX=y=>524+Math.sin(y/30)*8,POND={x:560,y:334};
const PLOTS=[[96,166],[184,166],[392,166],[470,176],[30,190],[60,244],[160,240],[416,242],[482,250],[96,314],[184,322],[288,326],[392,322],[470,316],[50,392],[136,404],[222,414],[350,414],[436,404]].map(([x,y])=>({x,y}));
const TREES=[];{const r=seeded(3);for(let i=0;i<60;i++){const x=r()*WW,y=CLIFF+14+r()*(WH-CLIFF-14);
 if(hyp(x-PLAZA.x,(y-PLAZA.y)*1.4)<80||Math.abs(x-PORTAL.x)<24||Math.abs(x-RIVX(y))<20||PLOTS.some(a=>Math.abs(x-a.x)<36&&y>a.y-60&&y<a.y+20)||hyp(x-FORGE.x,y-FORGE.y)<40||hyp(x-HALL.x,y-HALL.y)<40||hyp(x-POND.x,y-POND.y)<70)continue;
 if(x>30&&x<WW-60&&y>CLIFF+30&&y<WH-20&&r()<.75)continue;TREES.push({x,y,s:.8+r()*.5})}}
const bgV=document.createElement('canvas');bgV.width=WW;bgV.height=WH;
{const b=bgV.getContext('2d'),r=seeded(7);
 b.fillStyle='#4e9141';b.beginPath();b.moveTo(0,WH);b.lineTo(0,62);for(let x=0;x<=WW;x+=8)b.lineTo(x,58+Math.sin(x/23)*3+Math.sin(x/7)*1.5);b.lineTo(WW,WH);b.fill();
 b.fillStyle='#66ad54';for(let x=0;x<WW;x+=8)b.fillRect(x,60+Math.sin(x/23)*3|0,8,2);
 const top=x=>70+Math.sin(x/31)*2,bot=x=>CLIFF+Math.sin(x/17)*3;
 for(let x=0;x<WW;x++){const t=top(x)|0,bo=bot(x)|0;for(let y=t;y<bo;y++){const s=(y-t)/(bo-t);b.fillStyle=s<.12?'#a89a86':(Math.floor(x/14+y/9)%2?'#8a7a68':'#7d6e5d');b.fillRect(x,y,1,1)}}
 b.fillStyle='#6a5c4c';for(let i=0;i<120;i++){const x=r()*WW|0,y=top(x)+6+r()*(CLIFF-top(x)-8);b.fillRect(x,y|0,4+r()*8|0,1)}
 b.fillStyle='#5aa04a';b.beginPath();b.moveTo(0,WH);for(let x=0;x<=WW;x+=4)b.lineTo(x,bot(x));b.lineTo(WW,WH);b.fill();
 b.fillStyle='#00000026';b.beginPath();for(let x=0;x<=WW;x+=4)b.lineTo(x,bot(x));for(let x=WW;x>=0;x-=4)b.lineTo(x,bot(x)+10);b.fill();
 for(let i=0;i<3200;i++){const x=r()*WW|0,y=CLIFF+r()*(WH-CLIFF)|0;b.fillStyle=r()<.5?'#4e9141':'#66ad54';b.fillRect(x,y,1,r()<.3?2:1)}
 b.strokeStyle='#c8a46a';b.lineCap='round';b.lineWidth=10;
 b.beginPath();b.moveTo(PORTAL.x,PORTAL.y+6);b.lineTo(PLAZA.x,PLAZA.y);b.stroke();
 for(const a of[...PLOTS,FORGE,HALL]){b.beginPath();b.moveTo(PLAZA.x,PLAZA.y);b.quadraticCurveTo((a.x+PLAZA.x)/2,a.y+12,a.x,a.y+8);b.stroke()}
 b.fillStyle='#a49c90';b.beginPath();b.ellipse(PLAZA.x,PLAZA.y,60,36,0,0,7);b.fill();
 b.fillStyle='#bdb5a8';b.beginPath();b.ellipse(PLAZA.x,PLAZA.y-1,58,34,0,0,7);b.fill();
 b.fillStyle='#a49c90';for(let y=-34;y<34;y+=6)for(let x=-58;x<58;x+=8){if(hyp(x/58,y/34)<.97)b.fillRect(PLAZA.x+x+((y/6)%2?4:0),PLAZA.y+y,7,1)}
 b.fillStyle='#2f6fd6';for(let y=56;y<WH;y++)b.fillRect(RIVX(y)-9|0,y,18,1);
 b.fillStyle='#4f93ff';for(let i=0;i<140;i++){const y=60+r()*(WH-60)|0;b.fillRect(RIVX(y)-6+r()*10|0,y,3,1)}
 b.fillStyle='#d6f0ff';for(let x=-7;x<8;x+=3)for(let y=62;y<CLIFF;y+=2)if(r()<.6)b.fillRect(RIVX(y)+x|0,y,1,2);
 b.fillStyle='#8a7a68';b.beginPath();b.ellipse(POND.x,POND.y,60,32,0,0,7);b.fill();b.fillStyle='#2f6fd6';b.beginPath();b.ellipse(POND.x,POND.y,54,28,0,0,7);b.fill();
 const fl=['#ff3d8b','#ffd166','#fff','#c06bff'];
 for(let i=0;i<170;i++){const x=r()*WW|0,y=CLIFF+8+r()*(WH-CLIFF-8)|0;if(hyp(x-PLAZA.x,(y-PLAZA.y)*1.6)<72||Math.abs(x-RIVX(y))<14)continue;b.fillStyle=fl[i%4];b.fillRect(x,y,2,2);b.fillStyle='#2f6b2a';b.fillRect(x,y+2,1,2)}
 b.fillStyle='#4a3f36';b.beginPath();b.ellipse(PORTAL.x,PORTAL.y-6,17,24,0,Math.PI,0);b.lineTo(PORTAL.x+17,PORTAL.y+8);b.lineTo(PORTAL.x-17,PORTAL.y+8);b.fill();
 b.fillStyle='#1a1222';b.beginPath();b.ellipse(PORTAL.x,PORTAL.y-6,12,19,0,Math.PI,0);b.lineTo(PORTAL.x+12,PORTAL.y+8);b.lineTo(PORTAL.x-12,PORTAL.y+8);b.fill();
 b.fillStyle='#c8bfae';for(let a=Math.PI;a<=2*Math.PI+.01;a+=Math.PI/6)b.fillRect(PORTAL.x+Math.cos(a)*15-2|0,PORTAL.y-6+Math.sin(a)*22-2|0,4,4);
}
const far=document.createElement('canvas');far.width=WW;far.height=90;
{const b=far.getContext('2d');
 const g=b.createLinearGradient(0,0,0,90);g.addColorStop(0,'#7ec8f0');g.addColorStop(1,'#d8f1ff');b.fillStyle=g;b.fillRect(0,0,WW,90);
 // fumée de la Raffinerie Noire au loin
 b.fillStyle='#5a5060';b.fillRect(470,30,6,30);b.fillRect(482,36,5,24);for(let i=0;i<8;i++){b.globalAlpha=.35;b.beginPath();b.arc(472+i*9,24-i*3,6+i,0,7);b.fill()}b.globalAlpha=1;
 const ridge=(base,amp,f,c,snow)=>{b.fillStyle=c;b.beginPath();b.moveTo(0,90);const pts=[];for(let x=0;x<=WW;x+=6){const y=base-Math.abs(Math.sin(x/f))*amp-Math.sin(x/(f*.37))*amp*.25;pts.push([x,y]);b.lineTo(x,y)}b.lineTo(WW,90);b.fill();
  if(snow){b.fillStyle='#f4f8ff';for(const[x,y]of pts)if(y<base-amp*.75)b.fillRect(x,y,6,3)}};
 ridge(62,40,70,'#8ea4cc',1);ridge(74,26,46,'#6f8fb0');ridge(86,16,30,'#5f8f6a');
}
const THEME=[
 {g:['#4f8a3e','#5a9a46','#467d37'],wall:['#3a2a1e','#4a3626'],amb:'pollen'},
 {g:['#3e4630','#474f36','#383f2a'],wall:['#1c1a14','#26231a'],amb:'bulle'},
 {g:['#55654f','#5e6f57','#4c5a47'],wall:['#2e3530','#38403a'],amb:'brume'},
 {g:['#38323a','#403942','#2f2a31'],wall:['#1a1418','#241c22'],amb:'braise'},
 {g:['#4a4038','#54483e','#3f362f'],wall:['#2a1e18','#3a2a20'],amb:'goutte'},
 {g:['#1e1a1c','#262022','#181416'],wall:['#0e0a0c','#1a1214'],amb:'cendre'},
 {g:['#2a2240','#30284a','#241e38'],wall:['#140e22','#1e1630'],amb:'etoile'}];
const bgA=TERR.map((z,ti)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const b=c.getContext('2d'),r=seeded(ti*91+7),T=THEME[ti];
 const P=(x,y,w,h,col)=>{b.fillStyle=col;b.fillRect(x|0,y|0,w,h)},E=(x,y,rx,ry,col,a=1)=>{b.globalAlpha=a;b.fillStyle=col;b.beginPath();b.ellipse(x,y,rx,ry,0,0,7);b.fill();b.globalAlpha=1};
 P(0,0,W,H,T.g[0]);
 for(let i=0;i<900;i++)P(r()*W,18+r()*H,1+(r()*3|0),1+(r()*2|0),T.g[1+(r()*2|0)]);
 if(ti===0){for(let i=0;i<120;i++){const x=r()*W,y=24+r()*H;P(x,y,1,3,'#3f7a30');P(x+1,y+1,1,2,'#6ab04e')}for(let i=0;i<40;i++)P(r()*W,24+r()*H,2,2,['#ffd166','#ff9ec4','#f4f8ff'][i%3]);for(let i=0;i<8;i++){const x=r()*W,y=30+r()*(H-40);E(x,y,6,3,'#8a8a7a');E(x-1,y-1,4,2,'#a8a898')}}
 if(ti===1){for(let i=0;i<14;i++){const x=r()*W,y=30+r()*(H-40),rx=8+r()*18;E(x,y+2,rx+2,rx*.4+2,'#1a1812');E(x,y,rx,rx*.4,'#0c0a08');E(x-rx*.3,y-rx*.12,rx*.35,rx*.1,'#5a5468',.6)}for(let i=0;i<50;i++){const x=r()*W,y=24+r()*H;for(let k=0;k<3;k++)P(x+k*2,y-4-k,1,5+k,'#4a5a2a');P(x+2,y-8,2,3,'#6a4a2a')}}
 if(ti===2){for(let i=0;i<30;i++)E(r()*W,24+r()*H,20+r()*30,6+r()*6,'#dfe8e4',.12);for(let i=0;i<60;i++){const x=r()*W,y=24+r()*H;P(x,y,1,3,'#8a9a6a');P(x+2,y+1,1,2,'#7a8a5a')}for(let i=0;i<10;i++){const x=r()*W,y=30+r()*(H-40);E(x,y,4,3,'#6a7068');E(x-1,y-1,2,1,'#8a9088')}}
 if(ti===3){for(let y=22;y<H;y+=10)for(let x=-(y%20);x<W;x+=20){P(x+1,y+1,18,8,r()<.5?'#3a333c':'#443c46');P(x+1,y+1,18,1,'#554c58')}for(let i=0;i<10;i++){let x=r()*W,y=30+r()*(H-40);b.strokeStyle='#ff6a2a';b.lineWidth=1;b.globalAlpha=.8;b.beginPath();b.moveTo(x,y);for(let k=0;k<5;k++){x+=r()*10-5;y+=r()*8;b.lineTo(x,y)}b.stroke();b.globalAlpha=1}for(let i=0;i<14;i++){const x=r()*W,y=30+r()*(H-40);P(x,y,4,3,'#111');P(x,y,2,1,'#333')}P(0,H-40,W,2,'#5a4a3a');P(0,H-34,W,2,'#5a4a3a');for(let x=0;x<W;x+=8)P(x,H-41,3,10,'#3a2a1a')}
 if(ti===4){for(let y=22;y<H;y+=24)for(let x=0;x<W;x+=32){P(x+1,y+1,30,22,r()<.5?'#5a4a3e':'#4e4036');for(const[a,d]of[[3,3],[27,3],[3,19],[27,19]])P(x+a,y+d,2,2,'#8a6a4a');if(r()<.35)E(x+10+r()*12,y+8+r()*8,5,3,'#8a4a2a',.6)}for(let i=0;i<6;i++){const x=r()*W,y=40+r()*(H-60);E(x,y,12,5,'#100c0c');b.globalAlpha=.5;b.fillStyle=b.createLinearGradient(x-10,y,x+10,y);E(x,y-1,8,2,'#7a4ac8',.35);E(x+3,y,6,1.5,'#3ac8a8',.35)}P(0,H-14,W,14,'#1f4a6a');for(let x=0;x<W;x+=6)P(x,H-14+(x%12?0:1),4,1,'#5ad1e6')}
 if(ti===5){for(let i=0;i<4;i++){const y=40+i*55+r()*20;P(0,y,W,5,'#2a2426');P(0,y,W,1,'#4a4044');for(let x=20+r()*40;x<W;x+=80+r()*40)P(x,y-1,4,7,'#3a3436')}for(let i=0;i<8;i++){const x=r()*W,y=40+r()*(H-60);E(x,y,8,4,'#3a1a0a');E(x,y,5,2.5,'#ff6a2a',.8);E(x,y,2,1,'#ffd166')}for(let x=0;x<W;x+=16){P(x,H-6,8,6,'#e8c040');P(x+8,H-6,8,6,'#111')}}
 if(ti===6){for(let i=0;i<80;i++){const x=r()*W,y=24+r()*H;P(x,y,1,1,r()<.3?'#fff':'#9a8ad6')}for(let y=22;y<H;y+=20)for(let x=0;x<W;x+=20){b.strokeStyle='#3a2e5a';b.strokeRect(x+.5,y+.5,20,20)}}
 // mur du haut
 P(0,0,W,20,T.wall[0]);for(let x=0;x<W;x+=12){P(x,3,11,6,T.wall[1]);P(x+6,11,11,6,T.wall[1]);P(x,3,11,1,'#ffffff14')}
 const gr=b.createLinearGradient(0,20,0,30);gr.addColorStop(0,'#000a');gr.addColorStop(1,'#0000');b.fillStyle=gr;b.fillRect(0,20,W,10);
 // vignette
 const vg=b.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.85);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#000a');b.fillStyle=vg;b.fillRect(0,0,W,H);
 return c});
let AMB=[];function ambient(dt){const T=THEME[A.t];if(AMB.length<40)AMB.push({x:rnd(0,W),y:rnd(20,H),t:rnd(2,6),ph:rnd(0,6)});
 for(const q of AMB){q.t-=dt;q.ph+=dt;if(T.amb==='braise'||T.amb==='bulle'){q.y-=dt*(T.amb==='braise'?18:8)}else if(T.amb==='cendre'){q.y+=dt*10;q.x+=dt*6}else if(T.amb==='goutte'){q.y+=dt*60}else{q.x+=Math.sin(q.ph)*dt*6;q.y+=Math.cos(q.ph*.7)*dt*3}}AMB=AMB.filter(q=>q.t>0&&q.y>16&&q.y<H)}
function drawAmb(){const k=THEME[A.t].amb;for(const q of AMB){const a=clamp(q.t,0,1);X.globalAlpha=a*.8;
 if(k==='pollen')px(q.x,q.y,1,1,'#fff6b0');else if(k==='bulle'){X.strokeStyle='#8a8a9a';X.lineWidth=.5;X.beginPath();X.arc(q.x,q.y,1.5,0,7);X.stroke()}else if(k==='brume'){X.globalAlpha=a*.08;X.fillStyle='#e8f0ec';X.beginPath();X.ellipse(q.x,q.y,26,7,0,0,7);X.fill()}
 else if(k==='braise')px(q.x,q.y,1,1,q.ph%1<.5?'#ffd166':'#ff6a2a');else if(k==='cendre')px(q.x,q.y,1,1,'#8a8288');else if(k==='goutte')px(q.x,q.y,1,3,'#9be7ff');else px(q.x,q.y,1,1,'#d4b0ff')}X.globalAlpha=1}

/* ================= ENTRÉES ================= */
const keys=new Set();let mouse={x:W/2,y:H/2,down:false},drag=null;
function toW(e){const r=gcv().getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*cv.width,y:(e.clientY-r.top)/r.height*cv.height}}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(e.ctrlKey&&e.shiftKey&&k==='a'){e.preventDefault();admin=!admin;try{admin?localStorage.setItem('constantine-admin','1'):localStorage.removeItem('constantine-admin')}catch(_){}renderHud();return}if(!ov.hidden){if(k==='escape'&&closable)closeOv();return}
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
 keys.add(k);
 if(k==='f'&&!e.repeat){toggleFS();return}
 if(k==='escape'&&scene!=='arena'&&wrapEl.classList.contains('fs')){toggleFS();return}
 if(k==='t'&&!e.repeat){keys.delete(k);talPanel();return}
 if(scene==='arena'){if(k===' '||k==='shift')roll();if(k==='escape'||k==='p')ACT.pause();if(k==='enter')skipPause();if(k==='n')skipWave();
  const m=/^(Digit|Numpad)([1-7])$/.exec(e.code),az={'&':1,'é':2,'"':3,"'":4,'(':5,'§':6,'-':6,'è':7}[e.key];const d=m?+m[2]:az||(/^[1-7]$/.test(e.key)?+e.key:0);if(d){e.preventDefault();useTool(d)}}
 else if(scene==='sanct'&&k==='e')interact();
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();mouse.down=false});
inp.addEventListener('contextmenu',e=>e.preventDefault());
inp.addEventListener('pointerdown',e=>{
 const p=toW(e);mouse.x=p.x;mouse.y=p.y;try{gcv().setPointerCapture(e.pointerId)}catch(_){}
 if(scene==='sanct'){const w=toWorld(p);const t=hitSanct(w);if(t&&t.t==='plot'&&G.plots[t.i]&&hyp(P.x-PLOTS[t.i].x,P.y-PLOTS[t.i].y)<60){const q=G.plots[t.i];if(q.end){walkTo=null;return hammer(t.i)}if(HARV[q.id]&&ripe(q)){walkTo=null;return harvest(t.i)}if(q.id==='ponton'&&q.l>0&&!q.broken){walkTo=null;return fishClick(t.i)}}if(t)return openTarget(t);walkTo=w;return}
 if(e.pointerType==='touch'){drag=p;return}
 if(e.button===2)roll();else mouse.down=true;
});
inp.addEventListener('pointermove',e=>{const p=toW(e);mouse.x=p.x;mouse.y=p.y;if(drag)drag=p;if(scene==='sanct'&&e.buttons&&walkTo)walkTo=toWorld(p)});
const up=()=>{mouse.down=false;drag=null};inp.addEventListener('pointerup',up);inp.addEventListener('pointercancel',up);
function moveVec(){let x=0,y=0;
 if(keys.has('arrowleft')||keys.has('q')||keys.has('a'))x--;if(keys.has('arrowright')||keys.has('d'))x++;
 if(keys.has('arrowup')||keys.has('z')||keys.has('w'))y--;if(keys.has('arrowdown')||keys.has('s'))y++;
 const l=hyp(x,y);return l?{x:x/l,y:y/l}:null}
tb.innerHTML=TOOLS.map((t,i)=>`<button data-t="${i}" title="${t.n} : ${t.d}"><b>${t.key}</b>${t.s}<i></i></button>`).join('');
tb.addEventListener('click',e=>{const b=e.target.closest('button');if(b)useTool(+b.dataset.t)});
function renderTb(){
 tb.className=scene==='arena'?'':'off';
 [...tb.children].forEach((b,i)=>{const l=G.tools[i];b.disabled=!l||scene!=='arena';
  b.querySelector('b').textContent=l?TOOLS[i].key+' · niv '+l:'Acte '+TOOLS[i].act;
  let f=0;if(scene==='arena'&&A&&l){if(i===7)f=1-A.p.ult/100;else if(i>0)f=A.cd[i]/toolCd(i)}
  b.querySelector('i').style.height=(clamp(f,0,1)*100)+'%';b.classList.toggle('rdy',scene==='arena'&&!!l&&i>0&&f<=0)})}

/* ================= PANNEAUX ================= */
let closable=true,dlgQ=[];
function openOv(html,canClose=true){ov.innerHTML=html;ov.hidden=false;closable=canClose;keys.clear();mouse.down=false;drag=null;const f=ov.querySelector('button:not(:disabled)');f&&f.focus()}
function closeOv(){ov.hidden=true;ov.innerHTML='';if(dlgQ.length)showDlg()}
ov.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;ACT[b.dataset.a](b.dataset.v)});
const gem=c=>`<span class="gem" style="background:${c}"></span>`;
function discount(c){const m=1-.08*sk('bat');const o={};for(const k in c)o[k]=k==='s'?Math.max(1,Math.round(c[k]*m)):c[k];return o}
function costHtml(c){return`<span class="cost">${RES.filter(r=>c[r.k]).map(r=>`<span class="${G.res[r.k]<c[r.k]?'no':''}" title="${r.n}">${gem(r.c)} ${c[r.k]} ${r.n.toLowerCase()}</span>`).join('')}</span>`}
const can=c=>admInf||RES.every(r=>G.res[r.k]>=(c[r.k]||0));
const pay=c=>{if(admInf)return;for(const r of RES)G.res[r.k]-=c[r.k]||0};
const DUR=[0,2,5,15,30,60],lvM=l=>l>0?1+.55*(l-1):0,nBuild=()=>G.plots.filter(p=>p&&p.end).length;
const upCost=(b,l)=>discount({s:Math.round(b.cost.s*Math.pow(2,l)),e:Math.round((b.cost.e||1)*Math.pow(2,l-1)),g:b.cost.g?l:0});
const fmtT=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(t/60),x=t%60;return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'):m+':'+String(x).padStart(2,'0')};
function startBuild(p,tl){const d=DUR[tl]*60000;p.tl=tl;p.dur=d;p.hm=0;p.end=Date.now()+(admInst?0:d)}
function finishBuilds(){let any=false;for(let i=0;i<G.plots.length;i++){const p=G.plots[i];if(p&&p.end&&p.end<=Date.now()){p.l=p.tl;delete p.end;delete p.tl;delete p.dur;delete p.hm;any=true;
  if(scene==='sanct'){burstAt(PLOTS[i].x,PLOTS[i].y-20,'#ffd166',30);burstAt(PLOTS[i].x,PLOTS[i].y-30,'#7bd65a',20)}toast('Chantier terminé : '+BL[p.id].n+' niveau '+p.l+' !')}}if(any){save();renderHud()}}
function hammer(i){const p=G.plots[i];if(!p||!p.end)return;const a=PLOTS[i],cap=p.dur*.25;if(p.hm>=cap){texts.push({x:a.x,y:a.y-44,s:'Le chantier avance tout seul',c:'#bcd6a8',t:1.2,w:1});return}
 const g=Math.min(cap-p.hm,Math.max(3000,p.dur*.02));p.hm+=g;p.end-=g;p.hmT=.25;burstAt(a.x+rnd(-10,10),a.y-18,'#e8d6a8',4,40);texts.push({x:a.x,y:a.y-44,s:'-'+Math.round(g/1000)+' s',c:'#ffd166',t:.9,w:1});finishBuilds();save()}
function say(lines,after){dlgQ.push(...lines.map(t=>({t})));if(after)dlgQ[dlgQ.length-1].after=after;if(ov.hidden)showDlg()}
function showDlg(){const d=dlgQ.shift();if(!d)return;const who=d.t.startsWith('§')?d.t.slice(1).split('|'):null;
 openOv(`<div class="mn"><img class="face${who?' sm':''}" alt="" src="${who&&/Blandine/.test(who[0])?dURL(HSPR.blandine):mnPortrait(stage())}"><div><b>${who?who[0]:'Mère Nature'}</b><p>${who?who[1]:d.t}</p></div></div><button data-a="dlgNext">Continuer</button>`,false);
 ov.dataset.after='';curAfter=d.after||null}
let curAfter=null;
function objective(){
 if(!G.terr[0].lib)return'Entraîne-toi dans la Faille Noire : passe par le portail de la falaise.';
 if(G.act<5){const t=TERR[G.act];return'Libère '+t.n+' ('+t.f.toLowerCase()+') dans la Faille Noire, et agrandis le Sanctuaire.'}
 if(!G.troll)return'Affronte Mazoutor, le Troll du Pétrole, dans la Raffinerie Noire.';
 if(!G.won)return'Rends le village autosuffisant : les quatre jauges à 100 %.';
 return'Verdélia célèbre la Fête de l\'Équinoxe. Mode libre et Échos de la Faille ouverts.'}
const wrapEl=document.querySelector('.wrap');
function isFS(){return !!document.fullscreenElement||wrapEl.classList.contains('fs')}
function toggleFS(){if(document.fullscreenElement){document.exitFullscreen();return}if(wrapEl.classList.contains('fs')){wrapEl.classList.remove('fs');renderHud();return}
 const fb=()=>{wrapEl.classList.add('fs');renderHud()};try{const p=wrapEl.requestFullscreen&&wrapEl.requestFullscreen();if(p&&p.catch)p.catch(fb);else if(!p)fb()}catch(_){fb()}}
document.addEventListener('fullscreenchange',()=>renderHud());
function renderHud(){checkAch();
 const g=gauges(),bar=(n,v,c)=>`<span class="gg" title="${n} ${Math.round(v)} %">${n.slice(0,3)}. <span class="gb"><i style="width:${v}%;background:${c}"></i></span></span>`;
 hud.innerHTML=`<span><b>${RANKS[rank()]}</b> · ${scene==='arena'?TERR[A.t].n:'Sanctuaire ('+STAGES[stage()]+')'}</span>`+
 RES.map(r=>`<span class="res" title="${r.n}">${gem(r.c)} ${Math.floor(G.res[r.k])}</span>`).join('')+`<span class="res" title="Friandises (verger, ruche, étang) : nourrissent les compagnons">🍯 ${Math.floor(G.fr||0)}</span>`+
 bar('Nourriture',g.food,'#ffd166')+bar('Énergie',g.energy,'#7fe9ff')+bar('Stockage',g.store,'#c06bff')+bar('Joie',g.joy,'#ff3d8b')+
 `<span class="sp"></span>${admin&&scene==='arena'?'<button id="skipB" style="min-height:34px;padding:2px 12px;font-size:15px;background:#c0392b">⏭ Passer la vague (N)</button>':''}${admin?'<button id="admB" style="min-height:34px;padding:2px 12px;font-size:15px;background:#c0392b">Admin</button>':''}${scene==='sanct'?'<button class="ok" id="nightB" style="min-height:34px;padding:2px 12px;font-size:15px">Simuler la nuit</button>':''}<button class="alt" id="fsB" title="Plein écran (F)" style="min-height:34px;padding:2px 12px;font-size:15px">${isFS()?'⛶ Quitter':'⛶ Plein écran'}</button><button class="alt" id="talB" style="min-height:34px;padding:2px 12px;font-size:15px">Talents (T)${G.sp?' ★'+G.sp:''}</button><button class="alt" id="menuB" style="min-height:34px;padding:2px 12px;font-size:15px">${scene==='arena'?'Pause':'Menu'}</button><span class="obj">Objectif : ${objective()}</span>`;
 $('menuB').onclick=()=>scene==='arena'?ACT.pause():ACT.menu();if($('nightB'))$('nightB').onclick=()=>ACT.nightMenu();if($('admB'))$('admB').onclick=()=>ACT.adm();if($('skipB'))$('skipB').onclick=()=>skipWave();$('talB').onclick=()=>talPanel();$('fsB').onclick=toggleFS;renderTb();
}
function plotPanel(i){
 const p=G.plots[i];
 if(fogged(i)){openOv(`<h2>Quartier de l'Étang</h2><p>La brume couvre encore ce quartier. Elle se lèvera quand l'Arbre-Mère atteindra le stade « Jeune arbre » (acte 2).</p><button class="alt" data-a="close">Fermer</button>`);return}
 if(!p){const ids=Object.keys(BL);
  openOv(`<h2>Terrain libre</h2><p>Que construire ici ? Chaque chantier prend du temps réel (2 min au niveau 1, jusqu'à 1 h au niveau 5), deux à la fois au maximum. Chantiers en cours : ${nBuild()}/2.</p><div class="list">${ids.map(id=>{const b=BL[id],c=discount(b.cost),lock=G.act<b.act,dup=!b.multi&&G.plots.some(q=>q&&q.id===id);
   return`<div class="item ${lock||dup?'dim':''}"><div><span class="t">${b.n}</span> <small>${CATN[b.cat]} +${b.v}${b.solar?' (le jour)':''} · ${lock?'débloqué à l\'acte '+b.act:dup?'déjà construit':''}</small>${lock||dup?'':costHtml(c)}</div><button data-a="build" data-v="${i}:${id}" ${lock||dup||!can(c)||nBuild()>=2?'disabled':''}>Bâtir (2 min)</button></div>`}).join('')}</div><button class="alt" data-a="close">Fermer</button>`);return}
 const b=BL[p.id],c=upCost(b,Math.max(1,p.l)),gr=b.gr&&GR[b.gr],rep=Math.max(1,Math.round(5*p.l*(G.tools[2]?.5:1)));
 if(p.end){const left=p.end-Date.now(),pc=Math.round(100*(1-left/p.dur)),cap=p.hm>=p.dur*.25;openOv(`<h2>${b.n}</h2><p>Chantier en cours vers le niveau ${p.tl}/5 · durée totale ${DUR[p.tl]} min.</p>
  <div style="background:#000;border:2px solid var(--line);height:16px;border-radius:4px;overflow:hidden"><div style="width:${pc}%;height:100%;background:var(--gold)"></div></div><p>Reste <b>${fmtT(left)}</b>. Le chantier continue même jeu fermé. Chantiers en cours : ${nBuild()}/2.</p>
  <p>Chaque coup de marteau fait gagner quelques secondes (jusqu'à 25 % du chantier). Tu peux aussi cliquer directement sur le chantier dans le village.${cap?' <b>Limite atteinte.</b>':''}</p>
  <div class="row"><button data-a="ham" data-v="${i}" ${cap?'disabled':''}>Coup de marteau</button>${admin?`<button style="background:#c0392b" data-a="admFin" data-v="${i}">Terminer (admin)</button>`:''}<button class="alt" data-a="close">Fermer</button></div>`);return}
 openOv(`<h2>${b.n}</h2><p class="lv">${'■'.repeat(p.l)}${'□'.repeat(5-p.l)} niveau ${p.l}/5</p><p>${CATN[b.cat]} +${Math.round(b.v*lvM(p.l))}${b.solar?' le jour seulement':''}${b.joy?', Joie +'+Math.round(b.joy*lvM(p.l)):''}.${p.l<5?' Niveau suivant : +'+Math.round(b.v*lvM(p.l+1))+', chantier de '+DUR[p.l+1]+' min.':''}</p>
 ${p.broken?`<p style="color:#ff9b7b">Abîmé cette nuit : il ne produit plus rien.</p>`:''}
 ${gr?`<div class="grim"><b>Le saviez-vous ?</b> ${gr.t} = ${gr.r.toLowerCase()}. ${gr.x}</div>`:''}
 ${p.l<5&&!p.broken?`<p>Améliorer :</p>${costHtml(c)}${nBuild()>=2?'<p style="color:#ff9b7b">Deux chantiers sont déjà en cours.</p>':''}`:''}
 <div class="row"><button class="alt" data-a="close">Fermer</button>${p.broken?`<button data-a="repair" data-v="${i}" ${G.res.s>=rep?'':'disabled'}>Réparer (${rep} sève)</button>`:p.l<5?`<button data-a="upg" data-v="${i}" ${can(c)&&nBuild()<2?'':'disabled'}>Améliorer</button>`:''}</div>`)}
function forgePanel(){
 openOv(`<h2>La Forge</h2><p>Les huit bras de Constantine. Chaque outil monte jusqu'au niveau 5 avec de la Sève et des Éclats purifiés.</p><div class="list">${TOOLS.map((t,i)=>{const l=G.tools[i],c=toolCost(l);
  return`<div class="item ${l?'':'dim'}"><div><span class="t">${t.key!=='Clic'?'['+t.key+'] ':''}${t.n}</span> <span class="lv">${'■'.repeat(l)}${'□'.repeat(5-l)}</span><small>${t.d}${l?'':' Débloqué à l\'acte '+t.act+'.'}</small>${l&&l<5?costHtml(c):''}</div>${l&&l<5?`<button data-a="tool" data-v="${i}" ${can(c)?'':'disabled'}>+1</button>`:'<span></span>'}</div>`}).join('')}</div><button class="alt" data-a="close">Fermer</button>`)}
function treePanel(){
 const bk=blessK();
 openOv(`<div class="mn"><img class="face" alt="" src="${mnPortrait(stage())}"><div><b>Mère Nature · ${STAGES[stage()]}</b><p>${objective()}</p></div></div>
 <div class="row"><button data-a="tal">Talents${G.sp?' ('+G.sp+')':''}</button><button data-a="defs">Défenses de nuit</button><button data-a="gal" data-v="album">Album des compagnons</button><button data-a="grim">Grimoire (${G.grim.length})</button>
 <button data-a="bless" ${bk?'disabled':''}>${bk?'Bénédiction : '+BLESS.find(b=>b.k===bk).n:'Bénédiction du jour'}</button><button class="alt" data-a="nightMenu">Simuler la nuit</button>${G.won?'<button class="ok" data-a="reborn">Nouveau cycle héroïque</button>':''}<button class="alt" data-a="close">Fermer</button></div>`)}
const ACT={
 gal(t){galPanel(t||'ach')},
 evo(k){const st=cst(k),c=CST_C[st];if(st>=2||(G.fr||0)<c||!G.comp.includes(k))return;G.fr-=c;G.cst=G.cst||{};G.cst[k]=st+1;save();renderHud();toast(COMP[k].n.split(',')[0]+' devient '+CST_N[st+1]+' !');if(scene==='sanct'){const n=NPC.find(n=>n.k===k);if(n){burstAt(n.x,n.y-6,'#ffd166',30);burstAt(n.x,n.y-6,'#7bd65a',20)}}galPanel('album')},
 boon(k){A.boons[k]=bn(k)+1;if(k==='vitalite'){A.st.hp+=30;A.p.hp=A.st.hp}if(k==='epines'){A.seed.max+=60;A.seed.hp+=60}A.paused=false;closeOv();float(A.p.x,A.p.y-20,BOONS.find(b=>b.k===k).n,'#ffd166')},
 dlgNext(){const a=curAfter;curAfter=null;closeOv();if(a)a()},
 close(){closeOv()},
 menu(){openOv(`<h2>Menu</h2><p>La partie se sauvegarde toute seule dans ce navigateur.</p><p>${G.comp.length} compagnon(s) · ${G.hab.length} habitant(s) majeur(s) · expéditions : ${G.runs}${G.echo?' · record des Échos : vague '+G.echo:''}</p>
  <div class="row"><button data-a="close">Reprendre</button><button data-a="tal">Talents${G.sp?' ('+G.sp+')':''}</button><button data-a="grim">Grimoire</button><button data-a="gal" data-v="ach">Succès et personnages</button><button class="alt" data-a="wipe">Effacer la sauvegarde</button><button style="background:#c0392b" data-a="admMenu">${admin?'Panneau admin':'Mode admin'}</button></div>`)},
 wipe(){openOv(`<h2>Tout effacer ?</h2><p>Sanctuaire, outils, compagnons et progression seront perdus.</p><div class="row"><button class="alt" data-a="close">Annuler</button><button data-a="wipeYes">Oui, tout effacer</button></div>`)},
 wipeYes(){G=fresh();save();closeOv();toSanct();intro()},
 plot(i){plotPanel(+i)},
 build(v){const[i,id]=v.split(':'),b=BL[id],c=discount(b.cost);if(!can(c)||G.plots[+i]||nBuild()>=2)return;pay(c);const np={id,l:0,broken:false};startBuild(np,1);G.plots[+i]=np;finishBuilds();
  const first=b.gr&&addGrim(b.gr);burstAt(PLOTS[+i].x,PLOTS[+i].y-14,'#ffd166',24);save();renderHud();closeOv();
  if(first)say([`§Grimoire de Mère Nature|Nouvelle page : <b>${GR[b.gr].t}</b> = ${GR[b.gr].r.toLowerCase()}. ${GR[b.gr].x}`])},
 upg(i){i=+i;const p=G.plots[i],b=BL[p.id],c=upCost(b,p.l);if(!can(c)||p.l>=5||p.end||nBuild()>=2)return;pay(c);startBuild(p,p.l+1);burstAt(PLOTS[i].x,PLOTS[i].y-20,'#e8d6a8',14);save();renderHud();finishBuilds();closeOv()},
 ham(i){hammer(+i);plotPanel(+i)},
 admFin(i){const p=G.plots[+i];if(p&&p.end)p.end=Date.now();finishBuilds();closeOv()},
 repair(i){i=+i;const p=G.plots[i],rep=Math.max(1,Math.round(5*p.l*(G.tools[2]?.5:1)));if(G.res.s<rep)return;G.res.s-=rep;p.broken=false;burstAt(PLOTS[i].x,PLOTS[i].y-14,'#9be15d',16);save();renderHud();plotPanel(i)},
 tool(i){i=+i;const l=G.tools[i],c=toolCost(l);if(!can(c)||l>=5)return;pay(c);G.tools[i]++;save();renderHud();forgePanel()},
 tal(t){talPanel(t)},
 tsk(k){if(G.sp<1||sk(k)>=5)return;G.sk[k]=sk(k)+1;G.sp--;save();renderHud();talPanel(SK.find(x=>x.k===k).z)},
 skillsOld(){openOv(`<h2>Compétences</h2><p>Points à dépenser : <b>${G.sp}</b>. Un point toutes les 5 vagues franchies et un par habitant majeur sauvé.</p><div class="list">${SK.map(s=>{const r=sk(s.k);return`<div class="item"><div><span class="t">${s.n}</span> <span class="lv">${'■'.repeat(r)}${'□'.repeat(5-r)}</span><small>${s.d}</small></div><button data-a="sk" data-v="${s.k}" ${G.sp>0&&r<5?'':'disabled'}>+1</button></div>`}).join('')}</div><button class="alt" data-a="close">Fermer</button>`)},
 skills(){talPanel()},
 defs(){openOv(`<h2>Défenses de nuit</h2><p>Surtout végétales : elles parent les catastrophes que la fumée du Troll provoque la nuit.</p><div class="list">${DEF.map(d=>{const has=G.def[d.k],lock=G.act<d.act,c=discount(d.cost);return`<div class="item ${lock?'dim':''}"><div><span class="t">${d.n}</span><small>${d.d}${lock?' · acte '+d.act:''}</small>${has||lock?'':costHtml(c)}</div>${has?'<span class="lv">Planté</span>':`<button data-a="def" data-v="${d.k}" ${lock||!can(c)?'disabled':''}>Planter</button>`}</div>`}).join('')}</div><button class="alt" data-a="close">Fermer</button>`)},
 def(k){const d=DEF.find(d=>d.k===k),c=discount(d.cost);if(G.def[k]||!can(c))return;pay(c);G.def[k]=1;save();renderHud();ACT.defs()},
 grim(){const ks=Object.keys(GR);openOv(`<h2>Grimoire de Mère Nature</h2><div class="list">${ks.map(k=>{const g=GR[k],o=G.grim.includes(k);return`<div class="grim">${o?`<b>${g.t}</b> = ${g.r.toLowerCase()}. ${g.x}`:'<b>Page encore blanche.</b> Construis, sauve ou affronte pour la découvrir.'}</div>`}).join('')}</div><button class="alt" data-a="close">Fermer</button>`)},
 bless(){openOv(`<h2>Bénédiction du jour</h2><p>Mère Nature t'offre un pouvoir pour aujourd'hui.</p><div class="list">${BLESS.map(b=>`<div class="item"><div><span class="t">${b.n}</span><small>${b.d}</small></div><button data-a="blessK" data-v="${b.k}">Choisir</button></div>`).join('')}</div>`,false)},
 blessK(k){G.bless={day:today(),k};save();renderHud();closeOv()},
 night(k){closeOv();simulateNight(k||null)},
 nightMenu(){const pool=CAT.filter(c=>!c.minAct||G.act>=c.minAct);openOv(`<h2>Simuler la nuit</h2><p>Pour les tests : la nuit tombe sur le Sanctuaire, puis le bilan du matin s'affiche. Les bâtiments touchés seront abîmés pour de vrai.</p>
  <div class="row"><button class="ok" data-a="night">Nuit au hasard</button>${pool.map(c=>`<button class="alt" data-a="night" data-v="${c.k}">${c.n}</button>`).join('')}</div>
  <p>Ciel du Sanctuaire : ${forceSky?'forcé ('+forceSky+')':'heure réelle'}</p><div class="row"><button class="alt" data-a="sky" data-v="jour">Toujours jour</button><button class="alt" data-a="sky" data-v="nuit">Toujours nuit</button><button class="alt" data-a="sky" data-v="">Heure réelle</button><button class="alt" data-a="close">Fermer</button></div>`)},
 sky(v){forceSky=v||null;ACT.nightMenu()},
 admMenu(){admin=true;try{localStorage.setItem('constantine-admin','1')}catch(e){}renderHud();ACT.adm()},
 adm(){if(!admin)return;if(scene==='arena'){A.paused=true;openOv(`<h2>Admin · Faille</h2><p>${TERR[A.t].n} · vague ${A.wave}/${A.t===6?'∞':A.max}</p>
   <div class="row"><button data-a="admSkip">Passer la vague (N)</button>${[3,5,6,10].filter(w=>w<=A.max&&A.t>0&&A.t<5).map(w=>`<button class="alt" data-a="admGo" data-v="${w}">Aller à la vague ${w}</button>`).join('')}${A.t===5?'<button class="alt" data-a="admGo" data-v="7">Aller à Mazoutor</button>':''}<button class="alt" data-a="admWin">Gagner le territoire</button><button class="alt" data-a="admGod">${A.god?'Désactiver':'Activer'} l'invincibilité</button><button data-a="resume">Reprendre</button></div>`,false)}
  else openOv(`<h2>Admin · Sanctuaire</h2><p>Acte ${G.act} · ${G.res.s|0} sève · ${G.res.e} éclats · ${G.res.g} graines</p><div class="row"><button data-a="admInf">Ressources illimitées : ${admInf?'OUI':'non'}</button><button data-a="admInst">Chantiers instantanés : ${admInst?'OUI':'non'}</button><button data-a="admFinAll" ${nBuild()?'':'disabled'}>Terminer les chantiers (${nBuild()})</button><button class="alt" data-a="admRes">+500 sève, +50 éclats, +20 graines</button></div>
  <p>Faille : choix direct du territoire et de la vague</p><div class="row"><select id="admT" style="font:inherit;padding:6px">${TERR.map((t,i)=>`<option value="${i}">${t.n}</option>`).join('')}</select><input id="admW" type="number" min="1" value="1" style="width:70px;font:inherit;padding:6px"><button data-a="admStart">Lancer</button></div>
  <p>Nuit et ciel</p><div class="row"><button class="alt" data-a="nightMenu">Déclencher une catastrophe</button><button class="alt" data-a="admSky" data-v="jour">Passer au jour</button><button class="alt" data-a="admSky" data-v="nuit">Passer à la nuit</button><button class="alt" data-a="admSky" data-v="">Heure réelle</button></div>
  <p>Progression</p><div class="row"><button class="alt" data-a="admAll">Tout débloquer (compagnons, habitants, zones, outils)</button><button class="alt" data-a="admAct">Libérer le territoire en cours (acte suivant)</button><button class="alt" data-a="admOff">Quitter le mode admin</button><button data-a="close">Fermer</button></div>`)},
 admInf(){admInf=!admInf;renderHud();ACT.adm()},
 admInst(){admInst=!admInst;ACT.adm()},
 admFinAll(){for(const p of G.plots)if(p&&p.end)p.end=Date.now();finishBuilds();ACT.adm()},
 admStart(){const t=+$('admT').value,w=Math.max(1,+$('admW').value||1),T=TERR[t];closeOv();startArena(t,Math.min(w,T.waves||w))},
 admSky(v){forceSky=v||null;ACT.adm()},
 admAll(){G.act=Math.max(G.act,4);for(let t=0;t<4;t++){G.terr[t].lib=true;G.terr[t].best=TERR[t].waves}G.comp=['sol','methis','tiede','ondine'];G.hab=Object.keys(HAB);G.tools=G.tools.map(l=>Math.max(1,l));save();renderHud();ACT.adm()},
 admSkip(){closeOv();A.paused=false;skipWave()},
 admGo(w){closeOv();A.paused=false;A.queue=[];for(const e of A.en)e.dead=true;A.en=[];A.boss=null;A.eb=[];A.wave=+w-1;A.pause=.3},
 admWin(){closeOv();A.paused=false;endArena(true)},
 admGod(){A.god=!A.god;ACT.adm()},
 admRes(){G.res.s+=500;G.res.e+=50;G.res.g+=20;save();renderHud();ACT.adm()},
 admAct(){if(G.act>=5){G.troll=true}else{const t=G.act,T=TERR[t];G.terr[t].lib=true;G.terr[t].best=T.waves;if(T.comp&&!G.comp.includes(T.comp))G.comp.push(T.comp);if(T.hab&&!G.hab.includes(T.hab))G.hab.push(T.hab);G.act++;syncTools()}save();renderHud();ACT.adm()},
 admOff(){admin=false;try{localStorage.removeItem('constantine-admin')}catch(e){}closeOv();renderHud()},
 portal(){
  const rows=TERR.map((t,i)=>{const s=G.terr[i],open=i===6?G.troll:i<=G.act,cp=s.best>=5&&!s.lib&&i>0&&i<5;
   return`<div class="item ${open?'':'dim'}"><div><span class="t">${t.n}</span> <small>${t.f}${i>0&&i<5?' · champion : '+t.champ:''}${s.lib?' · libéré, zone de récolte':i===6?(G.echo?' · record : vague '+G.echo:''):open?' · '+(s.best?'meilleure vague '+s.best+'/'+t.waves:'jamais tenté'):' · verrouillé'}</small></div><div class="row">${cp?`<button class="alt" data-a="go" data-v="${i}:6">Vague 6</button>`:''}<button data-a="go" data-v="${i}:1" ${open?'':'disabled'}>Entrer</button></div></div>`}).filter((_,i)=>i<6||G.troll);
  openOv(`<h2>La Faille Noire</h2><p>Défends la Graine-Lumière plantée au centre de chaque zone.</p><div class="list">${rows.join('')}</div><button class="alt" data-a="close">Fermer</button>`)},
 go(v){const[t,w]=v.split(':').map(Number);closeOv();startArena(t,w)},
 pause(){if(scene!=='arena'||A.ended)return;A.paused=true;openOv(`<h2>Pause</h2><p>Rentrer au Sanctuaire maintenant fait garder la moitié du butin.</p><div class="row"><button data-a="resume">Reprendre</button><button data-a="tal" data-v="a">Talents</button><button class="alt" data-a="flee">Rentrer au Sanctuaire</button><button style="background:#c0392b" data-a="admMenu">${admin?'Panneau admin':'Mode admin'}</button></div>`,false)},
 resume(){A.paused=false;closeOv()},
 flee(){closeOv();endArena(false,true)},
 back(){closeOv();toSanct()},
 start(){closeOv();if(!G.intro)intro();else morning()},
 newAsk(){openOv(`<h2>Nouvelle partie ?</h2><p>La sauvegarde existante sera effacée.</p><div class="row"><button class="alt" data-a="title">Annuler</button><button data-a="wipeYes">Oui, recommencer</button></div>`,false)},
 title(){titleScreen()},
 reborn(){openOv(`<h2>Nouveau cycle héroïque ?</h2><p>Le Sanctuaire, les outils et les actes repartent de zéro. Tu gardes tes compétences, tu gagnes 3 points de plus, et les armées fossiles du cycle ${G.cycle+1} seront bien plus coriaces.</p><div class="row"><button class="alt" data-a="close">Pas encore</button><button class="ok" data-a="rebornYes">Renaître</button></div>`)},
 rebornYes(){const k={sk:G.sk,sp:G.sp+3,cycle:G.cycle+1,runs:G.runs,grim:G.grim,echo:G.echo};G=Object.assign(fresh(),k,{intro:true});save();closeOv();toSanct();say(['Un nouveau cycle commence. Les fossiles reviennent plus forts, mais tu n\'as rien oublié.'])}
};

const kills=()=>Object.values(G.st.kills).reduce((a,b)=>a+b,0);
const ACH=[
 {n:'Premiers pas',d:'Terminer les vagues d\'entraînement',t:()=>G.terr[0].lib},
 {n:'Main verte',d:'Construire un premier bâtiment',t:()=>G.plots.some(p=>p)},
 {n:'Purificateur',d:'Purifier 100 ennemis fossiles',t:()=>kills()>=100},
 {n:'Grand Purificateur',d:'Purifier 1 000 ennemis fossiles',t:()=>kills()>=1000},
 {n:'Un ami pour la vie',d:'Purifier un premier champion',t:()=>G.comp.length>=1},
 {n:'La meute complète',d:'Réunir les quatre compagnons',t:()=>G.comp.length>=4},
 {n:'Sauveteur',d:'Sauver les cinq habitants majeurs',t:()=>G.hab.length>=5},
 {n:'Graine intacte',d:'Libérer un territoire sans que la Graine-Lumière soit touchée',t:()=>G.st.clean>0},
 {n:'Forgeron',d:'Porter un outil au niveau 5',t:()=>G.tools.some(l=>l>=5)},
 {n:'Huit bras',d:'Débloquer les huit outils de Constantine',t:()=>G.tools.every(l=>l>0)},
 {n:'Bâtisseur',d:'Avoir 8 bâtiments au Sanctuaire',t:()=>G.plots.filter(p=>p).length>=8},
 {n:'Village complet',d:'Construire 12 types de bâtiments différents',t:()=>new Set(G.plots.filter(p=>p&&p.l>0).map(p=>p.id)).size>=12},
 {n:'Nuit paisible',d:'Parer une catastrophe nocturne',t:()=>G.st.parried>0},
 {n:'Garde-manger plein',d:'Jauge Nourriture à 100 %',t:()=>gauges().food>=100},
 {n:'Jour et nuit',d:'Jauge Énergie à 100 % (il faut stocker pour la nuit)',t:()=>gauges().energy>=100},
 {n:'Coquillages pleins',d:'Jauge Stockage à 100 %',t:()=>gauges().store>=100},
 {n:'Village heureux',d:'Jauge Joie à 100 %',t:()=>gauges().joy>=100},
 {n:'Arbre en fleurs',d:'Faire fleurir l\'Arbre-Mère',t:()=>stage()>=5},
 {n:'Bonne nuit, Mazoutor',d:'Rendormir le Troll du Pétrole',t:()=>G.troll},
 {n:'Fête de l\'Équinoxe',d:'Rendre Verdélia autosuffisante',t:()=>G.won},
 {n:'Écho lointain',d:'Atteindre la vague 10 des Échos de la Faille',t:()=>G.echo>=10},
 {n:'Cycle héroïque',d:'Commencer un nouveau cycle',t:()=>G.cycle>0}
];
let toastT=0;
function toast(m){const el=$('toast');el.innerHTML=m;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,3200)}
function checkAch(){if(!G||!G.ach)return;for(const a of ACH){if(!G.ach.includes(a.n)&&a.t()){G.ach.push(a.n);toast('Succès débloqué : '+a.n);save()}}}
const dURL=c=>c.toDataURL();
let MN_OVERRIDE=null;const MNC={};function mnPortrait(st){if(MN_OVERRIDE)return MN_OVERRIDE;const key=st;if(MNC[key])return MNC[key];const c=document.createElement('canvas');c.width=48;c.height=48;const b=c.getContext('2d');
 const P=(x,y,w,h,col)=>{b.fillStyle=col;b.fillRect(x,y,w,h)},E=(x,y,rx,ry,col,a=1)=>{b.globalAlpha=a;b.fillStyle=col;b.beginPath();b.ellipse(x,y,rx,ry,0,0,7);b.fill();b.globalAlpha=1};
 const leaf=(x,y,a,l,col,hi)=>{b.save();b.translate(x,y);b.rotate(a);b.fillStyle='#0f3a18';b.beginPath();b.ellipse(0,0,l+.8,l*.5+.8,0,0,7);b.fill();b.fillStyle=col;b.beginPath();b.ellipse(0,0,l,l*.5,0,0,7);b.fill();b.fillStyle=hi;b.fillRect(-l*.5,-.5,l*.8,1);b.restore()};
 const bg=b.createRadialGradient(24,18,1,24,24,36);bg.addColorStop(0,'#fff2b0');bg.addColorStop(.3,'#9ad870');bg.addColorStop(.7,'#2a6a40');bg.addColorStop(1,'#0a2014');b.fillStyle=bg;b.fillRect(0,0,48,48);
 for(let i=0;i<5;i++){b.globalAlpha=.18;b.strokeStyle='#fff6b0';b.lineWidth=2;b.beginPath();b.moveTo(24,18);const a=-2.6+i*.55;b.lineTo(24+Math.cos(a)*40,18+Math.sin(a)*40);b.stroke()}b.globalAlpha=1;
 const r=seeded(11);
 // chevelure longue
 E(24,24,16,15,'#1f5a2a');E(10,33,7,14,'#1f5a2a');E(38,33,7,14,'#1f5a2a');E(24,12,12,7,'#2f7a35');
 for(let i=0;i<46;i++){const a=r()*6.283,d=10+r()*9,x=24+Math.cos(a)*d,y=23+Math.sin(a)*d*1.15;if(y<46&&!(Math.abs(x-24)<8&&y>14&&y<36))leaf(x,y,a+1.57,2+r()*1.3,r()<.5?'#3f9a3a':'#5ac94a','#b6f09c')}
 for(let i=0;i<10;i++){const x=r()<.5?6+r()*7:35+r()*7,y=34+r()*12;leaf(x,y,1.2+r(),2,'#3f9a3a','#9ae07a')}
 // couronne de branches
 b.strokeStyle='#5a3a1e';b.lineWidth=1.5;b.lineCap='round';for(const[x0,x1,y1]of[[18,11,3],[21,17,1],[27,31,1],[30,37,3]]){b.beginPath();b.moveTo(x0,10);b.quadraticCurveTo((x0+x1)/2,5,x1,y1);b.stroke()}
 for(const[x,y,a]of[[11,3,-.6],[17,1,-.3],[31,1,.3],[37,3,.6]])leaf(x,y,a,2.4,st>=4?'#e8c040':'#6ac94a',st>=4?'#fff6b0':'#d4f8b0');
 // cou et robe
 P(21,33,6,4,'#b5d898');E(24,44,15,8,'#2f7a35');E(24,43,13,6,'#3f9a3a');for(let x=18;x<=30;x++)P(x,37+Math.round((x-24)*(x-24)/18),1,1,'#e8c040');P(23,40,3,3,'#e8c040');P(24,41,1,1,'#7fe9ff');
 // visage
 E(24,24,8.5,10.5,'#0f3a18');E(24,24,7.8,10,'#d9efc0');E(27,25,4.5,8.5,'#c4e2a6');E(21.5,21,3,4,'#f0fbe0',.7);
 // frange de feuilles
 for(const[x,a]of[[18,.5],[21,.2],[24,0],[27,-.2],[30,-.5]])leaf(x,15,a+1.57,2.4,'#3f9a3a','#9ae07a');
 // diadème doré
 P(22,13,5,1,'#c8a040');P(23,11,3,2,'#ffd166');P(24,10,1,1,'#fff6b0');
 // sourcils et yeux en amande
 P(18,19,4,1,'#4a7a3a');P(26,19,4,1,'#4a7a3a');P(17,20,1,1,'#4a7a3a');P(30,20,1,1,'#4a7a3a');
 for(const ex of[18,26]){P(ex,22,4,2,'#ffffff');P(ex+1,22,2,2,'#2fae5a');P(ex+1,22,1,1,'#0a3a1a');P(ex+2,22,1,1,'#e8fff0');P(ex,21,4,1,'#1a3a12');P(ex+(ex<24?-1:4),20,1,1,'#1a3a12')}
 // nez, joues, bouche
 P(24,25,1,2,'#a8c88a');E(19,27.5,1.8,1,'#ff9ec4',.8);E(29,27.5,1.8,1,'#ff9ec4',.8);
 P(22,29,4,1,'#9a3a44');P(21,28,1,1,'#9a3a44');P(26,28,1,1,'#9a3a44');P(23,30,2,1,'#e07a8a');
 // fleurs selon le stade
 const fl=[[14,13],[34,13],[11,22],[37,22],[16,7],[32,7],[12,31],[36,31],[9,40],[39,40]].slice(0,2+st*2);for(const[x,y]of fl){const fc=st>=4?'#ffd166':(x+y)%2?'#ff9ec4':'#ffffff';P(x-1,y,3,1,fc);P(x,y-1,1,3,fc);P(x,y,1,1,'#ffe060')}
 b.globalAlpha=.9;for(let i=0;i<6;i++){const a=i/6*6.283+.3;P(24+Math.cos(a)*22|0,22+Math.sin(a)*21|0,1,1,'#fff6b0')}b.globalAlpha=1;
 return MNC[key]=c.toDataURL()}
function talPanel(tab){
 tab=tab||(scene==='arena'?'a':'v');const inA=scene==='arena'&&A&&!A.ended;if(inA)A.paused=true;
 const lv=(r,m)=>`<span class="lv">${'■'.repeat(r)}${'□'.repeat(m-r)}</span>`,tag=z=>`<span class="tg ${z}">${z==='a'?'Arène':z==='v'?'Village':'Les deux'}</span>`;
 const it=(t,z,r,m,d,extra,btn)=>`<div class="item ${extra==='dim'?'dim':''}"><div><span class="t">${t}</span> ${tag(z)} ${m?lv(r,m):''}<small>${d}</small></div>${btn||'<span></span>'}</div>`;
 const skl=z=>SK.filter(x=>x.z===z).map(x=>{const r=sk(x.k);return it(x.n,z,r,5,`${x.d}.<br><b>Actuel :</b> ${r?x.fx(r):'aucun'}${r<5?' · <b>rang suivant :</b> '+x.fx(r+1):''}`,'',`<button data-a="tsk" data-v="${x.k}" ${G.sp>0&&r<5?'':'disabled'}>+1</button>`)}).join('');
 const bk=blessK(),bl=BLESS.find(b=>b.k===bk);
 let body='';
 if(tab==='a'){
  body=`<h3>Compétences de combat <small>(permanentes, gardées au nouveau cycle)</small></h3>${skl('a')}
  <h3>Outils de Constantine <small>(touches 1 à 7, améliorés à la Forge)</small></h3>${TOOLS.map((t,i)=>{const l=G.tools[i];return it(`${t.key!=='Clic'?'['+t.key+'] ':'[Clic] '}${t.n}`,'a',l,5,`${t.d}${t.cd?' Recharge '+t.cd+' s.':''}${l?'':' Débloqué à l\'acte '+t.act+'.'}`,l?'':'dim')}).join('')}
  <h3>Bénédictions d'expédition <small>(le temps d'une expédition : 1 au choix après chaque vague, et dans les coffres des élites)</small></h3>${BOONS.map(b=>{const r=inA?bn(b.k):0;return it(b.n,'a',r,b.max,b.d+(inA?'':' · cumulable '+b.max+' fois'))}).join('')}
  <h3>Compagnons au combat</h3>${Object.entries(COMP).map(([k,c])=>{const ok=G.comp.includes(k);return it(ok?c.n:'???','a',0,0,ok?c.d[0].toUpperCase()+c.d.slice(1)+'.':'Bats le champion d\'un territoire pour le libérer.',ok?'':'dim')}).join('')}
  <h3>Bénédiction du jour</h3>${it(bl?bl.n:'Pas encore choisie','b',0,0,bl?'En arène : '+bl.a+'. Au village : '+bl.v+'.':'À choisir chaque jour auprès de Mère Nature.')}`;
 }else{
  body=`<h3>Compétences du village <small>(permanentes, gardées au nouveau cycle)</small></h3>${skl('v')}
  <h3>Compagnons au village</h3>${Object.entries(COMP).map(([k,c])=>{const ok=G.comp.includes(k);return it(ok?c.n:'???','v',0,0,ok?c.vil[0].toUpperCase()+c.vil.slice(1)+'.':'À libérer en arène.',ok?'':'dim')}).join('')}
  <h3>Habitants majeurs</h3>${Object.entries(HAB).map(([k,h])=>{const ok=G.hab.includes(k);return it(ok?h.n:'???','v',0,0,ok?h.d:'À sauver au fil des actes.',ok?'':'dim')}).join('')}
  <h3>Défenses de nuit</h3>${DEF.map(d=>it(d.n,'v',0,0,d.d+(G.def[d.k]?' · <b>planté</b>':' · à planter auprès de Mère Nature'),G.def[d.k]?'':'dim')).join('')}
  <h3>Activités du village</h3>${it('Coups de marteau','v',0,0,'Clique sur un chantier près de Constantine : jusqu\'à 25 % de temps gagné.')}${it('Récolte','v',0,0,'Champs de blé, verger et lavande mûrissent toutes les 90 s (✦ doré) : clique pour récolter Sève et Friandises.')}${it('Pêche','v',0,0,'Au Ponton de l\'étang : clique pour lancer la ligne, puis reclique quand le bouchon plonge. Friandises, parfois un poisson rare.')}${it('Évolutions des compagnons','v',0,0,'Dans l\'Album des compagnons (Galerie des Légendes ou Arbre-Mère), avec des Friandises.')}
  <h3>Effets d'outils au village</h3>${it('Clé des Fées','v',0,0,'Réparations à moitié prix au Sanctuaire.',G.tools[2]?'':'dim')}${it('Arrosoir de Pluie niveau 3','v',0,0,'Pare la Sécheresse.',G.tools[1]>=3?'':'dim')}
  <h3>Bénédiction du jour</h3>${it(bl?bl.n:'Pas encore choisie','b',0,0,bl?'Au village : '+bl.v+'. En arène : '+bl.a+'.':'À choisir chaque jour auprès de Mère Nature.')}`;
 }
 openOv(`<h2>Talents de Constantine</h2><p>Points de compétence : <b>${G.sp}</b> (1 toutes les 5 vagues franchies, 1 par habitant majeur sauvé, +3 à chaque nouveau cycle héroïque${G.cycle?' · cycle actuel : '+(G.cycle+1):''}).</p>
 <div class="row"><button ${tab==='a'?'':'class="alt"'} data-a="tal" data-v="a">⚔ Arène</button><button ${tab==='v'?'':'class="alt"'} data-a="tal" data-v="v">⌂ Village</button><button class="alt" data-a="${inA?'resume':'close'}">Fermer</button></div>
 <div class="list tal">${body}</div><div class="row"><button class="alt" data-a="${inA?'resume':'close'}">Fermer</button></div>`,!inA)}
function galPanel(tab){
 const tabs=`<div class="row"><button ${tab==='ach'?'':'class="alt"'} data-a="gal" data-v="ach">Succès (${G.ach.length}/${ACH.length})</button><button ${tab==='perso'?'':'class="alt"'} data-a="gal" data-v="perso">Personnages</button><button ${tab==='album'?'':'class="alt"'} data-a="gal" data-v="album">Album des compagnons</button><button ${tab==='best'?'':'class="alt"'} data-a="gal" data-v="best">Bestiaire</button><button class="alt" data-a="close">Fermer</button></div>`;
 const card=(img,n,sub,ok)=>`<div class="card ${ok?'':'lock'}"><img alt="" src="${img}"><b>${ok?n:'???'}</b><small>${sub}</small></div>`;
 let body='';
 if(tab==='ach')body=`<div class="list">${ACH.map(a=>{const ok=G.ach.includes(a.n);return`<div class="ach ${ok?'':'lock'}"><i>${ok?'★':'☆'}</i><div><b>${a.n}</b><br><small>${a.d}</small></div></div>`}).join('')}</div>`;
 else if(tab==='perso'){const T=k=>TERR.find(t=>t.comp===k||t.hab===k);
  body=`<p>Constantine</p><div class="gal">${RANKS.map((r,i)=>card(dURL(CONST[i][0]),r,['Au départ','Acte 2','Acte 4','Fête de l\'Équinoxe'][i],rank()>=i)).join('')}</div>
  <p>Compagnons rédimés</p><div class="gal">${Object.keys(COMP).map(k=>card(dURL(CSPR[k]),COMP[k].n,G.comp.includes(k)?COMP[k].d:'Purifier '+T(k).champ+' ('+T(k).n+')',G.comp.includes(k))).join('')}</div>
  <p>Habitants majeurs</p><div class="gal">${Object.keys(HAB).map(k=>card(dURL(HSPR[k]),HAB[k].n,G.hab.includes(k)?HAB[k].d:'Libérer '+T(k).n,G.hab.includes(k))).join('')}</div>
  <p>Arbre-Mère : ${STAGES.map((s,i)=>i<=stage()?'<b>'+s+'</b>':s).join(' → ')}</p>`}
 else if(tab==='album')body=`<p>Friandises : <b>🍯 ${Math.floor(G.fr||0)}</b> (produites par le verger, la ruche et le ponton de l'étang). Chaque compagnon évolue en trois stades : Petit, Adulte et Légendaire.</p><div class="gal" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${Object.keys(COMP).map(k=>{const ok=G.comp.includes(k),st=cst(k),c=COMP[k],I=CINFO[k],cost=CST_C[st];
  return`<div class="card ${ok?'':'lock'}" style="text-align:left"><img alt="" src="${dURL(CSPR[k])}" style="${st?'filter:drop-shadow(0 0 '+(3*st)+'px #ffd166);':''}transform:scale(${1+.15*st})"><b>${ok?c.n:'???'}</b><small><b>Stade :</b> ${ok?CST_N[st]:'—'}<br><b>Fossile d'origine :</b> ${I.f}<br>${ok?`<b>En vague :</b> ${c.d}${st>=1?', plus fort et plus rapide':''}${st>=2?' + Onde légendaire':''}.<br><b>Au Sanctuaire :</b> ${c.vil} (+${50*st} %).<br><i>${I.look} ${I.an}</i>`:'Purifie son champion pour l\'adopter.'}</small>
  ${ok&&st<2?`<button data-a="evo" data-v="${k}" ${(G.fr||0)>=cost?'':'disabled'} style="margin-top:6px">Évoluer en ${CST_N[st+1]} (🍯 ${cost})</button>`:''}</div>`}).join('')}</div>`;
 else body=`<div class="gal">${Object.keys(EN).map(k=>{const n=G.st.kills[k]||0;return card(dURL(IMG[k]),EN[k].n,n?n+' purifié(s)':'Jamais croisé',n>0)}).join('')}</div>
  <p>Champions</p><div class="gal">${[1,2,3,4].map(i=>{const T=TERR[i],ok=G.comp.includes(T.comp);return card(dURL(IMG[T.fam]),T.champ,ok?'Purifié : '+COMP[T.comp].n.split(',')[0]:T.n,ok)}).join('')}${card(dURL(IMG.visq),'Mazoutor, le Troll du Pétrole',G.troll?'Rendormi sous la terre':'Raffinerie Noire',G.troll)}</div>`;
 openOv(`<h2>Galerie des Légendes</h2>${tabs}${body}`)}
function titleScreen(){openOv(`<h2>Constantine et le<br>Sanctuaire Vivant</h2><p>Le royaume de Verdélia vivait au rythme du soleil, du vent et des marées. Puis Mazoutor, le Troll du Pétrole, est remonté des profondeurs, et ses armées fossiles souillent les terres.</p>
 <div class="row">${hasSave?`<button data-a="start">Continuer (${RANKS[rank()]}, acte ${G.act})</button><button class="alt" data-a="newAsk">Nouvelle partie</button>`:`<button data-a="start">Commencer</button>`}</div>`,false)}
function intro(){G.intro=true;save();say(['Constantine… c\'est toi que j\'attendais. Je suis Mère Nature, l\'esprit de ce monde. Je vis dans l\'Arbre-Mère, au centre du Sanctuaire.',
 'La fumée de la Raffinerie Noire dérègle le climat, et il ne me reste qu\'une branche verte. Toi, tu sais tout faire en même temps : planter, réparer, défendre. Je te choisis comme Gardien.',
 'Pour commencer, entraîne-toi dans la Faille Noire, par le portail de la falaise. Défends la Graine-Lumière. Et souviens-toi : ici, les monstres ne meurent pas, ils sont purifiés.'],()=>ACT.bless())}
function morning(){
 const n=nightsSince(G.seen);if(n>0)processNights(Math.min(n,5),false);
 if(!blessK())dlgQ.push({t:'Un nouveau jour se lève sur Verdélia. Choisis ta Bénédiction du jour.',after:()=>ACT.bless()});
 if(ov.hidden)showDlg()}
function nightsSince(t){const day=x=>Math.floor((x-new Date(x).getTimezoneOffset()*60000-3*3600000)/86400000);return day(Date.now())-day(t)}
function simulateNight(k){simNight=1;nightFx=6;const pool=CAT.filter(c=>!c.minAct||G.act>=c.minAct);nightCat=k||pick(pool).k}
let nightFx=0,nightCat=null,millA=0,bend=0;
const CATFX={tempete:'Les arbres plient, les tuiles s\'envolent !',sable:'Le ciel devient orange, le sable recouvre les fleurs…',calme:'Plus un souffle : les moulins ralentissent…',inond:'L\'eau monte dans les champs !',feu:'Les flammes sautent d\'un toit à l\'autre !',seche:'La terre se craquelle, les cultures fanent…'};
function catPhase(){return nightFx>0&&nightFx<4.8?clamp((4.8-nightFx)/1.2,0,1):0}
function plotsOf(ids){return G.plots.map((p,i)=>p&&p.l>0&&ids.includes(p.id)?PLOTS[i]:null).filter(Boolean)}
function drawCatWorld(){const k=nightCat,a=catPhase();if(!a)return;
 if(k==='tempete'){for(let i=0;i<14;i++){const t=(tm*1.3+i*.37)%1,x=cam.x-20+t*(VW+40),y=cam.y+((i*53)%VH);X.save();X.translate(x,y);X.rotate(tm*8+i);px(-3,-2,6,4,i%2?'#b5523b':'#8c3b2a');X.restore()}}
 if(k==='sable')for(const q of plotsOf(['fleur'])){X.globalAlpha=.75*a;X.fillStyle='#e0b070';X.beginPath();X.ellipse(q.x,q.y-8,24,10,0,0,7);X.fill();X.globalAlpha=1}
 if(k==='inond')for(const q of plotsOf(['ble','coq','verger'])){X.globalAlpha=.6*a;X.fillStyle='#3a8ab0';X.beginPath();X.ellipse(q.x,q.y-4,28*a,Math.max(.5,10*a+Math.sin(tm*3)*1.5),0,0,7);X.fill();X.globalAlpha=.5*a;px(q.x-20*a,q.y-6+Math.sin(tm*4)*2,40*a,1,'#bfe8ff');X.globalAlpha=1}
 if(k==='feu'){const ps=plotsOf(['verger','taverne','chaum','pre']);const n=Math.min(ps.length,1+Math.floor(a*ps.length));for(let j=0;j<n;j++){const q=ps[j];for(let i=0;i<10;i++){const t=(tm*2+i*.13)%1;circ(q.x-14+i*3+Math.sin(tm*9+i)*2,q.y-22-t*22,(1-t)*4,t<.4?'#ffd166':t<.7?'#ff8a3d':'#555',.85*(1-t))}}}
 if(k==='seche')for(const q of plotsOf(['ble','verger','serre'])){X.globalAlpha=.6*a;px(q.x-22,q.y-16,44,18,'#b08a50');X.globalAlpha=1;X.strokeStyle='#5a3a1a';X.lineWidth=1;X.beginPath();X.moveTo(q.x-16,q.y-10);X.lineTo(q.x-6,q.y-4);X.lineTo(q.x+2,q.y-12);X.lineTo(q.x+14,q.y-6);X.stroke()}}
function drawCatScreen(){const k=nightCat,a=catPhase();if(!a)return;
 if(k==='tempete'){X.strokeStyle='#bcd6ff';X.globalAlpha=.5;X.lineWidth=1;X.beginPath();for(let i=0;i<60;i++){const x=(i*37+tm*260)%(VW+60)-30,y=(i*71+tm*420)%VH;X.moveTo(x,y);X.lineTo(x-8,y+12)}X.stroke();X.globalAlpha=1}
 if(k==='sable'){X.globalAlpha=.35*a;px(0,0,VW,VH,'#e08a3a');X.globalAlpha=1;for(let i=0;i<50;i++){const x=(i*41+tm*200)%VW,y=(i*29)%VH+Math.sin(tm*3+i)*4;px(x,y,2,1,'#f4d090')}}
 if(k==='seche'){X.globalAlpha=.25*a;px(0,0,VW,VH,'#e0c060');X.globalAlpha=1}
 if(k==='calme'){X.globalAlpha=.15*a;px(0,0,VW,VH,'#9090a0');X.globalAlpha=1}
 const c=CAT.find(c=>c.k===k);if(c){txt(c.n,VW/2,36,'#ff9b7b','center',9);txt(CATFX[k],VW/2,52,'#ffe08a','center',6)}}
function processNights(n,demo,catK){
 const freq=[1,.9,.5,.33,.2,.2][Math.min(G.act,5)],sev=[1,1,2,3,4,4][Math.min(G.act,5)];let out=[];
 for(let k=0;k<n;k++){
  if(G.hab.includes('blandine'))G.res.g+=1;
  if(Math.random()>freq&&!demo){out.push('<p>Nuit calme sur le Sanctuaire.</p>');continue}
  const pool=CAT.filter(c=>!c.minAct||G.act>=c.minAct),cats=catK?[CAT.find(c=>c.k===catK)]:G.act>=5?[pick(pool),pick(pool)]:[pick(pool)];
  for(const c of cats){const targets=G.plots.map((p,i)=>({p,i})).filter(o=>o.p&&!o.p.broken&&o.p.l>0&&c.hit.includes(o.p.id));
   if(!targets.length){out.push(`<p><b>${c.n}</b> : rien de touché cette fois.</p>`);continue}
   if(c.par()||Math.random()<.12*sk('veil')){G.st.parried++;const r=10+5*G.act;G.res.s+=r;out.push(`<p><b>${c.n}</b> parée grâce à ${c.pn} ! Récompense : ${r} sève.</p>`);continue}
   let hits=Math.max(1,sev-(G.def.mousse?1:0));let names=[];
   for(let h=0;h<hits&&targets.length;h++){if(Math.random()<.1*sk('bat'))continue;const o=targets.splice(Math.random()*targets.length|0,1)[0];o.p.broken=true;names.push(BL[o.p.id].n)}
   out.push(`<p><b>${c.n}</b> : ${names.length?names.join(', ')+' abîmé(s)':'les bâtiments ont tenu bon'}.</p><div class="grim">${c.les} Parade : ${c.pn}.</div>`)}}
 save();renderHud();
 dlgQ.push({after:()=>{simNight=0},t:`§${G.hab.includes('blandine')?'Bulletin de Blandine l\'Hirondelle':'Bilan de la nuit'}|${n>1?n+' nuits sont passées. ':''}${out.join('')}${G.plots.some(p=>p&&p.broken)?'<p>Clique sur un bâtiment abîmé pour le réparer.</p>':''}`});
 if(ov.hidden)showDlg()}

/* ================= SANCTUAIRE ================= */
let scene='sanct',P={x:PLAZA.x,y:PLAZA.y+52,face:1,walk:0},walkTo=null,parts=[],texts=[],tm=0,cam={x:0,y:0},NPC=[];
const toWorld=p=>({x:p.x+cam.x,y:p.y+cam.y});
function pArea(i){const a=PLOTS[i],p=G.plots[i];return{x0:a.x-26,x1:a.x+26,y0:a.y-(p?58:30),y1:a.y+6}}
function hitSanct(p){
 for(let i=0;i<PLOTS.length;i++){const b=pArea(i);if(p.x>b.x0&&p.x<b.x1&&p.y>b.y0&&p.y<b.y1)return{t:'plot',i}}
 if(Math.abs(p.x-FORGE.x)<24&&p.y>FORGE.y-44&&p.y<FORGE.y+6)return{t:'forge'};
 if(Math.abs(p.x-HALL.x)<24&&p.y>HALL.y-48&&p.y<HALL.y+6)return{t:'hall'};
 if(hyp(p.x-PLAZA.x,(p.y-PLAZA.y+24)*.8)<30)return{t:'tree'};
 if(hyp(p.x-PORTAL.x,p.y-PORTAL.y+8)<20)return{t:'portal'};return null}
function openTarget(t){walkTo=null;if(t.t==='plot')plotPanel(t.i);else if(t.t==='forge')forgePanel();else if(t.t==='hall')ACT.gal('ach');else if(t.t==='tree')treePanel();else ACT.portal()}
function nearSanct(){let best=null,bd=30;PLOTS.forEach((a,i)=>{const d=hyp(P.x-a.x,P.y-a.y-10);if(d<bd){bd=d;best={t:'plot',i}}});
 if(hyp(P.x-FORGE.x,P.y-FORGE.y-10)<bd){bd=hyp(P.x-FORGE.x,P.y-FORGE.y-10);best={t:'forge'}}
 if(hyp(P.x-HALL.x,P.y-HALL.y-10)<bd){bd=hyp(P.x-HALL.x,P.y-HALL.y-10);best={t:'hall'}}
 if(hyp(P.x-PLAZA.x,P.y-PLAZA.y)<44)best={t:'tree'};if(hyp(P.x-PORTAL.x,P.y-PORTAL.y)<30)best={t:'portal'};return best}
function interact(){const n=nearSanct();if(n)openTarget(n)}
function blockedS(x,y){
 if(x<6||x>WW-6||y>WH-4)return true;
 if(y<CLIFF+6&&Math.abs(x-PORTAL.x)>12)return true;if(y<PORTAL.y+2)return true;
 if(hyp((x-PLAZA.x)/18,(y-PLAZA.y+2)/9)<1)return true;
 if(Math.abs(x-RIVX(y))<11&&y<310||hyp((x-POND.x)/62,(y-POND.y)/34)<1)return true;
 if(Math.abs(x-FORGE.x)<20&&y>FORGE.y-14&&y<FORGE.y+2)return true;
 if(Math.abs(x-HALL.x)<20&&y>HALL.y-14&&y<HALL.y+2)return true;
 for(let i=0;i<PLOTS.length;i++){const a=PLOTS[i];if(G.plots[i]&&Math.abs(x-a.x)<22&&y>a.y-14&&y<a.y+2)return true}
 return false}
let prodAcc=0;
const HARV={ble:{s:4,f:0,c:'#ffd166',n:'épis'},verger:{s:2,f:1,c:'#f4f8ff',n:'pommes'},lavande:{s:2,f:1,c:'#b98be8',n:'lavande'}};
const ripe=p=>p.l>0&&!p.broken&&!p.end&&Date.now()-(p.hv||0)>90000;
function harvest(i){const p=G.plots[i],h=HARV[p.id],a=PLOTS[i];if(!ripe(p))return;p.hv=Date.now();const m=lvM(p.l);const sv=Math.round(h.s*m),fr=Math.round(h.f*m);G.res.s+=sv;G.fr=(G.fr||0)+fr;
 for(let k=0;k<12;k++)parts.push({x:a.x+rnd(-18,18),y:a.y-14,vx:rnd(-20,20),vy:rnd(-60,-20),t:.8,c:h.c});texts.push({x:a.x,y:a.y-40,s:'Récolte : +'+sv+' sève'+(fr?' +'+fr+' 🍯':''),c:'#b6f09c',t:1.4,w:1});save();renderHud()}
let fish=null;
function fishClick(i){const a=PLOTS[i];if(!fish){fish={i,t:rnd(1.5,4),bite:0};texts.push({x:a.x,y:a.y-40,s:'Ligne lancée… attends que le bouchon plonge',c:'#9be7ff',t:1.6,w:1});return}
 if(fish.bite>0){const rare=Math.random()<.12;G.fr=(G.fr||0)+2+(p=>p?p.l:0)(G.plots[i]);if(rare)G.res.e+=2;for(let k=0;k<10;k++)parts.push({x:a.x+6,y:a.y-8,vx:rnd(-30,30),vy:rnd(-70,-30),t:.7,c:'#9be7ff'});texts.push({x:a.x,y:a.y-40,s:rare?'Poisson rare ! +2 éclats':'Un poisson ! +'+(2+G.plots[i].l)+' 🍯',c:'#ffd166',t:1.5,w:1});fish=null;save();renderHud()}
 else{texts.push({x:a.x,y:a.y-40,s:'Trop tôt ! Le poisson s\'enfuit',c:'#ff9b7b',t:1.3,w:1});fish=null}}
function updFish(dt){if(!fish)return;if(hyp(P.x-PLOTS[fish.i].x,P.y-PLOTS[fish.i].y)>80){fish=null;return}if(fish.bite>0){fish.bite-=dt;if(fish.bite<=0){texts.push({x:PLOTS[fish.i].x,y:PLOTS[fish.i].y-40,s:'Raté… relance la ligne',c:'#bcd6a8',t:1.2,w:1});fish=null}}else{fish.t-=dt;if(fish.t<=0)fish.bite=.7}}
function homeOf(k){if(k==='aurelien')return FORGE;if(k==='blandine')return{x:PLAZA.x+14,y:PLAZA.y-8};const id=Object.keys(BL).find(id=>BL[id].art===k||BL[id].hab===k);if(!id)return null;const i=G.plots.findIndex(p=>p&&p.id===id&&p.l>0);return i>=0?PLOTS[i]:null}
function talkBubble(){let best=null,bd=22;for(const n of NPC){const d=hyp(P.x-n.x,P.y-n.y);if(d<bd&&(HLINE[n.k]||ART[n.k])){bd=d;best=n}}if(!best)return;
 const L=HLINE[best.k]||ART[best.k].l,nm=HAB[best.k]?HAB[best.k].n.split(',')[0]:ART[best.k].n+' · '+ART[best.k].m,line=L[Math.floor(Date.now()/6000)%L.length];
 X.font='5px "Press Start 2P",monospace';const w=Math.max(X.measureText(line).width,X.measureText(nm).width)+10,x=Math.round(clamp(best.x-w/2,cam.x+2,cam.x+VW-w-2)),y=Math.round(best.y-34);
 px(x,y,w,20,'#fff8e8');px(x,y,w,1,'#000');px(x,y+19,w,1,'#000');px(x,y,1,20,'#000');px(x+w-1,y,1,20,'#000');px(best.x-2,y+20,4,3,'#fff8e8');
 X.fillStyle='#8a3b2a';X.textAlign='left';X.textBaseline='top';X.fillText(nm,x+5,y+3);X.fillStyle='#1a1222';X.fillText(line,x+5,y+11)}
function updSanct(dt){
 finishBuilds();updFish(dt);for(const p of G.plots)if(p&&p.hmT>0)p.hmT-=dt;
 {let fr=0;for(const p of G.plots)if(p&&p.l>0&&!p.broken&&BL[p.id].fr)fr+=BL[p.id].fr*lvM(p.l);if(fr){const o=Math.floor(G.fr||0);G.fr=(G.fr||0)+fr*dt/60;if(Math.floor(G.fr)>o)renderHud()}}
 if(nightFx>0){nightFx-=dt;if(nightFx<=0)processNights(1,true,nightCat);}
 {const a=catPhase();millA+=dt*(nightCat==='calme'&&a?1-a*.95:nightCat==='tempete'&&a?2.5:1);bend=nightCat==='tempete'?a*(3+Math.sin(tm*6)*2):0}
 let v=moveVec();if(v)walkTo=null;
 if(!v&&walkTo){const dx=walkTo.x-P.x,dy=walkTo.y-P.y,l=hyp(dx,dy);if(l>2)v={x:dx/l,y:dy/l};else walkTo=null}
 if(v){const sp=85,nx=P.x+v.x*sp*dt,ny=P.y+v.y*sp*dt;let mv=false;if(!blockedS(nx,P.y)){P.x=nx;mv=true}if(!blockedS(P.x,ny)){P.y=ny;mv=true}if(!mv)walkTo=null;if(v.x)P.face=v.x;P.walk+=dt}
 cam.x=clamp(P.x-VW/2,0,WW-VW);cam.y=clamp(P.y-VH*.62,-24,WH-VH);
 // production en temps réel
 const g=gauges();prodAcc+=g.rate*dt/60;if(prodAcc>=1){const n=Math.floor(prodAcc);prodAcc-=n;G.res.s+=n;G.prod=Date.now();const b=G.plots.map((p,i)=>p&&!p.broken&&p.l>0?i:-1).filter(i=>i>=0);if(b.length){const a=PLOTS[pick(b)];texts.push({x:a.x,y:a.y-40,s:'+'+n+' sève',c:'#9be15d',t:1.6,w:1})}renderHud();save()}
 // habitants qui se promènent
 const arts=['aurelien',...Object.values(BL).filter(b=>b.art&&G.plots.some(p=>p&&p.l>0&&BL[p.id]===b)).map(b=>b.art)];
 const want=[...G.comp.map(k=>({k,img:CSPR[k]})),...G.hab.map(k=>({k,img:HSPR[k]})),...arts.map(k=>({k,img:ASPR[k]})),...Array(Math.min(6,count('chaum')*2+(count('taverne')?2:0))).fill(0).map((_,i)=>({k:'v'+i,img:VILL[i%6]}))];
 if(NPC.length!==want.length)NPC=want.map((o,i)=>NPC.find(n=>n.k===o.k)||{k:o.k,img:o.img,x:PLAZA.x+rnd(-50,50),y:PLAZA.y+rnd(28,44),tx:0,ty:0,w:0,walk:0});
 for(const n of NPC){n.w-=dt;const near=hyp(P.x-n.x,P.y-n.y)<22;if(near&&(HLINE[n.k]||ART[n.k])){n.tx=n.x;n.ty=n.y;n.face=P.x<n.x;continue}if(n.w<=0){const home=homeOf(n.k);const a=home&&Math.random()<.75?home:pick([...PLOTS.filter((_,i)=>!fogged(i)),FORGE,{x:PLAZA.x,y:PLAZA.y+30}]);n.tx=a.x+rnd(-20,20);n.ty=a.y+rnd(10,22);n.w=rnd(4,9)}
  const dx=n.tx-n.x,dy=n.ty-n.y,l=hyp(dx,dy);if(l>2){const nx=n.x+dx/l*26*dt,ny=n.y+dy/l*26*dt;if(!blockedS(nx,ny)){n.x=nx;n.y=ny;n.walk+=dt}else n.w=0}}
}
function bld(x,y,w,h,wall,side,roof,roofD,rh=12,win=2,lit=false){
 X.fillStyle='#00000030';X.beginPath();X.ellipse(x+5,y,w/2+6,5,0,0,7);X.fill();
 px(x-w/2,y-h,w,h,wall);px(x+w/2-4,y-h,4,h,side);px(x-w/2,y-2,w,2,side);
 X.fillStyle=roof;X.beginPath();X.moveTo(x-w/2-3,y-h+2);X.lineTo(x+w/2+3,y-h+2);X.lineTo(x+w/2-1,y-h-rh);X.lineTo(x-w/2+1,y-h-rh);X.fill();
 px(x-w/2-3,y-h+1,w+6,2,roofD);px(x-w/2+1,y-h-rh,w-2,1,'#ffffff40');
 for(let k=0;k<win;k++){const wx=x-w/2+5+k*((w-14)/Math.max(1,win-1));px(wx,y-h+5,4,4,lit?'#ffe08a':'#3b4a6b');lights.push([wx+2,y-h+7])}
 px(x-3,y-9,6,9,'#5a3a22');px(x+1,y-5,1,1,'#ffd166')}
let lights=[];
function drawPlot(i){
 const p=G.plots[i],a=PLOTS[i],x=a.x,y=a.y;
 if(!p){px(x-22,y-14,44,16,'#a8835a');px(x-22,y-14,44,2,'#8a6a46');for(const[sx,sy]of[[-22,-15],[19,-15],[-22,0],[19,0]])px(x+sx,y+sy-4,3,6,'#6b4a2a');
  X.strokeStyle='#e8d6a8';X.lineWidth=1;X.strokeRect(x-21.5,y-17.5,43,17);px(x-1,y-24,2,12,'#6b4a2a');px(x-8,y-31,16,9,'#c8a46a');const b=Math.round(Math.sin(tm*3+i)*1.5);px(x-1,y-29+b,2,6,'#3f8a35');px(x-3,y-27+b,6,2,'#3f8a35');return}
 if(p.l===0){px(x-22,y-14,44,16,'#a8835a');for(const sx of[-18,-6,6,16]){px(x+sx,y-34,2,34,'#8a6a46')}for(const sy of[-30,-18,-6])px(x-20,y+sy,40,2,'#a07a4a');px(x-10,y-12,20,10,'#cbbd9f');drawSite(p,x,y);return}
 const l=Math.min(3,p.l),lit=isNight(),id=p.id;
 if(id==='ble'){px(x-22,y-16,44,18,'#7a5a3a');for(let r=0;r<3+l;r++)for(let k=0;k<9;k++){const sx=x-20+k*5,sy=y-14+r*4,sw=Math.round(Math.sin(tm*2+k*.6+r));px(sx+sw,sy-3,1,4,'#e8c040');px(sx+sw,sy-4,2,2,'#ffd166')}}
 else if(id==='fleur'){px(x-22,y-12,44,14,'#4e8a3a');for(let k=0;k<3+l;k++){const fx=x-18+k*(36/(2+l)),fy=y-6-(k%2)*4;px(fx,fy-10,1,10,'#2f6b2a');X.save();X.translate(fx,fy-12);X.rotate(Math.sin(tm+k)*.1);px(-4,-4,8,8,'#ffd166');px(-3,-3,6,6,'#3d6fd6');px(-3,-1,6,1,'#9cc3ff');X.restore()}}
 else if(id==='chaum')bld(x,y,26+l*4,16+l*2,'#e8d8b8','#c8b898','#c8a040','#a07a28',10,1,lit);
 else if(id==='moulin'){bld(x,y,22+l*2,28+l*3,'#efe4cc','#cbbd9f','#b5523b','#8c3b2a',10,1,lit);const cy=y-28-l*3-8,L=14+l*3;X.save();X.translate(x,cy);if(!p.broken)X.rotate(millA*(1+l*.3));for(let k=0;k<4;k++){X.rotate(Math.PI/2);px(-1,0,2,L,'#6b4a2a');px(1,5,5,L-5,k%2?'#f4ecd8':'#7bd65a')}X.restore();px(x-2,cy-2,4,4,'#6b4a2a');if(!p.broken&&Math.sin(tm*1.3+i)>.8)txt('♪',x+12,cy-14+Math.sin(tm*3)*2,'#fff','left',6)}
 else if(id==='coq'){X.fillStyle='#00000030';X.beginPath();X.ellipse(x+4,y,26,6,0,0,7);X.fill();X.fillStyle='#8a7a68';X.beginPath();X.ellipse(x,y-8,24,16+l*2,0,Math.PI,0);X.fill();px(x-24,y-8,48,8,'#7d6e5d');X.fillStyle='#1a1222';X.beginPath();X.ellipse(x,y-4,8,9,0,Math.PI,0);X.fill();px(x-8,y-4,16,4,'#1a1222');for(let k=0;k<l*2;k++){const g=.5+.5*Math.sin(tm*3+k);circ(x-16+k*6,y-14-(k%2)*6,2,'#e8f0ff',.6+.4*g)}lights.push([x,y-6])}
 else if(id==='verger'){for(let k=0;k<2+l;k++){const tx=x-16+k*(32/(1+l)),ty=y-2-(k%2)*6;px(tx-1,ty-10,3,10,'#6b4a2a');circ(tx,ty-14,7,'#3f8a35');circ(tx,ty-14,2,'#f4f8ff');circ(tx+3,ty-11,1.5,'#f4f8ff')}}
 else if(id==='chaudron'){bld(x+10,y,20,12,'#d8b98a','#b89a6c','#5a7a3a','#3f5a28',6,0,lit);px(x-18,y-2,16,3,'#ff7a3d');X.fillStyle='#2a2a30';X.beginPath();X.ellipse(x-10,y-8,10+l,7,0,0,7);X.fill();X.fillStyle='#7bd65a';X.beginPath();X.ellipse(x-10,y-12,8+l,3,0,0,7);X.fill();for(let k=0;k<3;k++){const t=(tm*.8+k/3)%1;circ(x-12+k*3,y-14-t*12,1.5+t*2,'#b6f09c',1-t)}lights.push([x-10,y-4])}
 else if(id==='pre'){X.strokeStyle='#c8a46a';X.strokeRect(x-22.5,y-18.5,45,19);for(let k=0;k<1+l;k++){const sx=x-14+k*10+Math.sin(tm*.5+k)*3,sy=y-8-(k%2)*5;px(sx-3,sy-2,7,4,'#fff');px(sx+3,sy-3,2,2,'#333');px(sx-2,sy+2,1,2,'#333');px(sx+2,sy+2,1,2,'#333')}}
 else if(id==='terrain'){px(x-22,y-14,44,16,'#4e9a3a');X.strokeStyle='#fff';X.strokeRect(x-20.5,y-12.5,41,13);px(x-20,y-10,1,8,'#fff');px(x+18,y-10,3,8,'#ddd');for(let k=0;k<l;k++){px(x-8+k*6,y-16,2,10,'#c8a040');px(x-9+k*6,y-14,4,2,'#c8a040')}const bx=x+Math.sin(tm*2)*14;circ(bx,y-6,2,'#fff')}
 else if(id==='taverne'){bld(x,y,34+l*3,22+l*2,'#d8b98a','#b89a6c','#8c3b2a','#6a2a1e',12,2,lit);px(x+14,y-20,8,6,'#6b4a2a');px(x+16,y-19,4,4,'#ffd166')}
 else if(id==='serre'){bld(x,y,40,16+l*2,'#cfe8f0','#a7c7d4','#9cc3ff','#7aa3df',10,3,lit);for(let k=0;k<4;k++)px(x-16+k*9,y-10,4,6,'#3f8a35');px(x-12,y-2,24,2,'#ff7a3d')}
 else if(id==='roue'){bld(x,y,30,20+l*2,'#5ad1e6','#3aa8bd','#2f4fa8','#1f3577',10,2,lit);const wx=x+21,wy=y-9;X.save();X.translate(wx,wy);if(!p.broken)X.rotate(tm*1.5);for(let k=0;k<6;k++){X.rotate(Math.PI/3);px(-1,0,2,9+l,'#6b4a2a');px(-3,7+l,6,3,'#6b4a2a')}X.restore()}
 else if(id==='kiosque'){X.fillStyle='#00000030';X.beginPath();X.ellipse(x+4,y,22,5,0,0,7);X.fill();px(x-18,y-4,36,4,'#e8d8b8');for(const sx of[-16,-6,4,14])px(x+sx,y-22,2,18,'#fff');X.fillStyle='#ff3d8b';X.beginPath();X.moveTo(x-22,y-22);X.lineTo(x,y-36-l*2);X.lineTo(x+22,y-22);X.fill();if(Math.sin(tm*2)>0)txt('♪',x-3,y-46-Math.sin(tm*4)*3,'#ffd166','left',6);lights.push([x,y-12])}
 else if(id==='lavande'){px(x-24,y-16,48,18,'#6a4a3a');for(let r=0;r<4;r++)for(let k=0;k<8+l;k++){const sx=x-22+k*(44/(7+l)),sy=y-13+r*4,sw=Math.round(Math.sin(tm*2+k+r));px(sx+sw,sy-3,1,3,'#3f8a35');px(sx+sw-1,sy-5,3,3,r%2?'#9b6bd6':'#b98be8')}if(Math.sin(tm*3+i)>.3)px(x-10+Math.sin(tm*4)*12,y-24+Math.cos(tm*5)*3,2,2,'#ffd166')}
 else if(id==='ruche'){px(x-22,y-6,44,8,'#4e8a3a');for(let k=0;k<1+Math.min(l,3);k++){const hx=x-16+k*11;px(hx-4,y-14,9,10,'#e8b040');px(hx-4,y-11,9,1,'#a07a28');px(hx-4,y-8,9,1,'#a07a28');px(hx-5,y-16,11,2,'#8a5a2a');px(hx,y-6,2,2,'#2a1a0a')}for(let k=0;k<3;k++)px(x-10+Math.sin(tm*5+k*2)*16,y-22+Math.cos(tm*6+k)*5,2,2,'#ffd166')}
 else if(id==='boul'){bld(x,y,32+l*2,20+l*2,'#f4e0b0','#d8c08a','#b5523b','#8c3b2a',10,2,lit);px(x-6,y-6,12,4,'#c8843a');circ(x,y-8,3,'#e8b060');const t=(tm*.6)%1;circ(x+10,y-34-l*2-t*10,2+t*2,'#ddd',.5*(1-t))}
 else if(id==='grenier'){bld(x,y,30,24+l*2,'#c8843a','#a0642a','#6b4a2a','#4a3020',12,0,lit);px(x-5,y-18,10,8,'#4a3020');px(x-4,y-17,8,1,'#e8c040')}
 else if(id==='atelier'){bld(x,y,32,20+l*2,'#d8dce8','#b0b4c4','#3d6fd6','#2a4fa8',10,2,lit);for(let k=0;k<3;k++)px(x-12+k*12,y-30-l*2-((tm*20+k*7)%6),2,2,'#7fe9ff')}
 else if(id==='farine'){bld(x,y,24,26+l*2,'#e8dcc4','#c8bc9f','#8a5a2a','#6a4a1a',10,1,lit);const cy=y-26-l*2-6;X.save();X.translate(x,cy);if(!p.broken)X.rotate(tm*.8);for(let k=0;k<4;k++){X.rotate(Math.PI/2);px(-1,0,2,13,'#6b4a2a');px(1,4,4,8,'#f4e0b0')}X.restore()}
 else if(id==='fleuri'){bld(x,y,30,18+l*2,'#ffe0f0','#e8b8d0','#c06bff','#8a4ad6',10,2,lit);for(let k=0;k<5;k++)circ(x-14+k*7,y-2,2,['#ff9ec4','#ffd166','#c06bff','#7fe9ff','#ff8a3d'][k])}
 else if(id==='peintre'){bld(x,y,28,20+l*2,'#fff6e0','#d8ccb0','#ff8a3d','#c8642a',10,1,lit);px(x+14,y-16,10,12,'#fff');px(x+15,y-15,3,3,'#ff3d8b');px(x+19,y-13,3,4,'#3d6fd6');px(x+16,y-10,5,3,'#7bd65a');px(x+18,y-4,2,6,'#6b4a2a')}
 else if(id==='ponton'){X.fillStyle='#3a8ab0';X.beginPath();X.ellipse(x,y-6,24,10,0,0,7);X.fill();X.fillStyle='#5ad1e6';X.beginPath();X.ellipse(x-2,y-8,18,6,0,0,7);X.fill();px(x-24,y-8,22,4,'#8a6a46');for(const sx of[-22,-14,-6])px(x+sx,y-4,2,5,'#6b4a2a');px(x-6,y-20,1,12,'#6b4a2a');X.strokeStyle='#ddd';X.lineWidth=.5;X.beginPath();X.moveTo(x-6,y-20);X.lineTo(x+8,y-8+Math.sin(tm*3)*1.5);X.stroke();px(x+7,y-9+Math.sin(tm*3)*1.5,3,3,'#ff3d3d')}
 else if(id==='reserve'){X.fillStyle='#6a8aa8';X.beginPath();X.ellipse(x,y-4,16,6,0,0,7);X.fill();px(x-16,y-26-l*2,32,22+l*2,'#8aa8c8');px(x-16,y-26-l*2,32,3,'#5a7a98');for(let k=0;k<3;k++)px(x-16,y-20+k*7,32,1,'#5a7a98');px(x-6,y-12,12,6,'#5ad1e6')}
 else if(id==='poste'){px(x-1,y-40-l*3,3,40+l*3,'#6b6b7a');px(x-10,y-34-l*3,22,2,'#6b6b7a');for(const sx of[-10,10]){X.strokeStyle='#ffd166';X.lineWidth=.6;X.beginPath();X.moveTo(x+sx,y-33-l*3);X.quadraticCurveTo(x+sx*2.5,y-20,x+sx*3.5,y-30);X.stroke()}bld(x,y,22,12,'#d8dce8','#b0b4c4','#ff3d8b','#c02a6a',6,1,lit);if(Math.sin(tm*6)>0)px(x-1,y-44-l*3,3,3,'#ff3d8b')}
 if(p.broken){X.globalAlpha=.6;px(x-22,y-30,44,30,'#2a2020');X.globalAlpha=1;txt('!',x-3,y-44+Math.sin(tm*5)*2,'#ff7b7b','left',8)}
 for(let k=0;k<5;k++)px(x-12+k*5,y+5,3,2,k<p.l?'#ffd166':'#3a3a45');
 if(['chaum','taverne','boul','grenier','atelier'].includes(id)&&!p.broken)for(let k=0;k<3;k++){const t=(tm*.45+k/3+i*.17)%1;circ(x+9+Math.sin(t*6+i)*3,y-34-l*2-t*20,1.5+t*3.5,'#e8e8e8',.45*(1-t))}
 if(HARV[p.id]&&ripe(p)){const b=Math.round(Math.sin(tm*5+i)*2);circ(x,y-34+b,6,'#ffd166',.3);px(x-1,y-38+b,2,8,'#fff6b0');px(x-4,y-35+b,8,2,'#fff6b0');px(x-1,y-35+b,2,2,'#ffd166')}
 if(fish&&fish.i===i){const by=fish.bite>0?y-6:y-9+Math.sin(tm*3)*1.5;px(x+7,by,3,3,'#ff3d3d');if(fish.bite>0){circ(x+8,y-6,6+Math.sin(tm*20)*2,'#fff',.4);txt('CLIQUE !',x+8,y-30,'#ffd166','center',6)}}
 if(p.end){for(const sx of[-24,22])px(x+sx,y-40,2,40,'#8a6a46');px(x-24,y-40,48,2,'#8a6a46');drawSite(p,x,y)}
}
function drawSite(p,x,y){const left=p.end-Date.now(),v=1-left/p.dur;bar(x-18,y-50,36,3,v,'#ffd166');txt(fmtT(left),x,y-60,'#fff','center',5);
 const hx=x+14,hy=y-20,a=p.hmT>0?-1.2:Math.sin(tm*6)*.3;X.save();X.translate(hx,hy);X.rotate(a);px(-1,-10,2,10,'#6b4a2a');px(-4,-13,8,4,'#888');X.restore()}
function drawForge(){const x=FORGE.x,y=FORGE.y;bld(x,y,32,20,'#8a7a68','#6a5c4c','#4a3f36','#2a2220',10,1,true);px(x+6,y-36,7,14,'#4a3f36');
 for(let k=0;k<2;k++){const t=(tm*.7+k/2)%1;circ(x+9+Math.sin(t*5)*2,y-38-t*14,2+t*3,'#bbb',.6*(1-t))}px(x-14,y-6,8,4,'#ff7a3d');px(x-16,y-4,12,3,'#555');lights.push([x-10,y-6])}
function drawHall(){const x=HALL.x,y=HALL.y;bld(x,y,34,26,'#e8dcc4','#c8bc9f','#c8a040','#a07a28',12,2,isNight());px(x-12,y-26,2,24,'#fff');px(x+10,y-26,2,24,'#fff');const b=Math.round(Math.sin(tm*2)*1.5);px(x-3,y-48+b,7,7,'#ffd166');px(x-1,y-41+b,3,3,'#c8a040');px(x-4,y-50+b,9,2,'#ffd166')}
function drawMotherTree(){const s=stage(),x=PLAZA.x,y=PLAZA.y;
 X.fillStyle='#00000030';X.beginPath();X.ellipse(x+4,y+4,22,7,0,0,7);X.fill();
 X.fillStyle='#5a3a22';X.beginPath();X.ellipse(x,y+2,16,7,0,0,7);X.fill();
 const th=[8,16,26,36,38,40][s],tw=[22,6,9,12,13,14][s];
 px(x-tw/2,y-th,tw,th+2,'#6b4a2a');px(x+tw/2-3,y-th,3,th+2,'#523620');
 if(s===0){X.fillStyle='#8a6a46';X.beginPath();X.ellipse(x,y-8,11,4,0,0,7);X.fill();px(x+3,y-20,2,12,'#3f8a35');circ(x+7,y-20,3,'#5ac94a');circ(x+1,y-17,2.5,'#5ac94a')}
 else{const R=[0,8,14,22,24,26][s];circ(x,y-th-R*.6,R,'#2f6b2a');circ(x-R*.7,y-th-R*.2,R*.65,'#2f6b2a');circ(x+R*.7,y-th-R*.2,R*.65,'#2f6b2a');circ(x-R*.2,y-th-R*.9,R*.6,'#3f8a35');
  if(s>=4)for(let k=0;k<(s===5?28:10);k++){const a=k*2.4,r=R*(.3+.6*((k*37)%10)/10);circ(x+Math.cos(a)*r,y-th-R*.5+Math.sin(a)*r*.7,s===5?2:1.2,'#ff9ec4')}
  if(s===5)circ(x,y-th-R*.5,R+6,'#fff6b0',.12+.05*Math.sin(tm*2))}
 // visage de Mère Nature dans le tronc
 if(s>0){const ey=Math.round(y-th*.55),bl=(tm%4.5)<.15,gap=tw>=9?3:2;
  px(x-gap-3,ey-1,4,4,'#4a3018');px(x+gap-1,ey-1,4,4,'#4a3018');
  for(const ex of[x-gap-2,x+gap]){if(bl)px(ex,ey+1,2,1,'#1a0a00');else{px(ex,ey,2,2,'#f4ffe8');px(ex+(P.x>x?1:0),ey,1,2,'#2f8a3a');px(ex,ey,1,1,'#fff')}}
  px(x-gap-3,ey-2,4,1,'#2a1a0a');px(x+gap-1,ey-2,4,1,'#2a1a0a');
  px(x-gap-3,ey+4,2,1,'#ff9ec4');px(x+gap+1,ey+4,2,1,'#ff9ec4');
  px(x-2,ey+5,5,1,'#2a1a0a');px(x-3,ey+4,1,1,'#2a1a0a');px(x+3,ey+4,1,1,'#2a1a0a');
  circ(x,y-th-4,3+Math.sin(tm*2),'#fff6b0',.15);
  for(let k=0;k<4;k++){const t=(tm*.3+k/4)%1;circ(x-12+k*8+Math.sin(tm+k)*3,y-th-6-t*24,1.2,'#b6f09c',.7*(1-t))}}
 lights.push([x,y-th]);
}
function drawDefs(){
 if(G.def.haie)for(let x=20;x<WW-80;x+=12)circ(x,WH-6,6,'#2f6b2a');
 if(G.def.saule)for(const y of[150,210,270]){const x=RIVX(y)-22;px(x-1,y-14,3,14,'#6b4a2a');for(let k=0;k<5;k++)px(x-6+k*3,y-22,1,12+Math.sin(tm+k)*2,'#7bd65a')}
 if(G.def.parefeu)for(const[x,y]of[[24,180],[24,280],[140,120]]){px(x-1,y-10,3,10,'#6b4a2a');circ(x,y-14,7,'#c85a3a')}
 if(G.def.mousse){X.strokeStyle='#4e8a3a';X.lineWidth=3;X.beginPath();X.ellipse(PLAZA.x,PLAZA.y,64,40,0,.2,Math.PI-.2);X.stroke()}}
function drawTreeDeco(t){const x=t.x,y=t.y,s=t.s;X.fillStyle='#00000030';X.beginPath();X.ellipse(x+3,y,8*s,3,0,0,7);X.fill();px(x-2,y-10*s,4,10*s,'#5a3a22');circ(x+bend,y-14*s,9*s,'#2f6b2a');circ(x-3*s+bend*1.3,y-17*s,5*s,'#3f8a35')}
function drawSanct(){
 lights=[];const night=isNight();
 const fy=Math.round(-cam.y*.35-10);X.drawImage(far,-Math.round(cam.x*.4),fy);px(0,fy+89,VW,Math.max(0,VH-fy-89),'#5f8f6a');
 for(let k=0;k<3;k++){const cx=((tm*4+k*160)%(VW+80))-40;X.fillStyle='#ffffffcc';X.beginPath();X.ellipse(cx,fy+14+k*10,14,4,0,0,7);X.ellipse(cx+8,fy+11+k*10,8,4,0,0,7);X.fill()}
 X.save();X.translate(-Math.round(cam.x),-Math.round(cam.y));
 X.drawImage(bgV,0,0);
 const s=Math.sin(tm*2);for(let k=0;k<5;k++){X.fillStyle=k%2?'#3a2a4a':'#6a3a8a';X.globalAlpha=.8;X.beginPath();X.ellipse(PORTAL.x,PORTAL.y-4,Math.max(1,10-k*1.8+s),Math.max(1,16-k*2.8+s),0,0,7);X.fill()}X.globalAlpha=1;
 drawDefs();
 const list=[];PLOTS.forEach((a,i)=>list.push({y:a.y,f:()=>drawPlot(i)}));
 list.push({y:FORGE.y,f:drawForge});list.push({y:HALL.y,f:drawHall});
 for(const t of TREES)list.push({y:t.y,f:()=>drawTreeDeco(t)});
 list.push({y:PLAZA.y+4,f:drawMotherTree});
 for(const n of NPC)list.push({y:n.y,f:()=>{const st=COMP[n.k]?cst(n.k):0;if(st>=2)circ(n.x,n.y-3,8,'#ffd166',.2+.1*Math.sin(tm*4));draw(n.img,n.x,n.y-3-st+(Math.floor(n.walk*6)%2?-1:0),1+.25*st,n.tx<n.x)}});
 list.push({y:P.y+6,f:()=>{if(rank()===3)circ(P.x,P.y,10,'#7bd65a',.25+.1*Math.sin(tm*4));draw(CONST[rank()][Math.floor(P.walk*8)%2],P.x,P.y,1,P.face<0)}});
 list.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
 for(const q of parts){X.globalAlpha=clamp(q.t*2,0,1);px(q.x,q.y,2,2,q.c)}X.globalAlpha=1;
 {const st=stage(),RX=cam.x-2,RY=cam.y-30,RW=VW+4,RH=VH+60;
  for(let k=0;k<3;k++){const cx=((tm*7+k*230)%(WW+300))-150;X.fillStyle='#00000014';X.beginPath();X.ellipse(cx,cam.y+60+k*90,90,26,0,0,7);X.fill()}
  if(!night)for(let k=0;k<7;k++){const bx=cam.x+((k*97+tm*14)%VW),by=cam.y+60+((k*53)%(VH-80))+Math.sin(tm*3+k)*8,w=Math.sin(tm*14+k)>0;px(bx-(w?2:1),by,w?2:1,2,['#fff','#ffd166','#ff9ec4','#9be7ff'][k%4]);px(bx+1,by,w?2:1,2,['#fff','#ffd166','#ff9ec4','#9be7ff'][k%4])}
  if(st<3){X.globalCompositeOperation='saturation';X.globalAlpha=[.6,.38,.15][st];X.fillStyle='#808080';X.fillRect(RX,RY,RW,RH);X.globalCompositeOperation='multiply';X.globalAlpha=[.22,.12,0][st];X.fillStyle='#c8a878';X.fillRect(RX,RY,RW,RH)}
  if(st>=4){X.globalCompositeOperation='soft-light';X.globalAlpha=st===5?.3:.16;X.fillStyle='#ffd166';X.fillRect(RX,RY,RW,RH)}
  X.globalCompositeOperation='source-over';X.globalAlpha=1;
  if(!night&&!forceSky){const d=new Date(),h=d.getHours()+d.getMinutes()/60;const sun=h>=16.5&&h<20?Math.sin((h-16.5)/3.5*Math.PI)*.4:h>=7&&h<8.5?.25:0;if(sun>0){X.globalCompositeOperation='soft-light';X.globalAlpha=sun;X.fillStyle=h<12?'#ff9ec4':'#ff7a2a';X.fillRect(RX,RY,RW,RH);X.globalCompositeOperation='source-over';X.globalAlpha=1}}}
 if(night){for(let k=0;k<14;k++){const fx=cam.x+((k*61+Math.sin(tm*.5+k)*30)%VW+VW)%VW,fy=cam.y+80+((k*47)%(VH-100))+Math.sin(tm*1.3+k)*10;circ(fx,fy,2.5,'#e8ff8a',.25*(.5+.5*Math.sin(tm*3+k)));px(fx,fy,1,1,'#f4ffb0')}}
 if(night){X.fillStyle='#0a1040a0';X.fillRect(cam.x-2,cam.y-30,VW+4,VH+60);X.globalCompositeOperation='lighter';for(const[lx,ly]of lights){const lg=X.createRadialGradient(lx,ly,1,lx,ly,16);lg.addColorStop(0,'#ffb84a55');lg.addColorStop(1,'#ffb84a00');X.fillStyle=lg;X.fillRect(lx-16,ly-16,32,32)}X.globalCompositeOperation='source-over';for(const[lx,ly]of lights)px(lx-1,ly-1,3,3,'#ffe08a')}
 if(stage()<2){for(let k=0;k<9;k++){const fx=((k*83+tm*6)%(WW+120))-60;X.fillStyle='#e8f0f4';X.globalAlpha=.55;X.beginPath();X.ellipse(fx,FOGY+20+(k%3)*18,70,22,0,0,7);X.fill()}X.globalAlpha=.7;px(0,FOGY+8,WW,WH-FOGY,'#dfe8ec');X.globalAlpha=1;txt('Quartier de l\'Étang : la brume se lève au stade Jeune arbre',PLAZA.x,FOGY+28,'#4a5a6a','center',6)}
 for(const t of texts)if(t.w){X.globalAlpha=clamp(t.t,0,1);txt(t.s,t.x,t.y,t.c,'center',6);X.globalAlpha=1}
 if(!nightFx)talkBubble();drawCatWorld();
 const mw=toWorld(mouse),hv=!touch&&hitSanct(mw);
 if(hv){let lab=hv.t==='plot'?(G.plots[hv.i]?BL[G.plots[hv.i].id].n+(G.plots[hv.i].end?' (chantier)':' '+G.plots[hv.i].l+'/5'):(fogged(hv.i)?'Sous la brume':'Terrain libre : construire')):hv.t==='forge'?'La Forge (outils)':hv.t==='hall'?'Galerie des Légendes (succès)':hv.t==='tree'?'Arbre-Mère : Mère Nature':'Portail de la Faille Noire';txt(lab,mw.x,mw.y-14,'#fff','center',6)}
 for(const n of NPC)if(hyp(mw.x-n.x,mw.y-n.y)<8){const nm=COMP[n.k]?.n||HAB[n.k]?.n||(ART[n.k]&&ART[n.k].n+' · '+ART[n.k].m);if(nm)txt(nm,n.x,n.y-16,'#ffd166','center',6)}
 X.restore();
 const n=nearSanct();
 txt(n?'E : '+(n.t==='portal'?'Faille Noire':n.t==='forge'?'la Forge':n.t==='hall'?'Galerie des Légendes':n.t==='tree'?'parler à Mère Nature':G.plots[n.i]?BL[G.plots[n.i].id].n:'construire'):(touch?'Touche un bâtiment, l\'Arbre ou le portail':'Clique sur un terrain, l\'Arbre-Mère, la Forge ou le portail'),VW/2,VH-14,'#fff','center',n?8:6);
 txt('Sanctuaire de Verdélia'+(night?' · nuit':''),6,6,'#ffd166');
 if(nightFx>=4.8){txt('La nuit tombe sur Verdélia…',VW/2,VH/2-20,'#ffe08a','center',8);txt('La fumée du Troll dérègle le climat',VW/2,VH/2-6,'#bcd6a8','center',6)}else drawCatScreen();
}
function toSanct(){scene='sanct';setRes(480,300);P.x=PLAZA.x;P.y=PLAZA.y+52;walkTo=null;
 const mins=Math.min(480,(Date.now()-G.prod)/60000);if(mins>1){const n=Math.floor(gauges().rate*mins);if(n>0){G.res.s+=n;texts.push({x:PLAZA.x,y:PLAZA.y-70,s:'Production : +'+n+' sève',c:'#9be15d',t:3,w:1})}}G.prod=Date.now();
 save();renderHud()}

/* ================= FAILLE NOIRE (ARÈNE) ================= */
let A=null;
function pst(){const bk=blessK(),gm=1+.1*sk('gard');
 return{hp:60+10*G.act,dmg:6*(1+.25*(G.tools[0]-1))*gm*(bk==='soleil'?1.15:1),rate:.3,speed:95*(bk==='vent'?1.15:1)*(1+.06*sk('vif')),rollCd:1.1*(1-.08*sk('vif')),rollT:.28,regen:bk==='pluie'?.8:0,heal:gm,diff:1+.6*G.cycle}}
const toolCd=i=>TOOLS[i].cd*(1-.08*(G.tools[i]-1))*(scene==='arena'&&A?Math.pow(.7,bn('outils')):1);
function startArena(t,from=1){AMB=[];
 const st=pst();G.runs++;if(t>0)addGrim('fossile');
 A={t,st,wave:from-1,max:TERR[t].waves,queue:[],spawnT:0,pause:2,t0:0,time:0,paused:false,loot:{s:0,e:0,g:0},
  p:{x:W/2,y:H/2+40,hp:st.hp,ult:0,cd:0,roll:0,rcd:0,rx:0,ry:0,inv:0,face:1,walk:0,shield:0,slow:0},
  seed:{x:W/2,y:H/2+6,hp:200,max:200,inv:0},boons:{},shots:0,mortars:[],petT:0,cd:Array(8).fill(0),en:[],bul:[],eb:[],drops:[],trails:[],turrets:[],flowers:[],bonus:[],bonusT:8,buff:{rayon:0,brise:0},blind:0,beam:null,nets:[],
  comps:G.comp.map((k,i)=>{const m=(40+10*G.act)*(1+.5*cst(k));return{k,x:W/2+(i-1.5)*14,y:H/2+56,cd:2+i,hp:m,max:m,out:0,inv:0,ond:6}}),boss:null,shake:0,ended:false,msgs:[]};
 parts=[];texts=[];scene='arena';setRes(W,H);renderHud();
 float(W/2,H/2-30,TERR[t].n,'#ffd166');
 if(t===0&&G.runs<=2)say(['§Mère Nature|Défends la Graine-Lumière au centre ! Vise à la souris et maintiens le clic pour lancer des graines. Espace pour rouler, 2 pour l\'Arrosoir de Pluie.'])}
function famOf(){const t=A.t;return TERR[t].fam==='mix'?pick(['visq','pouf','golem','rouil']):TERR[t].fam}
function nextWave(){
 A.wave++;const t=A.t,w=A.wave,T=TERR[t];A.rf=t>0&&t<5&&w>=6||t===5;
 if(t===0){for(let i=0;i<4+w*2;i++)A.queue.push('visq')}
 else if(t===5&&w===A.max){spawnBoss('troll')}
 else if(t===6){const n=Math.round(6+w*1.5);for(let i=0;i<n;i++)A.queue.push(famOf());if(w%5===0)spawnBoss('champ',pick([1,2,3,4]))}
 else{const n=Math.round(5+w*1.4+(t===5?w:0));for(let i=0;i<(w===5?Math.round(n/3):n);i++)A.queue.push(famOf());
  if(t<5&&w===3)spawnBoss('mini');if(t<5&&w===5)spawnBoss('champ');if(w===A.max&&t<5)for(let i=0;i<4;i++)A.queue.push(pick(['visq','pouf','golem','rouil']))}
 A.queue.sort(()=>Math.random()-.5);
 float(W/2,H/2-30,t===6?'Écho '+w:'Vague '+w+'/'+A.max+(A.rf&&t<5?' · renforcée':''),'#fff')}
function emul(){const t=A.t;return{hp:(1+Math.min(t,5)*.35)*(A.rf?1.5:1)*A.st.diff*(t===6?1+A.wave*.08:1),dmg:(1+Math.min(t,5)*.2)*(1+.4*G.cycle)}}
function edge(){const s=Math.random()*4|0;return s===0?{x:rnd(10,W-10),y:22}:s===1?{x:W-8,y:rnd(24,H-10)}:s===2?{x:rnd(10,W-10),y:H-8}:{x:8,y:rnd(24,H-10)}}
function spawn(k,x,y,small){const e=EN[k],m=emul();if(x===undefined)({x,y}=edge());
 const el=!small&&A.t>0&&(A.wave>=4||A.t===6)&&Math.random()<.12?pick(['rapide','blinde','regen']):null;
 const hm=small?.3:el?2.2:1;A.en.push({k,x,y,r:small?4:e.r,hp:e.hp*m.hp*hm,max:e.hp*m.hp*hm,sp:e.sp*(el==='rapide'?1.5:1)*(small?1.2:1),dmg:e.dmg*m.dmg*(small?.5:1),ph:rnd(0,6),hit:0,frz:0,atk:0,tr:rnd(0,1),sm:rnd(2,4),chT:rnd(1.5,3),mo:rnd(2,4),sc:small?.7:1,small,elite:el,armor:el==='blinde'?e.hp*m.hp*hm*.5:0})}
function spawnBoss(kind,tid){const m=emul(),t=tid||A.t,T=TERR[t];let e;
 if(kind==='troll'){e={k:'troll',boss:'troll',name:'Mazoutor, le Troll du Pétrole',phase:1,x:W/2,y:-40,r:24,hp:900*m.hp,max:900*m.hp,sp:12,dmg:20*m.dmg}}
 else{const fam=T.fam,mini=kind==='mini';e={k:fam,boss:kind,name:mini?T.mini:T.champ,tid:t,x:W/2,y:-30,r:EN[fam].r*(mini?2:3),hp:(mini?140:480)*m.hp,max:(mini?140:480)*m.hp,sp:14,dmg:18*m.dmg,sc:mini?2:3}}
 Object.assign(e,{ph:0,hit:0,frz:0,atk:0,tr:1.5,ta:1.5,ts:2,tsp:3,ang:0,entering:true});A.en.push(e);if(kind!=='mini')A.boss=e}
function float(x,y,s,c){texts.push({x,y,s,c,t:1.6})}
function burstAt(x,y,c,n=8,sp=60){for(let i=0;i<n;i++){const a=rnd(0,6.3),v=rnd(10,sp);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:rnd(.3,.7),c})}}
function roll(){const p=A&&A.p;if(scene!=='arena'||!p||p.roll>0||p.rcd>0||A.paused||A.ended)return;
 let v=moveVec();if(!v&&drag){const l=hyp(drag.x-p.x,drag.y-p.y)||1;v={x:(drag.x-p.x)/l,y:(drag.y-p.y)/l}}if(!v){const a=aimAng();v={x:Math.cos(a),y:Math.sin(a)}}
 p.rx=v.x;p.ry=v.y;p.roll=A.st.rollT;p.rcd=A.st.rollCd*Math.pow(.7,bn('roulade'));if(bn('roulade')){A.wavefx={x:p.x,y:p.y,r:4,c:'#ffd166',max:34};for(const e of A.en)if(hyp(e.x-p.x,e.y-p.y)<34)hurt(e,A.st.dmg*2.5*bn('roulade'))}burstAt(p.x,p.y,'#ff3d8b',5,30)}
function skipWave(){if(!admin||scene!=='arena'||!A||A.ended)return;A.queue=[];for(const e of A.en){if(e.boss==='troll'){e.dead=true;trollDown()}else hurt(e,1e9)}A.eb=[];A.fast=true;A.pause=Math.min(A.pause,.3);float(W/2,H/2,'Vague passée (admin)','#ff7b7b')}
function skipPause(){if(A&&A.pause>.3&&!A.queue.length&&!A.en.length)A.pause=.3}
function nearest(x,y,f){let t=null,bd=1e9;for(const e of A.en){if(f&&!f(e))continue;const d=hyp(e.x-x,e.y-y);if(d<bd&&e.y>18){bd=d;t=e}}return t}
function aimAng(){const p=A.p;if(touch){const t=nearest(p.x,p.y);return t?Math.atan2(t.y-p.y,t.x-p.x):-Math.PI/2}return Math.atan2(mouse.y-p.y,mouse.x-p.x)}
function useTool(i){
 if(scene!=='arena'||!A||A.paused||A.ended||!G.tools[i]||i===0)return;const p=A.p,l=G.tools[i],h=A.st.heal;
 if(i===7){if(p.ult<100)return;p.ult=0;A.shake=.4;A.wavefx={x:p.x,y:p.y,r:6};A.eb=[];A.trails=[];
  for(const e of A.en){if(e.boss==='troll'){if(e.sleepy){e.hp=0;e.dead=true;trollDown();continue}hurt(e,200*(1+.2*l))}else if(e.boss)hurt(e,120*(1+.2*l));else hurt(e,1e9)}
  float(p.x,p.y-20,'Cœur de Mère Nature !','#7bd65a');return}
 if(A.cd[i]>0)return;A.cd[i]=toolCd(i);
 if(i===1){const v=(18+8*l)*h;p.hp=Math.min(A.st.hp,p.hp+v);A.seed.hp=Math.min(A.seed.max,A.seed.hp+v*1.2);for(const t of A.turrets)t.hp+=v;for(let k=0;k<24;k++)parts.push({x:p.x+rnd(-30,30),y:p.y-30+rnd(-10,10),vx:0,vy:80,t:.5,c:'#7fc8ff'});float(p.x,p.y-18,'+'+Math.round(v),'#7fc8ff')}
 if(i===2){A.turrets.push({x:p.x,y:p.y,hp:40,t:16+3*l,cd:0,dmg:4+2*l,l});while(A.turrets.length>1+Math.floor(l/2))A.turrets.shift();burstAt(p.x,p.y,'#7bd65a',10,40)}
 if(i===3){p.shield=2.5+.5*l}
 if(i===4){A.beam={a:aimAng(),t:1.2,dps:(40+15*l)*h}}
 if(i===5){const R=70+10*l;for(const e of A.en){const d=hyp(e.x-p.x,e.y-p.y)||1;if(d<R){hurt(e,(5+3*l)*h);if(!e.boss){e.x+=(e.x-p.x)/d*60;e.y+=(e.y-p.y)/d*60}}}A.eb=A.eb.filter(b=>hyp(b.x-p.x,b.y-p.y)>R);A.wavefx={x:p.x,y:p.y,r:6,c:'#e8f6ff',max:R}}
 if(i===6){let c=touch?nearest(p.x,p.y):{x:mouse.x,y:mouse.y};if(!c)c={x:p.x,y:p.y-40};const R=34+4*l;A.nets.push({x:c.x,y:c.y,r:R,t:.6});for(const e of A.en)if(hyp(e.x-c.x,e.y-c.y)<R+e.r)e.frz=Math.max(e.frz,(2+.5*l)*(e.boss?.4:1))}
 renderTb()}
function hurt(e,d){if(e.dead||e.sleepy)return;if(e.armor>0){const a=Math.min(e.armor,d*.6);e.armor-=a;d-=a}e.hp-=d;e.hit=.08;
 if(e.hp<=0){
  if(e.boss==='troll'){trollPhase(e);return}
  e.dead=true;A.shake=Math.max(A.shake,e.boss?.6:.04);if(!e.boss)G.st.kills[e.k]=(G.st.kills[e.k]||0)+1;
  burstAt(e.x,e.y,'#b6f09c',e.boss?40:8,e.boss?120:45);burstAt(e.x,e.y,'#fff',e.boss?20:3,40);
  if(A.flowers.length<160)A.flowers.push({x:e.x,y:e.y,c:pick(['#ff9ec4','#ffd166','#fff','#b6f09c'])});
  if(Math.random()<.15||e.boss)float(e.x,e.y-10,'purifié !','#b6f09c');
  if(e.k==='visq'&&!e.boss&&!e.small&&Math.random()<.55){spawn('visq',e.x-5,e.y,1);spawn('visq',e.x+5,e.y,1)}
  if(bn('vampire'))A.p.hp=Math.min(A.st.hp,A.p.hp+2*bn('vampire'));
  if(e.elite||e.boss==='mini'||(!e.boss&&!e.small&&Math.random()<.03*sk('elu')))A.drops.push({x:e.x,y:e.y,k:'boon',v:1,t:20});
  const lm=1+Math.min(A.t,5)*.3;
  if(e.boss==='mini'){drop(e.x,e.y,'s',Math.round(15*lm),5);drop(e.x,e.y,'e',3,3)}
  else if(e.boss==='champ'){drop(e.x,e.y,'s',Math.round(30*lm),8);drop(e.x,e.y,'e',5,5);drop(e.x,e.y,'g',2+sk('cult'),2);A.boss=null;const T=TERR[e.tid];if(T.comp&&!G.comp.includes(T.comp)){G.comp.push(T.comp);A.comps.push({k:T.comp,x:e.x,y:e.y,cd:2,hp:40+10*G.act,max:40+10*G.act,out:0,inv:0});save();A.msgs.push(`Je purifie ${e.name}… il devient <b>${COMP[T.comp].n}</b> ! Il s'installe au Sanctuaire (${COMP[T.comp].vil}) et t'accompagne dans les vagues : il ${COMP[T.comp].d}.`)}}
  else{drop(e.x,e.y,'s',Math.max(1,Math.round(2*lm*(A.rf?1.5:1)*rnd(.7,1.3))),1);if(A.rf&&Math.random()<.12)drop(e.x,e.y,'e',1,1)}
  A.p.ult=Math.min(100,A.p.ult+(e.boss?20:1.6)*(1+.15*(G.tools[7]||0)))}}
function trollPhase(e){
 if(e.phase<3){e.phase++;e.hp=e.max=e.max*.9;A.eb=[];e.frz=2;const c=G.comp[e.phase-2]||G.comp[0];
  float(W/2,H/2-40,'Phase '+e.phase,'#ff6b4a');A.msgs.push(c?`${COMP[c].n} retire à Mazoutor une partie de sa force ! Il chancelle… mais il se relève, plus furieux.`:'Mazoutor se relève, plus furieux.');A.msgPause=true}
 else{e.sleepy=true;e.hp=1;A.p.ult=100;A.msgs.push('Mazoutor chancelle ! Vite, Constantine : utilise le <b>Cœur de Mère Nature</b> (touche 7) pour le rendormir.');A.msgPause=true;if(!G.tools[7])G.tools[7]=1}}
function trollDown(){A.boss=null;A.trollDone=true;burstAt(A.p.x,A.p.y-60,'#ff9ec4',60,140);float(W/2,H/2-40,'Mazoutor s\'endort…','#b6f09c')}
function drop(x,y,k,amt,n){const per=Math.ceil(amt/n);for(let i=0;i<n&&amt>0;i++){const v=Math.min(per,amt);amt-=v;A.drops.push({x:clamp(x+rnd(-8,8),8,W-8),y:clamp(y+rnd(-8,8),24,H-8),k,v,t:15})}}
function hitPlayer(d){const p=A.p;if(A.god)return false;if(p.inv>0||p.roll>0||A.ended)return false;if(p.shield>0){burstAt(p.x,p.y,'#7bd65a',6,40);p.inv=.25;return true}
 p.hp-=d;p.inv=.7;A.shake=.2;burstAt(p.x,p.y,'#ff3d8b',8,50);if(p.hp<=0)endArena(false);return true}
function hitSeed(d){if(A.god||A.seed.inv>0)return;A.seed.inv=.5;d=Math.min(d,A.seed.max*.1);A.seedHit=true;A.seed.hp-=d;burstAt(A.seed.x,A.seed.y,'#ffd166',4,40);if(A.seed.hp<=0)endArena(false,false,true)}
function updArena(dt){ambient(dt);
 const p=A.p,st=A.st;A.time+=dt;
 if(A.msgs.length&&(A.msgPause||!A.en.some(e=>e.boss))){const m=A.msgs.splice(0);A.msgPause=false;A.paused=true;say(m,()=>{A.paused=false});return}
 for(const k in A.buff)A.buff[k]=Math.max(0,A.buff[k]-dt);
 p.inv=Math.max(0,p.inv-dt);p.rcd=Math.max(0,p.rcd-dt);p.shield=Math.max(0,p.shield-dt);A.blind=Math.max(0,A.blind-dt);
 for(let i=0;i<8;i++)A.cd[i]=Math.max(0,A.cd[i]-dt);
 const slow=A.trails.some(t=>hyp(t.x-p.x,t.y-p.y)<7)?.55:1,spd=st.speed*(A.buff.brise?1.4:1)*slow;
 if(p.roll>0){p.roll-=dt;p.x+=p.rx*st.speed*2.6*dt;p.y+=p.ry*st.speed*2.6*dt}
 else{let v=moveVec();if(!v&&drag){const dx=drag.x-p.x,dy=drag.y-p.y,l=hyp(dx,dy);if(l>6)v={x:dx/l,y:dy/l}}if(v){p.x+=v.x*spd*dt;p.y+=v.y*spd*dt;p.walk+=dt}}
 p.x=clamp(p.x,10,W-10);p.y=clamp(p.y,26,H-10);
 const ang=aimAng();p.face=Math.cos(ang)>=0?1:-1;p.hp=Math.min(st.hp,p.hp+st.regen*dt);
 p.cd-=dt;const firing=touch?A.en.length>0:mouse.down||keys.has('j');
 A.seed.inv=Math.max(0,A.seed.inv-dt);
 if(firing&&p.cd<=0&&p.roll<=0){p.cd=st.rate*Math.pow(.77,bn('cadence'));A.shots++;if(bn('eclair')&&A.shots%6===0)chain(p.x,p.y,2+bn('eclair'));const n=1+(G.tools[0]>=3?1:0)+(G.tools[0]>=5?1:0)+2*bn('eventail');for(let i=0;i<n;i++){const o=(i-(n-1)/2)*.14;A.bul.push({x:p.x+Math.cos(ang)*6,y:p.y+Math.sin(ang)*6,vx:Math.cos(ang+o)*260,vy:Math.sin(ang+o)*260,t:1.2,pierce:bn('perce'),ric:bn('ricochet'),hits:[]})}}
 // vagues
 if(A.pause>0){A.pause-=dt;if(A.pause<=0)nextWave()}
 else{A.spawnT-=dt;if(A.queue.length&&A.spawnT<=0){spawn(A.queue.pop());A.spawnT=Math.max(.25,.85-Math.min(A.t,5)*.1)}
  if(!A.queue.length&&!A.en.length&&!A.ended)waveCleared()}
 // bonus du terrain
 A.bonusT-=dt;if(A.bonusT<=0){A.bonusT=rnd(10,15);A.bonus.push({k:pick(['rosee','rayon','brise']),x:rnd(30,W-30),y:rnd(40,H-30),t:10})}
 for(const b of A.bonus){b.t-=dt;if(hyp(b.x-p.x,b.y-p.y)<10){b.t=0;if(b.k==='rosee'){p.hp=Math.min(st.hp,p.hp+20*st.heal);float(p.x,p.y-16,'Rosée +20','#7fc8ff')}else{A.buff[b.k]=8;float(p.x,p.y-16,b.k==='rayon'?'Rayon : dégâts x2':'Brise : vitesse','#ffd166')}}}
 // ennemis
 const dmgMul=A.buff.rayon?2:1;
 for(const e of A.en){e.ph+=dt;e.hit=Math.max(0,e.hit-dt);e.atk=Math.max(0,e.atk-dt);if(e.frz>0){e.frz-=dt;continue}
  let tx=p.x,ty=p.y;
  if(e.k==='rouil'&&!e.boss){const tg=[A.seed,...A.turrets].reduce((a,b)=>hyp(b.x-e.x,b.y-e.y)<hyp(a.x-e.x,a.y-e.y)?b:a);tx=tg.x;ty=tg.y}
  else if(e.k==='pouf'&&!e.boss&&hyp(A.seed.x-e.x,A.seed.y-e.y)<hyp(p.x-e.x,p.y-e.y)){tx=A.seed.x;ty=A.seed.y}
  const dx=tx-e.x,dy=ty-e.y,d=hyp(dx,dy)||1;let vx=dx/d*e.sp,vy=dy/d*e.sp;
  if(e.k==='visq'&&!e.boss){e.tr-=dt;if(e.tr<=0){e.tr=.9;A.trails.push({x:e.x,y:e.y,t:5});if(A.trails.length>70)A.trails.shift()}}
  if(e.elite==='regen')e.hp=Math.min(e.max,e.hp+e.max*.03*dt);
  if(e.k==='golem'&&!e.boss){e.chT-=dt;const dpl=hyp(p.x-e.x,p.y-e.y);
   if(e.wind>0){e.wind-=dt;vx=vy=0;if(e.wind<=0)e.dash=.5}
   else if(e.dash>0){e.dash-=dt;vx=e.cdx*175;vy=e.cdy*175;if(e.dash<=0)e.chT=rnd(2.5,4)}
   else if(e.chT<=0&&dpl<140){e.wind=1;e.cdx=(p.x-e.x)/dpl;e.cdy=(p.y-e.y)/dpl;vx=vy=0}}
  if(e.k==='pouf'&&!e.boss){if(e.fuse>0){e.fuse-=dt;vx=vy=0;e.sc=1+(1-e.fuse)*.8;if(e.fuse<=0){explode(e);continue}}
   else if(!e.small&&(hyp(p.x-e.x,p.y-e.y)<24||hyp(A.seed.x-e.x,A.seed.y-e.y)<24))e.fuse=1}
  if(e.k==='rouil'&&!e.boss&&A.t>0){e.mo-=dt;if(e.mo<=0){e.mo=rnd(3.5,5);const tg=Math.random()<.5?A.seed:p;A.mortars.push({x:tg.x+rnd(-10,10),y:tg.y+rnd(-8,8),t:1.1,r:18,d:e.dmg*1.2,sx:e.x,sy:e.y})}}
  if(e.k==='golem'&&!e.boss&&!(e.wind>0||e.dash>0)){e.sm-=dt;if(e.sm<=0&&A.t>0){e.sm=rnd(3.5,5);const a=Math.atan2(p.y-e.y,p.x-e.x);A.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*65,vy:Math.sin(a)*65,t:4,d:4,smoke:1})}}
  if(e.boss){vx=bossAI(e,dt,vx,vy);vy=e._vy;const sd=hyp(A.seed.x-e.x,A.seed.y-e.y)||1,min=e.r+34;if(sd<min){vx+=(e.x-A.seed.x)/sd*120;vy+=(e.y-A.seed.y)/sd*120}}
  e.x+=vx*dt;e.y+=vy*dt;
  // contacts
  const dp=hyp(p.x-e.x,p.y-e.y);
  if(dp<e.r+5&&!(e.k==='pouf'&&!e.boss)){if(hitPlayer(e.dash>0?e.dmg*1.5:e.dmg)&&!e.boss){e.x-=(p.x-e.x)/dp*18;e.y-=(p.y-e.y)/dp*18}}
  const ds=hyp(A.seed.x-e.x,A.seed.y-e.y);if(ds<e.r+7&&e.atk<=0&&!e.boss&&e.k!=='pouf'){e.atk=1;hitSeed(e.dmg*.8);if(bn('epines'))hurt(e,15*bn('epines'))}
  for(const t of A.turrets)if(hyp(t.x-e.x,t.y-e.y)<e.r+5&&e.atk<=0){e.atk=1;t.hp-=e.dmg}
 }
 for(let i=0;i<A.en.length;i++)for(let j=i+1;j<A.en.length;j++){const a=A.en[i],b=A.en[j],dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy),m=a.r+b.r;if(d>0&&d<m){const o=(m-d)/2,ux=dx/d,uy=dy/d;if(!a.boss){a.x-=ux*o;a.y-=uy*o}if(!b.boss){b.x+=ux*o;b.y+=uy*o}}}
 // tourelles de lierre
 for(const t of A.turrets){t.t-=dt;t.cd-=dt;if(t.cd<=0){const e=nearest(t.x,t.y);if(e&&hyp(e.x-t.x,e.y-t.y)<130){t.cd=.6;const a=Math.atan2(e.y-t.y,e.x-t.x);A.bul.push({x:t.x,y:t.y-6,vx:Math.cos(a)*220,vy:Math.sin(a)*220,t:1,d:t.dmg,ivy:1})}}}
 A.turrets=A.turrets.filter(t=>t.t>0&&t.hp>0);
 // compagnons
 A.comps.forEach((c,i)=>{c.inv=Math.max(0,c.inv-dt);if(c.out>0){const sx=8+i*14,sy=H-14;c.x+=(sx-c.x)*dt*3;c.y+=(sy-c.y)*dt*3;c.dash=null;return}
  for(const e of A.en)if(!e.dead&&!e.boss&&c.inv<=0&&hyp(e.x-c.x,e.y-c.y)<e.r+5){c.inv=1;hurtComp(c,e.dmg*.7)}
  const tx=p.x+(i-1.5)*14,ty=p.y+16;if(!c.dash){c.x+=(tx-c.x)*dt*4;c.y+=(ty-c.y)*dt*4}c.cd-=dt;
  if(c.dash){const e=c.dash;if(e.dead){c.dash=null}else{const dx=e.x-c.x,dy=e.y-c.y,d=hyp(dx,dy);c.x+=dx/d*260*dt;c.y+=dy/d*260*dt;if(d<e.r+4){hurt(e,15*(1+.15*G.act)*(1+.5*cst(c.k)));burstAt(e.x,e.y,'#ffd166',8,50);c.dash=null}}}
  if(cst(c.k)>=2){c.ond-=dt;if(c.ond<=0){c.ond=6;A.wavefx={x:c.x,y:c.y,r:4,c:'#ffd166',max:40};for(const o of A.en)if(hyp(o.x-c.x,o.y-c.y)<40)hurt(o,20*(1+.15*G.act))}}
  if(c.cd<=0){const e=nearest(c.x,c.y);
   if(c.k==='sol'&&e){c.cd=3;c.dash=e}
   if(c.k==='methis'){c.cd=5;p.hp=Math.min(st.hp,p.hp+8*st.heal);A.seed.hp=Math.min(A.seed.max,A.seed.hp+8);float(c.x,c.y-10,'ronron','#b6f09c')}
   if(c.k==='tiede'&&e){c.cd=4;e.frz=Math.max(e.frz,2);hurt(e,8);burstAt(e.x,e.y+4,'#8a5a3a',8,30)}
   if(c.k==='ondine'&&e){c.cd=5;for(const o of A.en)if(!o.boss&&hyp(o.x-e.x,o.y-e.y)<40){const d=hyp(o.x-c.x,o.y-c.y)||1;o.x+=(o.x-c.x)/d*40;o.y+=(o.y-c.y)/d*40;hurt(o,10)}burstAt(e.x,e.y,'#7fc8ff',10,50)}
   if(c.cd<=0)c.cd=1;else if(cst(c.k)>=1)c.cd*=.7}});
 // projectiles
 for(const b of A.bul){b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;for(const e of A.en)if(!e.dead&&b.t>0&&!(b.hits&&b.hits.includes(e))&&hyp(e.x-b.x,e.y-b.y)<e.r+2){const dm=(b.d||st.dmg*Math.pow(1.35,bn('force')))*dmgMul;hurt(e,dm);burstAt(b.x,b.y,'#ffd166',3,30);
  if(!b.ivy){if(bn('racines')&&Math.random()<.15*bn('racines'))e.frz=Math.max(e.frz,1);
   if(bn('explo')){for(const o of A.en)if(o!==e&&hyp(o.x-b.x,o.y-b.y)<16+6*bn('explo'))hurt(o,dm*.5);burstAt(b.x,b.y,'#fff6b0',6,50)}
   if(b.ric>0){const n2=nearest(e.x,e.y,o=>o!==e&&!o.dead);if(n2){const a=Math.atan2(n2.y-e.y,n2.x-e.x);A.bul.push({x:e.x,y:e.y,vx:Math.cos(a)*260,vy:Math.sin(a)*260,t:.8,pierce:0,ric:b.ric-1,hits:[e]})}b.ric=0}}
  if(b.hits&&b.pierce>0){b.pierce--;b.hits.push(e)}else b.t=0}}
 // mortiers des Rouilleux
 for(const m of A.mortars){m.t-=dt;if(m.t<=0){burstAt(m.x,m.y,'#ff8a3d',14,60);A.shake=Math.max(A.shake,.12);if(hyp(p.x-m.x,p.y-m.y)<m.r)hitPlayer(m.d);if(hyp(A.seed.x-m.x,A.seed.y-m.y)<m.r)hitSeed(m.d)}}A.mortars=A.mortars.filter(m=>m.t>0);
 // pétales
 if(bn('petales')){A.petT-=dt;const n=2*bn('petales');for(let i=0;i<n;i++){const a=A.time*4+i/n*6.283,qx=p.x+Math.cos(a)*22,qy=p.y+Math.sin(a)*22;if(A.petT<=0)for(const e of A.en)if(hyp(e.x-qx,e.y-qy)<e.r+4)hurt(e,8*Math.pow(1.35,bn('force')))}if(A.petT<=0)A.petT=.3}
 for(const b of A.eb){b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;
  if(hyp(p.x-b.x,p.y-b.y)<6&&(p.inv<=0&&p.roll<=0)){b.t=0;if(b.smoke&&p.shield<=0){A.blind=2.5;float(p.x,p.y-16,'aveuglé !','#aaa')}hitPlayer(b.d)}
  else if(b.seed&&hyp(A.seed.x-b.x,A.seed.y-b.y)<9){b.t=0;hitSeed(b.d)}
  else for(const c of A.comps)if(!c.out&&b.t>0&&hyp(c.x-b.x,c.y-b.y)<6){b.t=0;hurtComp(c,b.d)}}
 if(A.beam){const bm=A.beam;bm.t-=dt;bm.a=aimAng();for(const e of A.en){const rx=e.x-p.x,ry=e.y-p.y,al=rx*Math.cos(bm.a)+ry*Math.sin(bm.a),pe=Math.abs(-rx*Math.sin(bm.a)+ry*Math.cos(bm.a));if(al>0&&al<260&&pe<e.r+5)hurt(e,bm.dps*dt*(e.k==='visq'?2:1)*dmgMul)}
  A.trails=A.trails.filter(t=>{const rx=t.x-p.x,ry=t.y-p.y,al=rx*Math.cos(bm.a)+ry*Math.sin(bm.a);return!(al>0&&Math.abs(-rx*Math.sin(bm.a)+ry*Math.cos(bm.a))<8)});if(bm.t<=0)A.beam=null}
 for(const n of A.nets)n.t-=dt;A.nets=A.nets.filter(n=>n.t>0);
 for(const t of A.trails)t.t-=dt;A.trails=A.trails.filter(t=>t.t>0);
 for(const o of A.drops){o.t-=dt;const dx=p.x-o.x,dy=p.y-o.y,d=hyp(dx,dy)||1;if(d<28||A.pause>0){o.x+=dx/d*170*dt;o.y+=dy/d*170*dt}if(d<8){o.t=0;if(o.k==='boon'){offerBoon('Coffre de Mère Nature')}else A.loot[o.k]+=o.k==='s'?Math.round(o.v*(1+.6*bn('seve'))):o.v}}
 if(A.wavefx){A.wavefx.r+=dt*260;if(A.wavefx.r>(A.wavefx.max||130))A.wavefx=null}
 A.en=A.en.filter(e=>!e.dead);A.bul=A.bul.filter(b=>b.t>0&&b.x>0&&b.x<W&&b.y>14&&b.y<H);A.eb=A.eb.filter(b=>b.t>0&&b.x>-10&&b.x<W+10&&b.y>-10&&b.y<H+10);A.drops=A.drops.filter(o=>o.t>0);A.bonus=A.bonus.filter(b=>b.t>0);
 A.shake=Math.max(0,A.shake-dt);
}
function chain(x,y,n){let src={x,y},hit=[];for(let i=0;i<n;i++){const e=nearest(src.x,src.y,o=>!hit.includes(o)&&!o.dead);if(!e)break;hit.push(e);A.zaps=(A.zaps||[]);A.zaps.push({x1:src.x,y1:src.y,x2:e.x,y2:e.y,t:.15});hurt(e,A.st.dmg*3);src=e}}
function offerBoon(title){if(scene!=='arena'||!A||A.ended)return;const pool=BOONS.filter(b=>bn(b.k)<b.max).sort(()=>Math.random()-.5).slice(0,sk('elu')?4:3);if(!pool.length)return;A.paused=true;
 openOv(`<h2>${title}</h2><p>Mère Nature t'offre une bénédiction pour cette expédition. Choisis-en une.</p><div class="list">${pool.map(b=>`<div class="item"><div><span class="t">${b.n}</span> <span class="lv">${'■'.repeat(bn(b.k))}${'□'.repeat(b.max-bn(b.k))}</span><small>${b.d}</small></div><button data-a="boon" data-v="${b.k}">Prendre</button></div>`).join('')}</div>`,false)}
function explode(e){e.dead=true;G.st.kills.pouf=(G.st.kills.pouf||0)+1;burstAt(e.x,e.y,'#c8e6a0',14,70);
 if(hyp(A.p.x-e.x,A.p.y-e.y)<28)hitPlayer(e.dmg);if(hyp(A.seed.x-e.x,A.seed.y-e.y)<28)hitSeed(e.dmg);A.wavefx={x:e.x,y:e.y,r:4,c:'#c8e6a0',max:28};
 drop(e.x,e.y,'s',1,1);A.flowers.push({x:e.x,y:e.y,c:'#b6f09c'})}
function bossAI(e,dt,vx,vy){
 const p=A.p,dx=p.x-e.x,dy=p.y-e.y,m=emul();e._vy=vy;
 if(e.entering){e._vy=55;if(e.y>58)e.entering=false;return 0}
 if(e.sleepy){e._vy=0;return 0}
 const rage=e.hp<e.max/2?1.35:1,ring=(n,sp,d,extra={})=>{for(let i=0;i<n;i++){const a=i/n*6.283+e.ph;A.eb.push(Object.assign({x:e.x,y:e.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:6,d:d*m.dmg},extra))}},
  aim=(tx,ty,n,sp,d,extra={})=>{const a=Math.atan2(ty-e.y,tx-e.x);for(let i=-(n-1)/2;i<=(n-1)/2;i++)A.eb.push(Object.assign({x:e.x,y:e.y,vx:Math.cos(a+i*.18)*sp,vy:Math.sin(a+i*.18)*sp,t:5,d:d*m.dmg},extra))};
 e.tr-=dt*rage;e.ta-=dt*rage;e.ts-=dt;e.tsp-=dt;
 const fam=e.k;
 if(e.boss==='mini'){if(e.tr<=0){e.tr=3;ring(8,50,8)}}
 else if(e.boss==='troll'){
  if(e.tr<=0){e.tr=2.4;ring(12+e.phase*2,55,10)}
  if(e.ts<=0){e.ts=5-e.phase*.6;const k=['visq','pouf','golem','rouil'][e.phase]||'visq';for(let i=0;i<2+e.phase;i++)spawn(e.phase===1?pick(['visq','pouf']):e.phase===2?pick(['golem','pouf']):pick(['rouil','visq']),e.x+rnd(-30,30),e.y+20)}
  if(e.phase>=2&&e.ta<=0){e.ta=1.8;aim(p.x,p.y,5,80,10)}
  if(e.phase>=3&&e.tsp<=0){e.tsp=.22;e.ang+=.5;for(const o of[0,Math.PI])A.eb.push({x:e.x,y:e.y,vx:Math.cos(e.ang+o)*65,vy:Math.sin(e.ang+o)*65,t:6,d:9*m.dmg})}
  e._vy=(70-e.y)*.5;return Math.sin(e.ph*.5)*30}
 else if(fam==='visq'){if(e.tr<=0){e.tr=2.4;ring(12,45,10)}if(e.ts<=0){e.ts=7;spawn('visq',e.x-20,e.y+10);spawn('visq',e.x+20,e.y+10)}e.tr2=(e.tr2||0)-dt;if(e.tr2<=0){e.tr2=.4;A.trails.push({x:e.x+rnd(-20,20),y:e.y+rnd(-10,20),t:6})}}
 else if(fam==='pouf'){if(e.ts<=0){e.ts=4;for(let i=0;i<3;i++)spawn('pouf',e.x+rnd(-20,20),e.y+16)}if(e.tsp<=0){e.tsp=.18;e.ang+=.5;A.eb.push({x:e.x,y:e.y,vx:Math.cos(e.ang)*60,vy:Math.sin(e.ang)*60,t:6,d:8*m.dmg})}e._vy=Math.sin(e.ph*.7)*25+(H*.35-e.y)*.4;return Math.cos(e.ph*.6)*40}
 else if(fam==='golem'){if(e.ta<=0){e.ta=1.6;aim(p.x,p.y,5,80,10)}if(e.ts<=0){e.ts=4;aim(p.x,p.y,1,70,4,{smoke:1})}}
 else if(fam==='rouil'){if(e.ta<=0){e.ta=1.4;aim(A.seed.x,A.seed.y,3,70,10,{seed:1})}if(e.tr<=0){e.tr=3;ring(10,50,9)}e._vy=(80-e.y)*.5;return Math.sin(e.ph*.6)*35}
 const d=hyp(dx,dy)||1;e._vy=dy/d*e.sp;return dx/d*e.sp}
function waveCleared(){
 const t=A.t,w=A.wave,s=G.terr[t];
 if(w>s.best)s.best=w;
 if(t===6){G.echo=Math.max(G.echo,w)}
 if(t>0&&t<5&&w===5&&!s.cp){s.cp=true;G.sp++;float(W/2,H/2,'Palier atteint : +1 compétence','#ffd166')}
 if(A.trollDone||w>=A.max&&t!==6){A.ended=true;A.endT=1.5;A.won=true;return}
 A.seed.hp=Math.min(A.seed.max,A.seed.hp+A.seed.max*.25);save();if(!A.fast)setTimeout(()=>offerBoon('Vague '+w+' repoussée !'),400);A.pause=A.fast?.3:2+.3*sk('gard');for(const c of A.comps)if(c.out>0&&--c.out===0){c.hp=c.max;c.x=W/2;c.y=H/2+40;float(c.x,c.y-12,'de retour !','#b6f09c')};A.fast=false;float(W/2,H/2+20,'Vague suivante dans 2 s !','#b6f09c')}
function endArena(win,fled,seedLost){
 if(scene!=='arena'||A.over)return;A.over=true;A.ended=true;A.paused=true;
 if(win)for(const o of A.drops)A.loot[o.k]+=o.v;
 const kept={};for(const r of RES)kept[r.k]=win?A.loot[r.k]:Math.floor(A.loot[r.k]/2);
 const t=A.t,s=G.terr[t],T=TERR[t],first=win&&!s.lib&&t<6;let lines=[];
 if(win&&t<5&&t>0&&!A.seedHit)G.st.clean++;if(win&&t<5){kept.s+=20*(t+1);kept.e+=t?3:0;kept.g+=t?2:1;if(first){s.lib=true;G.sp++;if(T.hab&&!G.hab.includes(T.hab)){G.hab.push(T.hab);G.sp++}if(G.act===t)G.act++;syncTools();if(T.hab==='celineS')addGrim('reseau')}}
 if(win&&t===5){G.troll=true;if(!G.tools[7])G.tools[7]=1}
 for(const r of RES)G.res[r.k]+=kept[r.k];
 save();renderHud();
 if(first&&t<5){const h=HAB[T.hab];lines.push(t===0?'Bravo, Constantine ! Les Visqueux sont purifiés. Et regarde qui tu as libéré de la Faille…':`${T.n} est libéré ! Il devient une zone de récolte reliée au Sanctuaire. Je plante sa Graine-Lumière dans mes racines.`);
  lines.push(`§${h.n}|Merci, Constantine ! ${h.d}`);
  lines.push(`L'Arbre-Mère grandit : <b>${STAGES[stage()]}</b>. ${G.act<5?'Tu es désormais '+RANKS[rank()]+'. De nouveaux bâtiments et outils sont débloqués. Prochaine étape : '+TERR[G.act].n+' ('+TERR[G.act].f.toLowerCase()+').':'La Raffinerie Noire est ouverte. Mazoutor t\'attend.'}`)}
 if(win&&t===5)lines.push('Mazoutor n\'est pas détruit : je le rendors tout au fond de la terre, avec son pétrole. Mieux vaut le laisser dans le sol.',G.won?'':'Il reste une chose : que le Sanctuaire couvre seul ses besoins, de jour comme de nuit. Remplis les quatre jauges à 100 %.');
 openOv(`<h2>${win?(t===5?'Mazoutor est rendormi !':t===6?'Échos terminés':'Territoire libéré !'):fled?'Retour au Sanctuaire':seedLost?'La Graine-Lumière s\'est éteinte…':'Constantine est épuisé…'}</h2>
  <p>${win?'':'Tu gardes la moitié du butin ramassé.'}${!win&&s.best>=5&&t>0&&t<5?' Tu pourras reprendre à la vague 6.':''}${t===6?' Record : vague '+G.echo+'.':''}</p>
  <p>Butin rapporté : ${RES.map(r=>`${gem(r.c)} ${kept[r.k]} ${r.n.toLowerCase()}`).join(' · ')}</p>
  <button data-a="back">Retour au Sanctuaire</button>`,false);
 checkAch();if(lines.length){const old=ACT.back;ACT.back=()=>{ACT.back=old;closeOv();toSanct();say(lines.filter(Boolean),checkWin)}}
}
function checkWin(){if(G.won||!G.troll)return;const g=gauges();if(g.food>=100&&g.energy>=100&&g.store>=100&&g.joy>=100){G.won=true;save();renderHud();
 say(['Les quatre jauges sont pleines : le Sanctuaire couvre seul ses besoins, de jour comme de nuit. On y mange ce qu\'on récolte et on y consomme l\'énergie qu\'on produit.','Verdélia célèbre la Fête de l\'Équinoxe ! Tu es devenu une Légende, Constantine. Le mode libre et les Échos de la Faille sont ouverts, et tu peux commencer un nouveau cycle héroïque auprès de moi.'])}}
function drawEnemy(e){
 const fl=e.hit>0;
 if(e.k==='troll'){const x=Math.round(e.x),y=Math.round(e.y),c=fl?'#fff':'#1a1d16';
  X.fillStyle=c;X.beginPath();X.ellipse(x,y+4,26,22,0,0,7);X.fill();X.beginPath();X.ellipse(x,y-18,16,12,0,0,7);X.fill();
  px(x-30,y-4,8,18,c);px(x+22,y-4,8,18,c);
  for(let i=0;i<5;i++)px(x-12+i*6,y-34,3,5,'#ffd166');px(x-12,y-30,26,2,'#ffd166');
  px(x-11,y-21,9,4,'#111');px(x+2,y-21,9,4,'#111');px(x-2,y-20,4,1,'#111');px(x-9,y-21,2,1,'#888');px(x+4,y-21,2,1,'#888');
  px(x-6,y-11,12,2,'#5a2a1a');for(let i=0;i<4;i++){const t=(e.ph*.7+i/4)%1;px(x-20+i*12,y+20+t*10,2,3,'#000')}
  if(e.sleepy)txt('z z z',x+14,y-40-Math.sin(tm*2)*3,'#fff','left',6);
  if(e.frz>0)circ(x,y,30,'#7fc8ff',.2);return}
 const img=fl?IMGW[e.k]:IMG[e.k],bob=e.k==='pouf'?Math.sin(e.ph*5)*1.5:0;
 if(e.wind>0){X.strokeStyle='#ff4a2e';X.globalAlpha=.7;X.lineWidth=2;X.beginPath();X.moveTo(e.x,e.y);X.lineTo(e.x+e.cdx*90,e.y+e.cdy*90);X.stroke();X.globalAlpha=1}
 if(e.fuse>0){circ(e.x,e.y,28,'#ff4a2e',.12+.18*(1-e.fuse));X.strokeStyle='#ff4a2e';X.lineWidth=1;X.beginPath();X.arc(e.x,e.y,28,0,7);X.stroke()}
 if(e.elite){circ(e.x,e.y,e.r+4,e.elite==='rapide'?'#7fe9ff':e.elite==='blinde'?'#c8c8d6':'#7bd65a',.35)}
 draw(e.fuse>0&&Math.floor(e.fuse*14)%2?IMGW[e.k]:(e.wind>0&&Math.floor(e.wind*12)%2?IMGW[e.k]:img),e.x,e.y+bob,e.sc,e.x>A.p.x);
 if(e.elite)txt(e.elite==='rapide'?'Rapide':e.elite==='blinde'?'Blindé':'Régén.',e.x,e.y-e.r-12,'#ffd166','center',5);
 if(e.frz>0){X.strokeStyle='#7fc8ff';X.lineWidth=1;X.strokeRect(e.x-e.r-1,e.y-e.r-1,e.r*2+2,e.r*2+2)}
 if(e.boss){const w=img.width*e.sc;for(let i=0;i<3;i++)px(e.x-w/4+i*w/4-1,e.y-img.height*e.sc/2-5,3,4,e.boss==='champ'?'#ffd166':'#c8c8d6')}
 else if(e.hp<e.max){px(e.x-6,e.y-e.r-5,12,2,'#000');px(e.x-6,e.y-e.r-5,12*e.hp/e.max,2,'#ff8a3d')}}
function hurtComp(c,d){if(c.out)return;c.hp-=d;burstAt(c.x,c.y,'#ff8a8a',3,30);if(c.hp<=0){c.hp=0;c.out=2;float(c.x,c.y-12,COMP[c.k].n.split(',')[0]+' se met à l\'abri','#ffd166')}}
function bar(x,y,w,h,v,c){px(x-1,y-1,w+2,h+2,'#000');px(x,y,w,h,'#2a1a3a');px(x,y,Math.round(w*clamp(v,0,1)),h,c)}
function drawArena(){
 const p=A.p;X.save();if(A.shake>0)X.translate(Math.round(rnd(-2,2)),Math.round(rnd(-2,2)));
 X.drawImage(bgA[A.t],0,0);
 for(const f of A.flowers){px(f.x-1,f.y,3,1,'#3f8a35');px(f.x,f.y-2,1,2,f.c)}
 for(const t of A.trails){X.globalAlpha=clamp(t.t/2,0,.8);X.fillStyle='#0a0808';X.beginPath();X.ellipse(t.x,t.y+3,6,3,0,0,7);X.fill()}X.globalAlpha=1;
 for(const n of A.nets){X.strokeStyle='#7fc8ff';X.globalAlpha=n.t/.6;X.beginPath();X.arc(n.x,n.y,n.r,0,7);X.stroke();X.globalAlpha=1}
 // Graine-Lumière
 const sd=A.seed,g=.5+.5*Math.sin(A.time*3);X.globalCompositeOperation='lighter';{const lg=X.createRadialGradient(sd.x,sd.y,2,sd.x,sd.y,60);lg.addColorStop(0,'#fff6b040');lg.addColorStop(1,'#fff6b000');X.fillStyle=lg;X.fillRect(sd.x-60,sd.y-60,120,120)}X.globalCompositeOperation='source-over';for(let k=0;k<6;k++){const a=A.time*.8+k*1.047;px(sd.x+Math.cos(a)*(14+g*2),sd.y-2+Math.sin(a)*(7+g),1,1,'#fff6b0')}circ(sd.x,sd.y,12+g*3,'#fff6b0',.18);px(sd.x-6,sd.y+2,12,4,'#5a3a22');circ(sd.x,sd.y-2,5,'#ffd166');circ(sd.x,sd.y-2,2.5,'#fff');px(sd.x,sd.y-12,1,6,'#3f8a35');px(sd.x+1,sd.y-12,3,2,'#5ac94a');
 bar(sd.x-12,sd.y+9,24,2,sd.hp/sd.max,'#ffd166');
 for(const b of A.bonus){const c=b.k==='rosee'?'#7fc8ff':b.k==='rayon'?'#ffd166':'#e8f6ff',bb=Math.round(Math.sin(A.time*5+b.x));circ(b.x,b.y+bb,5,c,.35);px(b.x-2,b.y-2+bb,4,4,c)}
 for(const o of A.drops){if(o.k==='boon'){const bb=Math.round(Math.sin(A.time*4)*2);circ(o.x,o.y+bb,8,'#ffd166',.3);px(o.x-5,o.y-3+bb,10,7,'#8a5a2a');px(o.x-5,o.y-3+bb,10,2,'#ffd166');px(o.x-1,o.y+bb,2,2,'#ffd166');continue}const c=RES.find(r=>r.k===o.k).c,b=Math.round(Math.sin(A.time*6+o.x));circ(o.x,o.y+b,5+1.5*Math.sin(A.time*7+o.x),c,.28);px(o.x-1,o.y-2+b,3,5,c);px(o.x-2,o.y-1+b,5,3,c);px(o.x,o.y-1+b,1,1,'#fff')}
 for(const t of A.turrets){px(t.x-1,t.y-12,3,12,'#2f6b2a');circ(t.x,t.y-12,5,'#3f8a35');circ(t.x,t.y-13,2,'#b6f09c');px(t.x-4,t.y,9,2,'#5a3a22')}
 if(A.wavefx){X.strokeStyle=A.wavefx.c||'#7bd65a';X.globalAlpha=Math.max(0,1-A.wavefx.r/(A.wavefx.max||130));X.lineWidth=4;X.beginPath();X.arc(A.wavefx.x,A.wavefx.y,A.wavefx.r,0,7);X.stroke();X.globalAlpha=1}
 X.fillStyle='#0000004a';const sh=(x,y,rx)=>{X.beginPath();X.ellipse(x,y,rx,rx*.38,0,0,7);X.fill()};for(const e of A.en)if(!e.entering)sh(e.x,e.y+(e.boss?e.r*.8:e.r*.7),e.boss?e.r*.9:e.r*.9);sh(p.x,p.y+8,6);for(const c of A.comps)sh(c.x,c.y+5,5);
 const list=A.en.map(e=>({y:e.y,f:()=>drawEnemy(e)}));
 for(const c of A.comps)list.push({y:c.y,f:()=>{if(cst(c.k)>=2&&!c.out)circ(c.x,c.y,8,'#ffd166',.2+.1*Math.sin(A.time*4));draw(CSPR[c.k],c.x,c.y,1+.25*cst(c.k),c.x>p.x,c.out?.45:1);if(c.out)txt('abri '+c.out,c.x,c.y-14,'#ffd166','center',5);else{px(c.x-6,c.y-11,12,2,'#000');px(c.x-6,c.y-11,Math.round(12*c.hp/c.max),2,'#7bd65a')}}});
 list.push({y:p.y,f:()=>{const bl=p.inv>0&&Math.floor(p.inv*20)%2,img=CONST[rank()][Math.floor(p.walk*8)%2];
  if(rank()===3)circ(p.x,p.y,10,'#7bd65a',.25);
  if(p.roll>0){X.save();X.translate(Math.round(p.x),Math.round(p.y));X.rotate(A.time*25);X.drawImage(img,-img.width/2,-img.height/2);X.restore()}else draw(img,p.x,p.y,1,p.face<0,bl?.35:1);
  if(p.shield>0){X.strokeStyle='#7bd65a';X.lineWidth=2;X.beginPath();X.arc(p.x,p.y,11,0,7);X.stroke()}
  if(p.roll<=0){const a=aimAng();px(p.x+Math.cos(a)*11-1,p.y+Math.sin(a)*11-1,3,3,'#ffd166')}}});
 list.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
 if(A.beam){const a=A.beam.a;X.strokeStyle='#fff6b0';X.globalAlpha=.8;X.lineWidth=5+Math.sin(A.time*40);X.beginPath();X.moveTo(p.x,p.y);X.lineTo(p.x+Math.cos(a)*260,p.y+Math.sin(a)*260);X.stroke();X.strokeStyle='#fff';X.lineWidth=2;X.stroke();X.globalAlpha=1}
 for(const m of A.mortars){X.strokeStyle='#ff8a3d';X.globalAlpha=.5+.5*Math.sin(A.time*20);X.beginPath();X.arc(m.x,m.y,m.r*(1-m.t/1.2*.5),0,7);X.stroke();X.globalAlpha=1;const k=1-m.t/1.2;circ(m.sx+(m.x-m.sx)*k,m.sy+(m.y-m.sy)*k-Math.sin(k*Math.PI)*40,3,'#5a4a3a')}
 if(bn('petales')){const n=2*bn('petales');for(let i=0;i<n;i++){const a=A.time*4+i/n*6.283;circ(p.x+Math.cos(a)*22,p.y+Math.sin(a)*22,3,'#ff9ec4')}}
 if(A.zaps){for(const z of A.zaps){z.t-=1/60;X.strokeStyle='#fff6b0';X.lineWidth=2;X.beginPath();X.moveTo(z.x1,z.y1);X.lineTo((z.x1+z.x2)/2+rnd(-4,4),(z.y1+z.y2)/2+rnd(-4,4));X.lineTo(z.x2,z.y2);X.stroke()}A.zaps=A.zaps.filter(z=>z.t>0)}
 for(const b of A.bul){if(b.ivy){px(b.x-1,b.y-1,3,3,'#7bd65a')}else{circ(b.x,b.y,4,'#ffd166',.25);px(b.x-b.vx*.012-1,b.y-b.vy*.012-1,2,2,'#c8a04080');px(b.x-2,b.y-2,4,4,'#6b3a1a');px(b.x-1,b.y-2,3,3,'#ffd166');px(b.x-1,b.y-2,1,1,'#fff')}}
 for(const b of A.eb){const oc=b.seed||b.smoke?'#ff8a3d':'#c06bff';circ(b.x,b.y,b.smoke?6:4.5,oc);circ(b.x,b.y,b.smoke?4.5:3,b.smoke?'#333':'#1a1022')}
 for(const q of parts){X.globalAlpha=clamp(q.t*2,0,1);px(q.x,q.y,2,2,q.c)}X.globalAlpha=1;
 drawAmb();
 X.restore();
 if(A.blind>0){const gr=X.createRadialGradient(p.x,p.y,10,p.x,p.y,70);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#000e');X.fillStyle=gr;X.fillRect(0,0,W,H)}
 bar(6,5,80,6,p.hp/A.st.hp,'#ff3d8b');txt(Math.ceil(Math.max(0,p.hp))+'',90,4,'#fff');
 bar(6,14,80,3,p.ult/100,p.ult>=100?'#7bd65a':'#3f8a35');if(p.ult>=100&&G.tools[7])txt('7 : Cœur prêt',90,13,'#7bd65a','left',6);
 const T=TERR[A.t];txt(A.boss&&!A.boss.entering?'CHAMPION':A.t===6?'Écho '+Math.max(1,A.wave):'Vague '+Math.max(1,A.wave)+'/'+A.max,W/2,5,'#ffd166','center');
 if(A.pause>0&&A.wave>0&&!A.ended)txt('Vague suivante dans '+Math.ceil(A.pause)+' s',W/2,16,'#b6f09c','center',6);
 let bx=W-8;for(const k of['rayon','brise'])if(A.buff[k]>0){txt(k==='rayon'?'Rayon':'Brise',bx,5,'#ffd166','right',6);bx-=44}
 if(p.rcd>0)bar(6,20,Math.max(1,Math.round(40*(1-p.rcd/A.st.rollCd))),2,1,'#ffd166');
 if(A.boss&&!A.boss.dead&&!A.boss.entering){bar(W/2-90,H-12,180,5,A.boss.hp/A.boss.max,'#ff4a2e');txt(A.boss.name+(A.boss.phase?' · phase '+A.boss.phase:''),W/2,H-22,'#ff6b4a','center',6)}
 txt('Butin '+RES.map(r=>A.loot[r.k]).join(' / ')+(Object.keys(A.boons).length?' · Bénédictions '+Object.values(A.boons).reduce((a,b)=>a+b,0):''),6,H-10,'#c3b3e6','left',6);
}

/* ================= BOUCLE ================= */
let last=performance.now(),tbT=0;
export function step(dt){dt=Math.min(.05,dt);tm+=dt;
 if(ov.hidden){if(scene==='sanct')updSanct(dt);else if(A&&!A.paused){updArena(dt);if(A.won&&!A.over){A.endT-=dt;if(A.endT<=0)endArena(true)}}}
 for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.9;q.vy*=.9;q.t-=dt}parts=parts.filter(q=>q.t>0);
 for(const t of texts){t.t-=dt;t.y-=dt*12}texts=texts.filter(t=>t.t>0);
 tbT-=dt;if(tbT<=0){tbT=.1;if(scene==='arena')renderTb();if(Math.random()<.05)checkAch()}
 if(scene==='sanct')drawSanct();else drawArena();
 if(scene==='arena')for(const t of texts){X.globalAlpha=clamp(t.t,0,1);txt(t.s,t.x,t.y,t.c,'center',t.s.length>30?6:8);X.globalAlpha=1}
 }
export function start(){syncTools();toSanct();titleScreen()}
window.__g={mnPortrait,harvest,fishClick,getFish:()=>fish,P,get G(){return G},get A(){return A},get scene(){return scene},ACT,startArena,endArena,useTool,gauges,processNights,hurt};

/* ================= SPRITES EXTERNES (assets de l'équipe) ================= */
// Redimensionne une image externe à la hauteur du sprite généré qu'elle remplace (même échelle de jeu).
function fitSprite(src,ref,h){const th=h||ref.height,tw=Math.max(1,Math.round(src.width*th/src.height)),c=document.createElement('canvas');c.width=tw;c.height=th;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(src,0,0,tw,th);return c}
function whiteOf(c){const w=document.createElement('canvas');w.width=c.width;w.height=c.height;const x=w.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,w.width,w.height);return w}
/** Remplace un sprite généré par une image chargée par Phaser. Clés : hero.0-3, comp.*, hab.*, art.*, mob.*, villager.0-5, mn. */
export function overrideSprite(key,src,height){const i=key.indexOf('.'),g=i<0?key:key.slice(0,i),k=i<0?'':key.slice(i+1);
 if(g==='mn'){const c=document.createElement('canvas');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);MN_OVERRIDE=c.toDataURL();return true}
 if(g==='hero'&&CONST[+k]){CONST[+k]=CONST[+k].map(f=>fitSprite(src,f,height));return true}
 if(g==='villager'&&VILL[+k]){VILL[+k]=fitSprite(src,VILL[+k],height);return true}
 if(g==='mob'&&IMG[k]){IMG[k]=fitSprite(src,IMG[k],height);IMGW[k]=whiteOf(IMG[k]);return true}
 const T={comp:CSPR,hab:HSPR,art:ASPR}[g];if(T&&T[k]){T[k]=fitSprite(src,T[k],height);return true}
 console.warn('[sprites] clé inconnue : '+key);return false}
/** Liste des clés de sprites remplaçables, avec la hauteur actuelle en pixels de jeu. */
export function spriteKeys(){const o={};CONST.forEach((f,r)=>o['hero.'+r]=f[0].height);for(const k in CSPR)o['comp.'+k]=CSPR[k].height;for(const k in HSPR)o['hab.'+k]=HSPR[k].height;for(const k in ASPR)o['art.'+k]=ASPR[k].height;for(const k in IMG)o['mob.'+k]=IMG[k].height;VILL.forEach((c,i)=>o['villager.'+i]=c.height);o.mn=48;return o}
