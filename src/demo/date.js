/* Demo: datele inventate, calculate față de ziua de azi, ca demo-ul să arate la fel de plin oricând e deschis.
   Niciun nume, telefon, sumă sau rețetă de aici nu e real. */
window.__SEED=(function(){
  const P=n=>String(n).padStart(2,"0"),iso=d=>`${d.getFullYear()}-${P(d.getMonth()+1)}-${P(d.getDate())}`,dmy=d=>`${P(d.getDate())}.${P(d.getMonth()+1)}.${d.getFullYear()}`;
  const azi=new Date();azi.setHours(0,0,0,0);const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),zi=n=>iso(add(azi,n)),ore=h=>new Date(Date.now()-h*36e5).toISOString();
  const luni=add(azi,-((azi.getDay()+6)%7)),B="echipe/DEMODEMODEMODEMODEMO",docs={};
  const tel=n=>"0700 000 "+String(n).padStart(3,"0");
  const ds=f=>"d-"+f.replace(/[^A-Za-z0-9_\-.~:@+]/g,"-").slice(0,150);
  const pune=(k,v)=>{docs[k.startsWith("/")?k.slice(1):B+"/"+k]=v};

  /* ---------- fișa săptămânii ---------- */
  const DA=v=>()=>v,pe=(k,min)=>p=>Math.max(min||1,Math.ceil(p*k));
  const MARFA=[["BAR",DA("da")],["MASA",DA("da")],["PAHARE",pe(3)],["MENIURI",pe(.2)],["SERVETELE",pe(4)],["LEDURI",DA("da")],["PAIE",pe(3)],["JIGGER",DA(3)],["STRAINER",DA(3)],["POURERE",DA(12)],
    ["GHEATA",pe(.6)],["LADA LIME",pe(.02)],["PORTO BUC",pe(.15)],["MENTA",pe(.08)],["ROZMARIN",pe(.05)],["DESHIDRATATE",pe(.02)],["FLORI COMES",pe(.02)],
    ["AURORA",pe(.02)],["ZEFIR",pe(.025)],["BRIZA",pe(.02)],["HUGO",pe(.03)],["PORNSTAR",pe(.02)],["WHISKEY SOUR",pe(.02)],
    ["ALOE 1,5L",pe(.04)],["KINLEY 1,5",pe(.06)],["COLA 1 L",pe(.08)],["CRANBERRY",pe(.03)],["ORANGE",pe(.04)],["MAR VERDE",pe(.03)],["APA MINERALA",pe(.1)],["FRESH LAMAIE",pe(.05)],
    ["VODKA 1L",pe(.05)],["ROM 1L",pe(.03)],["GIN",pe(.05)],["PROSECCO",pe(.1)],["APEROL",pe(.03)],["JAMESON",pe(.025)],["AMARETTO",pe(.015)]];
  const SUS=7,cheie=(L,i)=>"i"+(SUS+1+i)+"_"+L.replace(/[^A-Z0-9]/g,"");
  function fisa(fn,ev){const r=(t,k)=>[t,...ev.map(e=>e[k]??null)];
    return {fileName:fn,aoa:[["",...ev.map(e=>e.n.toUpperCase())],r("NR PERSOANE","p"),["DATA",...ev.map(e=>dmy(e.d))],r("ORA INCEPERE","ora"),r("ECHIPA","ech"),r("TRANSPORT","tr"),r("MENIU SERII","menu"),r("COD CONTRACT","ct"),
      ...MARFA.map(([L,f])=>[L,...ev.map(e=>e.gol?null:f(e.p))]),r("MENTIUNI SPECIALE","obs"),r("PREZENTARE DEPOZIT","dep")]}}
  /* returul unui eveniment trecut: ce s-a întors, la fiecare articol cu cantitate */
  function retur(p,k,note){const items={};MARFA.forEach(([L,f],i)=>{if(i<10)return;const v=f(p);items[cheie(L,i)]=Math.max(0,Math.round(v*(((i*7+k*5)%5)/14)))});return {items,note:note||"",by:"uid-mara",at:ore(60)}}

  const vin=add(luni,4),sam=add(luni,5),dupa=d=>d<azi?azi:d,f0=`Evenimente saptamana ${iso(luni)}.xlsx`;
  const S=[
    {n:"Petrecerea Firma Exemplu",d:dupa(vin),ora:"19:00",dep:"14:00",p:90,ech:"Mara, Radu",tr:"Duba 1, Radu conduce, plecare 15:00",ct:"c3",menu:"Aurora, Hugo, Negroni, Whiskey Sour, Espresso Martini, Luna, Ghimbir Fizz",obs:"- piramidă de shoturi la miezul nopții"},
    {n:"Nunta Ioana si Vlad",d:dupa(sam),ora:"18:00",dep:"12:30",p:140,ech:"Alex, Mara, Teo",tr:"Duba 2, Teo conduce, plecare 13:30",ct:"c1",menu:"Aurora, Zefir, Briza, Aperol Spritz, Hugo, Cuba Libre, Mirador, Luna",obs:"- intrare pe poarta din spate  - fără nuci la garnituri"},
    {n:"Botezul lui Matei",d:dupa(sam),ora:"14:00",p:60,ct:"c2"}];
  const F0=fisa(f0,S);pune("config/evenimente",{json:JSON.stringify(F0),at:ore(20)});
  const semn={by:"uid-mara",at:ore(3)},bif=n=>Object.fromEntries(MARFA.slice(0,n).map(([L],i)=>[cheie(L,i),semn]));
  pune(`checks/${ds(f0)}/events/e1`,{items:bif(MARFA.length)});pune(`checks/${ds(f0)}/events/e2`,{items:bif(14)});
  pune(`privat/sapt-${ds(f0)}`,{checks:{"w:comanda":true,"w:metro":true,"e1:bar":true,"e1:print":true,"e1:wa":true,"w:cod":"DEMA23","e2:bar":true,"e2:wa":true},txt:{"e1:bar":"Barul negru, 3 m","e2:bar":"Barul alb"},note:[{id:"n1",ev:"e2",t:"Mireasa a cerut și un cocktail cu numele lor, fără alcool.",at:ore(26)}]});

  /* ---------- săptămânile trecute ---------- */
  const VECHI=[[1,"Nunta Elena si Tudor",150,"Alex, Radu, Teo","p1","Aniversare Sorin 50",55,"Mara","p2"],[2,"Nunta Bianca si Mihnea",180,"Alex, Mara, Teo","p3","Lansare Atelier Demo",80,"Radu, Ioan","p4"],[4,"Nunta Carla si Dinu",120,"Alex, Mara","p5","Botezul Sofiei",70,"Radu","p6"]],arh=[];
  VECHI.forEach(([w,a,pa,ea,ca,b,pb,eb,cb],i)=>{const l=add(luni,-7*w),fn=`Evenimente saptamana ${iso(l)}.xlsx`,k="arh-"+fn.replace(/[^A-Za-z0-9_.-]+/g,"-").slice(0,120);
    pune("config/"+k,{json:JSON.stringify(fisa(fn,[{n:a,d:add(l,5),ora:"18:00",p:pa,ech:ea,tr:"Duba 1",ct:ca},{n:b,d:add(l,4),ora:"19:00",p:pb,ech:eb,tr:"Duba 2",ct:cb}])),fileName:fn,at:ore(168*w)});
    arh.push({k,fileName:fn,at:ore(168*w),ev:2});pune(`retur/${ds(fn)}/events/e1`,retur(pa,i,"2 pahare sparte"));pune(`retur/${ds(fn)}/events/e2`,retur(pb,i+3))});
  pune("config/arhiva",{list:arh});

  /* ---------- contracte ---------- */
  const ct=(id,x)=>pune("contracte/"+id,{strada:"str. Exemplu",nr:"1",localitate:"SIBIU",judet:"SIBIU",serie:"XX",nrCI:"000000",cnp:"",obiect:"COCKTAIL CATERING",moneda:"EURO",unitate:"/ PERSOANĂ",tva:"fără TVA",ore:"10",semn:"Da",c1:true,c2:true,c3:true,c4:true,
    transport:"inclus",vase:"inclus",avans:"100",monedaAvans:"EURO",plata:"prin transfer",pachetTip:"All you can drink",avansPlatit:false,restPlatit:false,...x});
  const sgn=d=>({signedId:"demo",signedAt:d,signedName:"contract_semnat.pdf"});
  ct("c1",{nume:"IOANA MODEL",locatie:"NUNTA IOANA SI VLAD",dataEv:iso(dupa(sam)),oraEv:"18:00",invitati:"140",pret:"11,9",tel:tel(11),...sgn(zi(-70)),dataContract:zi(-75),avansPlatit:true,avansPlatitLa:zi(-68),avansMet:"transfer",avansSuma:"100",avansMoneda:"EUR",dataRest:zi(8),portalTok:"demo-c1",
    portalResp:{seenAt:ore(90),menu:["Aurora","Zefir","Briza","Aperol Spritz","Hugo","Cuba Libre","Mirador","Luna"],menuIds:["aurora","zefir","briza","aperol-spritz","hugo","cuba-libre","mirador","luna"],obs:"Am vrea barul decorat cu verdeață, ca în pozele voastre.",signedAt:"",nume:"Ioana Model",
      det:{oraStart:"18:00",oraFinal:"03:00",oraMontaj:"14:00",adulti:"132",copii:"8",contact:"Dana, sala de evenimente",bar:"Înăuntru",acces:"Poarta din spate, curent lângă bar",whisky:"Nu",bGin:"Mai mult",bRom:"Normal",bVodca:"Normal",bWhisky:"Normal",bTequila:"Deloc",extra:"Un Mojito fără zahăr",pers:"Da",persNume:"I & V",momente:"Toast cu prosecco la 19:00",alergii:"Nuci, la doi invitați",at:ore(90),by:"client"}},
    notes:[{d:zi(-75),at:ore(1800),t:"Vor un bar vesel, muzică live până la 23. I-a recomandat o prietenă."},{d:zi(-9),at:ore(216),t:"Au confirmat 140 de invitați. Sala permite montajul de la 14:00."}]});
  ct("c2",{nume:"PAVEL EXEMPLU",locatie:"BOTEZUL LUI MATEI",dataEv:iso(dupa(sam)),oraEv:"14:00",invitati:"60",pret:"16,4",tel:tel(12),...sgn(zi(-20)),dataContract:zi(-22),dataRest:zi(7),portalTok:"demo-c2"});
  ct("c3",{nume:"FIRMA EXEMPLU SRL",locatie:"PETRECEREA FIRMA EXEMPLU",dataEv:iso(dupa(vin)),oraEv:"19:00",invitati:"90",pret:"520",unitate:"TOTAL",tva:"+ TVA",barmani:"2",c5:true,pachetTip:"Barmani + consumație",tel:tel(13),...sgn(zi(-30)),dataContract:zi(-33),avansPlatit:true,avansPlatitLa:zi(-29),avansMet:"card",avansSuma:"100",avansMoneda:"EUR",dataRest:zi(12)});
  ct("c4",{nume:"RALUCA PROBA",locatie:"NUNTA RALUCA SI EDI",dataEv:iso(add(sam,28)),oraEv:"18:00",invitati:"170",pret:"10,9",tel:tel(14),...sgn(zi(-12)),dataContract:zi(-15),avansPlatit:true,avansPlatitLa:zi(-11),avansMet:"numerar",dataRest:iso(add(sam,33)),portalTok:"demo-c4"});
  ct("c5",{nume:"CLUBUL DEMO",locatie:"BALUL CLUBULUI",dataEv:iso(add(sam,63)),oraEv:"20:00",invitati:"220",pret:"9,9",tel:tel(15),dataContract:zi(-4),dataRest:iso(add(sam,68))});
  ct("c6",{nume:"ANCA MOSTRA",locatie:"NUNTA ANCA SI PAUL",dataEv:iso(add(sam,147)),oraEv:"17:00",invitati:"130",pret:"11,9",tel:tel(16),...sgn(zi(-6)),dataContract:zi(-8),avansPlatit:true,avansPlatitLa:zi(-5),avansMet:"transfer",dataRest:iso(add(sam,152))});
  ct("c7",{nume:"GEORGE TEST",locatie:"ANIVERSARE GEORGE 40",dataEv:iso(add(sam,91)),oraEv:"20:00",invitati:"50",pret:"17",tel:tel(17),dataContract:zi(-2),dataRest:iso(add(sam,96))});
  const rent=(v,baut,nb,tr,alte)=>{const pers=nb*300,profit=v-baut-pers-tr-alte;return {curs:"5",barmani:String(nb),tarif:"300",transport:String(tr),alte:String(alte),bauturaClient:!baut,costBautura:String(baut||""),calc:{venit:v,bautura:baut,profit,marja:Math.round(profit/v*1000)/1000}}};
  [["p1","ELENA MODEL","NUNTA ELENA SI TUDOR",1,5,150,"11,4",8550,2900,3,250,420,true],["p2","SORIN EXEMPLU","ANIVERSARE SORIN 50",1,4,55,"16,9",4650,1350,1,120,190,false],["p3","BIANCA PROBA","NUNTA BIANCA SI MIHNEA",2,5,180,"10,4",9360,3350,3,300,460,true],
   ["p4","ATELIER DEMO SRL","LANSARE ATELIER DEMO",2,4,80,"520",2600,0,2,150,130,true],["p5","CARLA MOSTRA","NUNTA CARLA SI DINU",4,5,120,"12,4",7440,2480,2,200,350,true],["p6","DORIN TEST","BOTEZUL SOFIEI",4,4,70,"15,4",5390,1750,1,150,220,true]]
   .forEach(([id,nume,loc,w,z,inv,pret,v,b,nb,tr,al,platit],i)=>{const d=add(luni,-7*w+z);ct(id,{nume,locatie:loc,dataEv:iso(d),invitati:String(inv),pret,unitate:b?"/ PERSOANĂ":"TOTAL",pachetTip:b?"All you can drink":"Barmani + consumație",tel:tel(30+i),...sgn(iso(add(d,-60))),dataContract:iso(add(d,-65)),avansPlatit:true,avansPlatitLa:iso(add(d,-58)),avansMet:"transfer",restPlatit:platit,dataRest:iso(add(d,4)),rent:{...rent(v,b,nb,tr,al),invitati:String(inv)},...(w>1?{thanksAt:iso(add(d,3))}:{})})});

  /* ---------- cine a recomandat și evenimente din calendar fără contract ---------- */
  [["c1","Prieten sau coleg","Oana Exemplu",tel(51)],["c2","Client vechi","Elena Model",""],["c4","Locație","Sala Demo",tel(52)],["c6","Locație","Sala Demo",tel(52)],["p1","Locație","Sala Demo",""],["p3","Organizator","Agenția Mostră",tel(53)],["p5","Organizator","Agenția Mostră",""],["p2","Online","",""]]
    .forEach(([id,sursa,recDe,recTel],i)=>{Object.assign(docs[B+"/contracte/"+id],{sursa,recDe,recTel,...(id[0]==="p"||id==="c1"?{recMultAt:ore(24*20)}:{})})});
  const s6=iso(add(sam,147)),f1=[{id:"f-demo",t:"contract demo.pdf"}];
  pune("privat/sezon",{at:ore(20),ign:{},ev:[{id:"g1",n:"Nuntă Sara și Filip 260",d:s6,ora:"18:00",att:[]},{id:"g2",n:"Botez Ema 160",d:s6,ora:"13:00",att:f1},{id:"g3",n:"Aniversare Victor 60",d:iso(add(sam,161)),ora:"20:00",att:f1},{id:"g4",n:"Festival demo 3 barmani",d:iso(add(sam,175)),ora:"",att:[]}]});

  /* ---------- cereri de ofertă ---------- */
  const ld=(id,x)=>pune("/barLead/"+id,x);
  ld("l1",{nume:"Irina Test",tel:tel(41),data:iso(add(sam,180)),loc:"Sibiu, 120 de invitați",at:ore(26),ev:"site-nunti",evn:"Site · Nunți"});
  ld("l2",{nume:"Luca Proba",tel:tel(42),at:ore(3),ev:"sursa-whatsapp",evn:"WhatsApp",rec:"Agenția Mostră"});
  ld("l3",{nume:"Maria Mostra",tel:tel(43),data:iso(add(sam,140)),st:"oferta",at:ore(24*9),contactAt:ore(24*8.9),offer:{pachet:"ai",inv:"100",pp:13.9,total:1390,at:ore(24*5),val:zi(10)}});
  ld("l4",{nume:"Horia Exemplu",tel:tel(44),st:"ct",at:ore(24*16)});
  ld("l5",{nume:"Denisa Model",tel:tel(45),at:ore(24*2),contactAt:ore(30),data:iso(add(sam,200))});

  /* ---------- echipa ---------- */
  const OAM=["Mara","Radu","Teo","Ioan"],conf={Mara:["1","2"],Radu:["1"],Teo:[],Ioan:[]};pune("oameni/uid-paul",{name:"Alex"});
  OAM.forEach((n,i)=>{const days={};for(let w=0;w<9;w++){const s=add(sam,7*w);days[iso(add(s,-1))]=(w+i)%3?"da":"nu";days[iso(s)]=(w+i)%4?"da":"nu"}
    const u="uid-"+n.toLowerCase();pune("oameni/"+u,{name:n});pune("disp/"+u,{name:n,days,conf:Object.fromEntries(conf[n].map(c=>[`${ds(f0)}|${c}`,"da"])),at:ore(40)})});
  pune("privat/echipa",{def:"300",rates:{ALEX:"350"},tel:{MARA:tel(1),RADU:tel(2),TEO:tel(3),IOAN:tel(4),ALEX:tel(5)},pay:{},paid:{}});
  const lu=add(luni,7);lu.setHours(23,59,0,0);pune("coduri/DEMA23",{pana:lu.toISOString(),at:ore(50)});

  /* ---------- marfă ---------- */
  const cnt={"VODKA 1L":6,"ROM 1L":5,GIN:8,PROSECCO:12,APEROL:4,JAMESON:7,AMARETTO:2,"COLA 1 L":14,"KINLEY 1,5":8,ORANGE:9,CRANBERRY:4,"MAR VERDE":10,"APA MINERALA":12,"ALOE 1,5L":7,AURORA:3,ZEFIR:2,BRIZA:5,HUGO:4};
  pune("privat/numarare",{counts:cnt,names:{},at:ore(30),by:"Radu"});
  const pr=s=>s.split(",").map(x=>{const m=x.trim().match(/^(.*) (\d+) (\S+)$/);return {n:m[1],q:+m[2],u:m[3]}});
  pune("config/premixuri",{at:ore(900),map:{AURORA:pr("Zahăr 300 g, Apă 300 ml, Cimbru 10 g"),ZEFIR:pr("Zahăr 250 g, Apă 250 ml, Piure de pere 200 ml"),BRIZA:pr("Zahăr 280 g, Apă 280 ml, Piure de piersici 150 ml"),HUGO:pr("Zahăr 300 g, Apă 250 ml, Sirop de soc 150 ml"),PORNSTAR:pr("Zahăr 250 g, Apă 200 ml, Piure de mango 250 ml"),"WHISKEY SOUR":pr("Zahăr 350 g, Apă 350 ml")}});
  pune("privat/sarcini",{items:[{id:"s1",t:"Spălat paharele de la ultimul eveniment",cat:"depozit",zi:zi(-1),at:ore(70)},{id:"s2",t:"Preparat siropuri pentru weekend",cat:"pregatire",zi:zi(1),at:ore(40)},{id:"s3",t:"Etichete noi pentru lăzi",cat:"altele",at:ore(100)},{id:"s4",t:"Schimbat becul de la reclama luminoasă",cat:"depozit",at:ore(120),done:ore(30)}]});

  /* ---------- bani: 8 luni ---------- */
  pune("privat/bani",{curs:"5",firma:"Firma Demo SRL"});
  for(let m=0;m<8;m++){const items={},b=new Date(azi.getFullYear(),azi.getMonth()-m,1),k=iso(b).slice(0,7),u=m?28:azi.getDate(),f=1+((m*3)%5)/10;let n=0;
    const x=(tip,suma,cat,z,met,nota)=>{const d=Math.min(z,u);items["x"+(++n)]={tip,suma:Math.round(suma*f),moneda:"RON",cat,data:`${k}-${P(d)}`,firma:"Firma Demo SRL",met,nota:nota||"",at:ore(m*700+n)}};
    if(m>1){x("in",8550,"Rest eveniment",5,"transfer","Nuntă, 150 de invitați");x("in",500,"Avans eveniment",6,"card","Rezervare nuntă");x("in",4650,"Rest eveniment",9,"numerar","Aniversare");x("in",2600,"Bar / servicii",14,"transfer","Eveniment de firmă")}
    x("out",4100,"Marfă și alcool",3,"transfer","Furnizor băuturi");x("out",620,"Fructe, gheață",4,"card","Lămâi, mentă, gheață");x("out",2100,"Barmani",8,"transfer","3 evenimente");x("out",540,"Transport și combustibil",7,"card");x("out",900,"Chirie",1,"transfer","Depozit");x("out",350,"Marketing",10,"card");x("out",400,"Contabilitate",12,"transfer")
    /* avansurile și diferențele deja încasate din contracte sunt trecute; rămân două de adăugat, ca să se vadă cum merge */
    Object.entries(docs).forEach(([p,c])=>{const id=(p.match(/\/contracte\/(.+)$/)||[])[1];if(!id)return;
      [["avans",c.avansPlatit&&c.avansPlatitLa,100,"Avans eveniment"],["rest",c.restPlatit&&c.dataRest,0,"Rest eveniment"]].forEach(([t,d,v,cat])=>{
        if(d&&d.startsWith(k)&&!(t==="avans"&&["c4","c6"].includes(id)))items[id+t]={ref:id+"|"+t,tip:"in",suma:v?500:Math.round(c.rent.calc.venit-500),moneda:"RON",cat,data:d,firma:"Firma Demo SRL",met:"transfer",nota:c.locatie.charAt(0)+c.locatie.slice(1).toLowerCase(),at:d}})});
    pune("privat/bani-"+k,{items})}

  /* ---------- feedback, scanări, postări ---------- */
  [[5,"Aurora","Cel mai bun cocktail din seara asta!","Cristi"],[5,"Hugo","Barmani super simpatici.","Oana"],[4,"Zefir","Puțin cam dulce, dar bun.",""],[5,"Aurora","","Dani"],[3,"Cuba Libre","S-a stat la coadă pe la 22.",""],[5,"Mirador","Bun și fără alcool!","Lia"],[5,"Whiskey Sour","",""],[4,"Aperol Spritz","Gheață multă, perfect.","Gabi"]]
    .forEach(([r,ck,msg,nm],i)=>pune("/barFeedback/f"+i,{r,ck,msg,nm,at:ore(24*7+i*.6),ev:i<5?"nunta-elena":"aniversare-sorin",evn:i<5?"Nunta Elena Si Tudor":"Aniversare Sorin 50"}));
  const la=(n,h)=>{const d=add(azi,n);d.setHours(h,0,0,0);return d.getTime()};
  [[1,"Weekendul ăsta turnăm la o nuntă cu 140 de invitați. Voi ce ați bea primul?"],[4,"Cum arată un bar mobil montat în două ore."]].forEach(([n,caption],i)=>pune("/socialCoada/q"+i,{cand:la(n,19),caption,stare:"programat",incercari:0,creat:Date.now(),mic:""}));
  pune("/socialPostate/s1",{postatLa:la(-3,19),caption:"Aurora: gin, aloe și cimbru."});

  pune("privat/firma",{capBar:"3",capCar:"2",capPpl:"6"});
  pune("privat/backup",{at:ore(20)});
  return {docs,user:{email:"demo@exemplu.ro",displayName:"Alex"}};
})();
