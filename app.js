
const {useState,useEffect,useMemo}=React,h=React.createElement;
// brand|model|variant|year|price(lakh, ESTIMATE)|body|fuel|trans|cc|hp|km|colour|status O=official I=imported D=discontinued|featured
const RAW=`Toyota|Corolla Altis|X 1.6 CVT|2025|68|Sedan|Petrol|Automatic|1600|121|0|White|O|1
Toyota|Corolla Cross|Hybrid HEV X|2024|84|SUV|Hybrid|Automatic|1800|120|4000|Silver|O|1
Toyota|Yaris|ATIV X 1.5 CVT|2023|46|Sedan|Petrol|Automatic|1500|107|21000|Grey|D|0
Toyota|Fortuner|Sigma 4 2.8D|2024|130|SUV|Diesel|Automatic|2755|201|0|White|O|1
Toyota|Hilux|Revo GR-S 2.8D|2024|98|Pickup|Diesel|Automatic|2755|201|0|Black|O|0
Toyota|Land Cruiser Prado|TX-L 2.7|2018|250|SUV|Petrol|Automatic|2694|161|58000|Black|I|1
Honda|Civic|RS Turbo|2026|101|Sedan|Petrol|CVT|1500|176|0|Grey|O|1|s3
Honda|City|Aspire 1.5 CVT|2026|60.69|Sedan|Petrol|CVT|1500|119|0|Silver|O|0|s2
Honda|HR-V|e:HEV|2026|92.99|SUV|Hybrid|CVT|1500|131|0|White|O|0|s1
Honda|BR-V|S 1.5|2024|52|SUV|Petrol|CVT|1500|119|0|Red|O|0
Suzuki|Jimny|1.5 AllGrip|2022|88|SUV|Petrol|Manual|1462|102|12000|Green|I|0
Kia|Sportage|Alpha 2.0|2024|72|SUV|Petrol|Automatic|1998|154|0|White|O|1
Kia|Stonic|EX+ 1.4|2024|43|SUV|Petrol|Automatic|1368|93|0|Blue|O|0
Hyundai|Tucson|Ultimate AWD|2024|85|SUV|Petrol|Automatic|1999|155|0|Black|O|0
Hyundai|Elantra|Hybrid|2023|58|Sedan|Hybrid|Automatic|1580|139|9000|Silver|O|0
Hyundai|Sonata|2.0 Turbo|2024|68|Sedan|Petrol|Automatic|1998|180|0|Grey|O|0
Haval|H6|HEV|2024|90|SUV|Hybrid|Automatic|1500|240|0|White|O|1
Haval|Jolion|HEV|2024|62|SUV|Hybrid|Automatic|1500|187|0|Blue|O|0
MG|HS|Trophy 1.5T|2024|68|SUV|Petrol|Automatic|1490|162|0|Red|O|0
MG|ZS EV|Long Range|2023|56|SUV|Electric|Automatic|0|174|14000|White|O|0
Changan|Oshan X7|FutureSense|2024|55|SUV|Petrol|Automatic|1498|188|0|Silver|O|0
BYD|Atto 3|Extended Range|2023|95|SUV|Electric|Automatic|0|201|8000|Grey|O|1
BYD|Seal|Premium AWD|2024|135|Sedan|Electric|Automatic|0|308|0|Blue|O|1
Audi|A4|35 TFSI|2019|95|Sedan|Petrol|Automatic|1984|150|42000|Black|I|0
Audi|Q5|45 TFSI quattro|2021|280|SUV|Petrol|Automatic|1984|261|36000|Grey|I|0
Audi|e-tron GT|quattro|2022|450|Sedan|Electric|Automatic|0|523|18000|Grey|I|1
BMW|3 Series|330i M Sport|2020|220|Sedan|Petrol|Automatic|1998|255|47000|White|I|1
BMW|X5|xDrive40i|2021|420|SUV|Petrol|Automatic|2998|335|39000|Black|I|0
BMW|i4|eDrive40|2022|380|Sedan|Electric|Automatic|0|335|22000|Blue|I|0
Mercedes-Benz|C-Class|C200 AMG Line|2021|245|Sedan|Petrol|Automatic|1496|204|31000|Silver|I|1
Mercedes-Benz|GLC|300 4MATIC|2021|330|SUV|Petrol|Automatic|1991|258|34000|White|I|0
Lexus|NX|300h|2019|195|SUV|Hybrid|Automatic|2494|194|52000|Grey|I|0
Lexus|RX|350 F Sport|2019|285|SUV|Petrol|Automatic|3456|295|49000|Black|I|0
Lexus|LX|570|2018|500|SUV|Petrol|Automatic|5663|383|61000|White|I|1
Porsche|Macan|2.0 Turbo|2020|400|SUV|Petrol|Automatic|1984|248|33000|Grey|I|0
Land Rover|Defender|110 P400|2021|470|SUV|Petrol|Automatic|2996|395|28000|Green|I|1
Land Rover|Range Rover Evoque|P250 R-Dynamic|2020|270|SUV|Petrol|Automatic|1997|247|40000|White|I|0
Honda|Civic|Oriel 1.5 Turbo|2026|88.34|Sedan|Petrol|CVT|1500|176|0|Silver|O|0|s3
Honda|City|1.2L CVT|2026|47.37|Sedan|Petrol|CVT|1199|89|0|White|O|0|s2
Toyota|Corolla Altis|Grande X 1.8|2025|78|Sedan|Petrol|Automatic|1798|138|0|Black|O|0
Toyota|Corolla Cross|1.8 Petrol|2024|70|SUV|Petrol|Automatic|1798|138|0|Grey|O|0
Toyota|Fortuner|Legender 2.8D|2024|155|SUV|Diesel|Automatic|2755|201|0|Black|O|0
Toyota|Harrier|Z 2.0|2020|98|SUV|Petrol|Automatic|1986|171|45000|White|I|0
Honda|Vezel|Hybrid Z|2020|60|SUV|Hybrid|Automatic|1496|130|52000|Silver|I|0
Hyundai|Santa Fe|Hybrid 1.6T|2025|150|SUV|Hybrid|Automatic|1598|215|0|Grey|O|0
Kia|Sportage|L HEV|2026|95|SUV|Hybrid|Automatic|1598|227|0|Blue|O|0
Kia|Sorento|HEV|2026|120|SUV|Hybrid|Automatic|1598|230|0|Black|O|0
Jaecoo|J7|PHEV|2026|80|SUV|Hybrid|Automatic|1500|245|0|White|O|0
MG|HS|PHEV|2025|85|SUV|Hybrid|Automatic|1490|258|0|Silver|O|0
BYD|Sealion 6|DM-i|2025|82|SUV|Hybrid|Automatic|1500|321|0|Grey|O|0
Hyundai|Ioniq 5|RWD Long Range|2023|110|SUV|Electric|Automatic|0|214|16000|White|I|0
BMW|X3|xDrive30i|2021|270|SUV|Petrol|Automatic|1998|248|38000|Grey|I|0
Mercedes-Benz|A-Class|A200 Sedan|2020|160|Sedan|Petrol|Automatic|1332|161|44000|Black|I|0
Audi|Q3|35 TFSI|2021|150|SUV|Petrol|Automatic|1395|150|35000|Silver|I|0
Porsche|Cayenne|3.0 V6|2019|350|SUV|Petrol|Automatic|2995|335|55000|Black|I|0
Land Rover|Discovery Sport|P250 SE|2020|260|SUV|Petrol|Automatic|1997|247|41000|Grey|I|0
Lexus|ES|300h|2019|205|Sedan|Hybrid|Automatic|2487|215|48000|Silver|I|0`;
const ST={O:"Official PK",I:"Imported used",D:"Discontinued"};
const SRCS={s1:["DailyPakistan, 26 Sep 2026","https://en.dailypakistan.com.pk/26-Sep-2026/honda-hr-v-ehev-toyota-corolla-cross-new-prices-in-pakistan-after-gst-cut"],s2:["DailyPakistan, 13 Jul 2026","https://en.dailypakistan.com.pk/13-Jul-2026/new-honda-car-prices-in-pakistan-after-tax-revision"],s3:["DailyPakistan Honda Civic price list (date not shown)","https://en.dailypakistan.com.pk/?p=332728"]};
const CARS=RAW.split("\n").map((l,i)=>{const p=l.split("|");return{id:i+1,brand:p[0],model:p[1],variant:p[2],year:+p[3],price:+p[4],body:p[5],fuel:p[6],trans:p[7],cc:+p[8],hp:+p[9],km:+p[10],color:p[11],st:p[12],feat:p[13]==="1",src:p[14]||""}});
const name=c=>c.brand+" "+c.model, full=c=>c.year+" "+name(c)+" "+c.variant;
const fmt=l=>l>=100?"Rs. "+(l/100).toFixed(2).replace(/\.?0+$/,"")+" Crore":"Rs. "+l+" Lakh";
const uniq=a=>[...new Set(a)].sort();
const BRANDS=uniq(CARS.map(c=>c.brand)),BODIES=uniq(CARS.map(c=>c.body)),FUELS=uniq(CARS.map(c=>c.fuel)),TRANS=uniq(CARS.map(c=>c.trans)),YEARS=uniq(CARS.map(c=>c.year));
const F0={q:"",brand:"",model:"",min:"",max:"",year:"",body:"",fuel:"",trans:"",cc:"",hp:"",km:"",st:""};
const CCR={a:["Electric (no engine)",0,0],b:["Up to 1500 cc",1,1500],c:["1501–2000 cc",1501,2000],d:["2001–3000 cc",2001,3000],e:["Above 3000 cc",3001,99999]};
const COL={White:"#eceae6",Black:"#26282b",Silver:"#b9bdc3",Grey:"#6f747b",Blue:"#2c4a7a",Red:"#8b2a2a",Green:"#2f5b46"};
const MODS=b=>uniq(CARS.filter(c=>!b||c.brand===b).map(c=>c.model));
function apply(f,list){const q=f.q.toLowerCase();return list.filter(c=>{if(q&&!(name(c)+" "+c.variant).toLowerCase().includes(q))return false;
if(f.brand&&c.brand!==f.brand)return false;if(f.model&&c.model!==f.model)return false;if(f.min&&c.price<+f.min)return false;if(f.max&&c.price>+f.max)return false;
if(f.year&&c.year<+f.year)return false;if(f.body&&c.body!==f.body)return false;if(f.fuel&&c.fuel!==f.fuel)return false;if(f.trans&&c.trans!==f.trans)return false;
if(f.cc){const r=CCR[f.cc];if(c.cc<r[1]||c.cc>r[2])return false}if(f.hp&&c.hp<+f.hp)return false;if(f.km!==""&&c.km>+f.km)return false;if(f.st&&c.st!==f.st)return false;return true})}
const SORTS={pa:["Price: Low to High",(a,b)=>a.price-b.price],pd:["Price: High to Low",(a,b)=>b.price-a.price],yn:["Newest model year",(a,b)=>b.year-a.year],yo:["Oldest model year",(a,b)=>a.year-b.year],hp:["Highest horsepower",(a,b)=>b.hp-a.hp],km:["Lowest mileage",(a,b)=>a.km-b.km],az:["Alphabetical A–Z",(a,b)=>full(a).slice(5).localeCompare(full(b).slice(5))]};
function useLS(k,d){const[v,s]=useState(()=>{try{const x=localStorage.getItem(k);return x?JSON.parse(x):d}catch(e){return d}});useEffect(()=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},[v]);return[v,s]}
const Ico=({d,s=18})=>h("svg",{width:s,height:s,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":true},h("path",{d}));
const P={heart:"M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.7 0-3 .8-4.500 2.500C10.500 3.800 9.200 3 7.500 3A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4 3 5.500l7 7Z",up:"m18 15-6-6-6 6",x:"M18 6 6 18M6 6l12 12",share:"M4 12v8h16v-8M16 6l-4-4-4 4M12 2v13",wa:"M21 12a9 9 0 0 1-13.400 7.800L3 21l1.300-4.400A9 9 0 1 1 21 12Z",menu:"M3 6h18M3 12h18M3 18h18"};
// Photo component: reads URLs from window.CAR_IMAGES (images.js). Falls back to a plain notice panel, never a drawing.
function photoFor(c,view){const M=window.CAR_IMAGES||{},k=view==="cabin"?"interior":view,a=M[[c.brand,c.model,c.variant,c.year].join("|")]||{},b=M[c.brand+"|"+c.model]||{};return{src:a[k]||b[k]||"",credit:a["credit_"+k]||b["credit_"+k]||a.credit||b.credit||""}}
function Img({c,view="front",cap=true}){const p=photoFor(c,view),[bad,setBad]=useState(false);useEffect(()=>{setBad(false)},[p.src]);const ok=p.src&&!bad;
return h("div",{className:"im"},ok?h("img",{src:p.src,alt:name(c)+" "+view+" view",loading:"lazy",referrerPolicy:"no-referrer",onError:()=>setBad(true)}):h("div",{className:"ph",role:"img","aria-label":"Photograph not available for "+name(c)},h("b",null,name(c)),h("span",null,"Photograph not available")),cap&&ok&&p.credit&&h("span",{className:"cap"},p.credit))}
function Card({c,S,go}){const fv=S.favs.includes(c.id),cp=S.cmp.includes(c.id);
return h("article",{className:"card"},h("div",{style:{position:"relative"},onClick:()=>go("car-"+c.id)},h(Img,{c}),h("span",{className:"bd "+c.st},ST[c.st]),
h("button",{className:"ic"+(fv?" on":""),"aria-label":fv?"Remove from favourites":"Add to favourites","aria-pressed":fv,onClick:e=>{e.stopPropagation();S.togF(c.id)}},h(Ico,{d:P.heart}))),
h("div",{className:"cb"},h("a",{href:"#car-"+c.id,style:{fontWeight:600}},name(c)),h("span",{className:"mu"},c.variant+" · "+c.year),h("span",{className:"pr"},fmt(c.price)),h("span",{className:"est"},c.src?"Reported ex-factory price · see source":"Estimated reference price · Sample listing"),
h("div",{className:"spg"},[[c.hp+" hp","Power"],[c.fuel,"Fuel"],[c.km?(c.km/1000)+"k km":"New","Mileage"]].map(a=>h("div",{key:a[1]},h("b",null,a[0]),h("span",null,a[1])))),h("span",{className:"mu"},c.trans+" · "+(c.cc?c.cc+" cc":"Electric motor")),
h("div",{className:"row",style:{marginTop:"auto",paddingTop:8}},h("button",{className:"btn o sm",onClick:()=>go("car-"+c.id)},"View details"),h("button",{className:"btn o sm","aria-pressed":cp,onClick:()=>S.togC(c.id)},cp?"Remove compare":"Compare"))))}
const Grid=({list,S,go})=>h("div",{className:"grid"},list.map(c=>h(Card,{key:c.id,c,S,go})));
const Sec=({t,sub,children,act})=>h("section",{className:"sec"},h("div",{className:"w"},h("div",{className:"row sp",style:{marginBottom:18,alignItems:"flex-end"}},h("div",null,h("h2",null,t),sub&&h("div",{className:"mu"},sub)),act),children));
function Search({onPick,dark}){const[q,setQ]=useState(""),[o,setO]=useState(false);
const sg=useMemo(()=>{if(!q)return[];const s=q.toLowerCase();return uniq(CARS.map(name)).filter(n=>n.toLowerCase().includes(s)).slice(0,6)},[q]);
return h("div",{className:"sb"},h("input",{value:q,placeholder:"Search brand or model, e.g. Corolla, BYD","aria-label":"Search cars",onChange:e=>{setQ(e.target.value);setO(true)},onKeyDown:e=>{if(e.key==="Enter"){setO(false);onPick(q)}},onBlur:()=>setTimeout(()=>setO(false),150)}),
o&&sg.length>0&&h("div",{className:"sug",role:"listbox"},sg.map(n=>h("button",{key:n,onMouseDown:()=>{setQ(n);onPick(n)}},n))))}
function Home({S,go,setF}){const[hb,sB]=useState(""),[hm,sM]=useState("");const bud=[["Under Rs. 60 Lakh",0,60],["Rs. 60 – 100 Lakh",60,100],["Rs. 1 – 2 Crore",100,200],["Rs. 2 – 5 Crore",200,500]];
const to=f=>{setF({...F0,...f});go("explore")};
return h("div",null,h("div",{className:"hero"},h("div",{className:"w g"},h("div",null,h("h1",null,"Find the right car in Pakistan, from Rs. 40 Lakh to Rs. 5 Crore"),h("p",null,"Browse officially sold models and imported used vehicles side by side, with the market status clearly marked on every listing."),h("div",{className:"stats"},[[CARS.length,"Sample listings"],[BRANDS.length,"Brands"],["Rs. 40L–5Cr","Price range"]].map(a=>h("div",{key:a[1]},h("b",null,a[0]),h("span",null,a[1])))),
h(Search,{onPick:q=>to({q})}),h("div",{className:"qs"},h("select",{"aria-label":"Brand",value:hb,onChange:e=>sB(e.target.value)},h("option",{value:""},"Any brand"),BRANDS.map(b=>h("option",{key:b},b))),
h("select",{"aria-label":"Budget",value:hm,onChange:e=>sM(e.target.value)},h("option",{value:""},"Any budget"),bud.map((b,i)=>h("option",{key:i,value:i},b[0]))),
h("button",{className:"btn",onClick:()=>to({brand:hb,...(hm!==""?{min:bud[hm][1]||"",max:bud[hm][2]}:{})})},"Search"))),
h("div",{className:"stage"},h(Img,{c:CARS[27],cap:false}),null))),
h(Sec,{t:"Featured vehicles",act:h("button",{className:"btn o sm",onClick:()=>go("explore")},"Explore all cars")},h(Grid,{list:CARS.filter(c=>c.feat).slice(0,8),S,go})),
h("div",{style:{background:"var(--sf)"}},h(Sec,{t:"Cars by budget"},h("div",{className:"pills"},bud.map(b=>h("button",{key:b[0],className:"pill",onClick:()=>to({min:b[1]||"",max:b[2]})},h("h3",null,b[0]),h("span",{className:"mu"},apply({...F0,min:b[1]||"",max:b[2]},CARS).length+" listings")))))),
h(Sec,{t:"Popular brands"},h("div",{className:"pills"},BRANDS.map(b=>h("button",{key:b,className:"pill",onClick:()=>to({brand:b})},h("b",null,b),h("div",{className:"mu"},CARS.filter(c=>c.brand===b).length+" listed"))))),
h("div",{style:{background:"var(--sf)"}},h(Sec,{t:"Cars by body type"},h("div",{className:"pills"},BODIES.map(b=>h("button",{key:b,className:"pill",onClick:()=>to({body:b})},h("h3",null,b),h("span",{className:"mu"},CARS.filter(c=>c.body===b).length+" listings")))))),
h(Sec,{t:"Electric and hybrid",act:h("button",{className:"btn o sm",onClick:()=>to({fuel:"Electric"})},"Electric only")},h(Grid,{list:CARS.filter(c=>c.fuel!=="Petrol"&&c.fuel!=="Diesel").slice(0,4),S,go})),
h(Sec,{t:"Luxury collection",sub:"Rs. 2.5 Crore and above"},h(Grid,{list:CARS.filter(c=>c.price>=250).slice(0,4),S,go})),
h(Sec,{t:"Latest additions"},h(Grid,{list:CARS.slice(-4).reverse(),S,go})),
S.recent.length>0&&h(Sec,{t:"Recently viewed"},h(Grid,{list:S.recent.map(i=>CARS.find(c=>c.id===i)).filter(Boolean).slice(0,4),S,go})),
h("div",{style:{background:"var(--sf)"}},h(Sec,{t:"Why choose Meridian"},h("div",{className:"pills"},[["Clear market status","Every listing is marked Official PK, Imported used or Discontinued."],["Honest pricing","All prices are estimated reference prices, never presented as live asking prices."],["Side-by-side compare","Put up to three cars next to each other and see the differences."],["Saved on your device","Favourites and comparisons stay in this browser."]].map(a=>h("div",{key:a[0],className:"pill"},h("h3",null,a[0]),h("div",{className:"mu"},a[1])))))),
h(Sec,{t:"What buyers say",sub:"Illustrative examples only – not real customer reviews."},h("div",{className:"pills"},[["“Comparing the hybrids in one table saved me an afternoon.”","Sample buyer, Lahore"],["“I could see straight away which cars were imported.”","Sample buyer, Karachi"],["“Filters made a Rs. 1 Crore budget easy to work with.”","Sample buyer, Islamabad"]].map(a=>h("div",{key:a[0],className:"pill"},a[0],h("div",{className:"mu",style:{marginTop:8}},a[1]))))),
h(Newsletter))}
function Newsletter(){const[e,sE]=useState(""),[d,sD]=useState(""),[er,sEr]=useState("");
return h("div",{className:"nlb"},h("div",{className:"w",style:{padding:"56px 24px"}},h("h2",null,"Get new listings by email"),h("p",{style:{color:"#b9bdc3"}},"Demo form: nothing is sent or stored."),
d?h("div",{role:"status"},d):h("div",null,h("div",{className:"nl"},h("input",{type:"email",value:e,"aria-label":"Email",placeholder:"you@example.com",onChange:x=>sE(x.target.value)}),h("button",{className:"btn",onClick:()=>{/^\S+@\S+\.\S+$/.test(e)?(sD("Thanks. This is a demo, so no subscription was created."),sEr("")):sEr("Enter a valid email address.")}},"Subscribe")),er&&h("div",{className:"err",style:{color:"#e99"}},er))))}
function Filters({f,setF,onApply,onClear,open,close}){const u=(k,v)=>setF(p=>({...p,[k]:v,...(k==="brand"?{model:""}:{})}));
const S=(k,l,opts,lab)=>h("label",null,l,h("select",{value:f[k],onChange:e=>u(k,e.target.value)},h("option",{value:""},"Any"),opts.map(o=>Array.isArray(o)?h("option",{key:o[0],value:o[0]},o[1]):h("option",{key:o,value:o},o))));
return h("aside",{className:"fp"+(open?" open":""),"aria-label":"Filters"},h("div",{className:"row sp"},h("h3",null,"Filters"),h("button",{className:"fb btn o sm",onClick:close,"aria-label":"Close filters"},h(Ico,{d:P.x}))),
h("label",null,"Search",h("input",{type:"search",placeholder:"Brand, model or variant",value:f.q,onChange:e=>u("q",e.target.value),onKeyDown:e=>{if(e.key==="Enter")onApply()}})),S("brand","Brand",BRANDS),S("model","Model",MODS(f.brand)),
h("div",{className:"row"},h("label",null,"Min price (Lakh)",h("input",{type:"number",min:0,value:f.min,onChange:e=>u("min",e.target.value)})),h("label",null,"Max price (Lakh)",h("input",{type:"number",min:0,value:f.max,onChange:e=>u("max",e.target.value)}))),
S("year","Model year from",YEARS.map(y=>y).reverse()),S("body","Body type",BODIES),S("fuel","Fuel type",FUELS),S("trans","Transmission",TRANS),
S("cc","Engine capacity",Object.entries(CCR).map(([k,v])=>[k,v[0]])),S("hp","Minimum horsepower",[[100,"100+ hp"],[150,"150+ hp"],[200,"200+ hp"],[300,"300+ hp"]]),
S("km","Maximum mileage",[[0,"New (0 km)"],[20000,"Up to 20,000 km"],[40000,"Up to 40,000 km"],[60000,"Up to 60,000 km"]]),S("st","Market status",Object.entries(ST)),
h("button",{className:"btn",onClick:onApply},"Apply filters"),h("button",{className:"btn o",onClick:onClear},"Clear all filters"))}
function Explore({S,go,flt,setF,onlyFav}){const[d,setD]=useState(flt),[so,setSo]=useState("pa"),[dr,setDr]=useState(false),[ld,setLd]=useState(true);
useEffect(()=>{setD(flt)},[flt]);useEffect(()=>{document.body.style.overflow=dr?"hidden":"";const k=e=>{if(e.key==="Escape")setDr(false)};addEventListener("keydown",k);return()=>{document.body.style.overflow="";removeEventListener("keydown",k)}},[dr]);useEffect(()=>{setLd(true);const t=setTimeout(()=>setLd(false),350);return()=>clearTimeout(t)},[flt,so,onlyFav]);
const list=useMemo(()=>apply(flt,onlyFav?CARS.filter(c=>S.favs.includes(c.id)):CARS).sort(SORTS[so][1]),[flt,so,onlyFav,S.favs]);
const L={q:"Search",brand:"Brand",model:"Model",min:"Min Rs. ",max:"Max Rs. ",year:"From ",body:"",fuel:"",trans:"",cc:"",hp:"HP ≥ ",km:"Km ≤ ",st:""};
const chips=Object.entries(flt).filter(([k,v])=>v!=="").map(([k,v])=>[k,(L[k]&&k!=="q"?L[k]+" ":k==="q"?"“":"")+(k==="cc"?CCR[v][0]:k==="st"?ST[v]:k==="min"||k==="max"?v+" Lakh":v)+(k==="q"?"”":"")]);
return h("div",{className:"w sec"},h("h2",null,onlyFav?"Your favourites":"Explore cars"),
h("div",{className:"lay",style:{marginTop:16}},h(Filters,{f:d,setF:setD,open:dr,close:()=>setDr(false),onApply:()=>{setF(d);setDr(false)},onClear:()=>{setD(F0);setF(F0);setDr(false)}}),dr&&h("div",{className:"sc",onClick:()=>setDr(false)}),
h("div",null,h("div",{className:"tb"},h("div",{role:"status"},h("b",null,list.length)," matching "+(list.length===1?"vehicle":"vehicles")),h("div",{className:"row"},h("button",{className:"fb btn o sm",onClick:()=>setDr(true)},"Filters"),h("label",{className:"mu"},"Sort ",h("select",{value:so,onChange:e=>setSo(e.target.value)},Object.entries(SORTS).map(([k,v])=>h("option",{key:k,value:k},v[0])))))),
chips.length>0&&h("div",{className:"chips",style:{marginBottom:14}},chips.map(([k,t])=>h("span",{key:k,className:"chip"},t,h("button",{"aria-label":"Remove filter "+t,onClick:()=>setF({...flt,[k]:"",...(k==="brand"?{model:""}:{})})},"×")))),
ld?h("div",{className:"grid"},[1,2,3].map(i=>h("div",{key:i,className:"sk"}))):list.length?h(Grid,{list,S,go}):h("div",{className:"em"},h("h3",null,onlyFav?"No favourites yet":"No cars match these filters"),h("p",{className:"mu"},onlyFav?"Tap the heart on any car to save it here.":"Widen the price range or remove a filter."),h("button",{className:"btn",onClick:()=>{setF(F0);setD(F0)}},"Clear all filters")))))}
function Detail({id,S,go}){const c=CARS.find(x=>x.id===id),[v,sV]=useState("front");useEffect(()=>{if(c)S.view(c.id)},[id]);
if(!c)return h("div",{className:"w sec"},h("div",{className:"em"},h("h3",null,"Vehicle not found"),h("p",{className:"mu"},"This listing does not exist or was removed."),h("button",{className:"btn",onClick:()=>go("explore")},"Back to all cars")));
const fv=S.favs.includes(c.id),msg="Hello, I am interested in the "+full(c)+" listed on Meridian Motors at "+fmt(c.price)+(c.src?" (reported price, please confirm). ":" (estimated reference price). ")+"Is it available?";
const share=async()=>{const u=location.href;try{if(navigator.share){await navigator.share({title:full(c),url:u});return}}catch(e){if(e&&e.name==="AbortError")return}
try{await navigator.clipboard.writeText(u);S.toast("Link copied");return}catch(e){}
try{const t=document.createElement("textarea");t.value=u;t.style.position="fixed";t.style.opacity="0";document.body.appendChild(t);t.select();const ok=document.execCommand("copy");document.body.removeChild(t);S.toast(ok?"Link copied":"Copy the link from the address bar")}catch(e){S.toast("Copy the link from the address bar")}};
const sim=CARS.filter(x=>x.id!==c.id&&x.body===c.body&&Math.abs(x.price-c.price)<=c.price*.35).slice(0,3),rel=CARS.filter(x=>x.id!==c.id&&x.brand===c.brand&&!sim.includes(x)).slice(0,3);
const pc=[c.fuel==="Electric"?"No petrol or diesel costs":c.fuel==="Hybrid"?"Hybrid powertrain":c.hp>=250?"High power output":"Everyday practicality",c.km===0?"Zero mileage listing":"Pre-owned: check service history"],cn=[c.st==="I"?"Imported: parts and service depend on specialists":c.st==="D"?"Model discontinued in Pakistan":"Verify variant pricing with the official dealer",c.fuel==="Electric"?"Check charging access and battery warranty":"Verify exact specifications before buying"];
const R=[["Brand",c.brand],["Model",c.model],["Variant",c.variant],["Model year",c.year],["Body type",c.body],["Fuel type",c.fuel],["Transmission",c.trans],["Engine capacity",c.cc?c.cc+" cc":"Electric motor"],["Horsepower",c.hp+" hp (sample value)"],["Mileage",c.km?c.km.toLocaleString()+" km":"0 km (new)"],["Exterior colour",c.color],["Market status",ST[c.st]]];
return h("div",{className:"w sec"},h("button",{className:"btn o sm",onClick:()=>go("explore")},"Back to cars"),h("div",{className:"det",style:{marginTop:14}},
h("div",null,h(Img,{c,view:v}),h("div",{className:"th"},["front","rear","side","interior"].map(x=>h("button",{key:x,className:v===x?"on":"","aria-label":x+" view",onClick:()=>sV(x)},h(Img,{c,view:x,cap:false}))))),
h("div",{className:"pan"},h("span",{className:"chip",style:{width:"fit-content"}},ST[c.st]),h("h2",null,name(c)),h("div",{className:"mu"},c.variant+" · "+c.year),h("div",{style:{fontSize:26,fontWeight:600}},fmt(c.price)),c.src?h("div",{className:"est"},"Reported ex-factory price (not on-road) from ",h("a",{href:SRCS[c.src][1],target:"_blank",rel:"noopener",style:{textDecoration:"underline"}},SRCS[c.src][0]),". Prices change often; confirm with the distributor."):h("div",{className:"est"},"Estimated reference price. Sample listing, not a live asking price."),
h("div",{className:"row",style:{flexWrap:"wrap"}},h("a",{className:"btn",href:"https://wa.me/?text="+encodeURIComponent(msg),target:"_blank",rel:"noopener"},"WhatsApp inquiry"),h("button",{className:"btn o",onClick:()=>go("contact")},"Contact us"),h("button",{className:"btn o","aria-pressed":fv,onClick:()=>S.togF(c.id)},fv?"Saved":"Add to favourites"),h("button",{className:"btn o",onClick:share},"Share"),h("button",{className:"btn o",onClick:()=>S.togC(c.id)},S.cmp.includes(c.id)?"Remove compare":"Compare")),
h("div",{className:"note"},"Photographs are shown only where a source has been added and may not match this exact variant or year. Specifications are sample values and are not verified. Confirm with an official dealer."))),
h("div",{className:"det",style:{marginTop:30}},h("div",{className:"ov"},h("h3",{style:{marginBottom:8}},"Specifications"),h("table",{className:"tbl"},h("tbody",null,R.map(r=>h("tr",{key:r[0]},h("th",null,r[0]),h("td",null,r[1])))))),
h("div",null,h("h3",{style:{marginBottom:8}},"Overview"),h("p",null,full(c)+" is shown as a sample listing in the "+c.body.toLowerCase()+" segment. Market status: "+ST[c.st]+"."),h("p",{className:"mu"},"Detailed features (interior, exterior, safety, infotainment, comfort, dimensions and fuel economy) are not shown because they have not been verified for this variant."),
h("h3",null,"Pros"),h("ul",null,pc.map(x=>h("li",{key:x},x))),h("h3",null,"Cons"),h("ul",null,cn.map(x=>h("li",{key:x},x))),h("p",{className:"mu"},"Available colour in this listing: "+c.color))),
sim.length>0&&h(Sec,{t:"Similar vehicles"},h(Grid,{list:sim,S,go})),rel.length>0&&h(Sec,{t:"More from "+c.brand},h(Grid,{list:rel,S,go})))}
function Compare({S,go}){const L=S.cmp.map(i=>CARS.find(c=>c.id===i)).filter(Boolean);
const rows=[["Price",c=>fmt(c.price),c=>c.price,"min"],["Model year",c=>c.year,c=>c.year,"max"],["Market status",c=>ST[c.st]],["Price basis",c=>c.src?"Reported (sourced)":"Estimate"],["Engine",c=>c.cc?c.cc+" cc":"Electric motor"],["Horsepower",c=>c.hp+" hp",c=>c.hp,"max"],["Fuel type",c=>c.fuel],["Transmission",c=>c.trans],["Mileage",c=>c.km?c.km.toLocaleString()+" km":"0 km",c=>c.km,"min"],["Body type",c=>c.body]];
const nv=["Torque","Dimensions","Ground clearance","Seating capacity","Safety features","Technology","Comfort features"];
return h("div",{className:"w sec"},h("h2",null,"Compare vehicles"),h("p",{className:"mu"},"Select up to three. Rows where cars differ are highlighted; the best value is in green."),
h("div",{className:"row",style:{margin:"12px 0"}},h("select",{"aria-label":"Add a vehicle",value:"",disabled:L.length>=3,onChange:e=>e.target.value&&S.togC(+e.target.value),style:{padding:9,borderRadius:6,border:"1px solid var(--ln)",background:"var(--sf)"}},h("option",{value:""},L.length>=3?"Maximum of three selected":"Add a vehicle…"),CARS.filter(c=>!S.cmp.includes(c.id)).map(c=>h("option",{key:c.id,value:c.id},full(c)+" "+c.variant))),L.length>0&&h("button",{className:"btn o sm",onClick:S.clrC},"Clear all")),
L.length<2?h("div",{className:"em"},h("h3",null,"Pick at least two cars"),h("p",{className:"mu"},"Use Compare on any car card, or add vehicles above."),h("button",{className:"btn",onClick:()=>go("explore")},"Browse cars")):
h("div",{className:"ov"},h("table",{className:"tbl"},h("thead",null,h("tr",null,h("th",null),L.map(c=>h("th",{key:c.id,style:{color:"var(--tx)"}},h("a",{href:"#car-"+c.id},full(c)),h("div",null,h("button",{className:"btn o sm",onClick:()=>S.togC(c.id)},"Remove"))))),),
h("tbody",null,rows.map(r=>{const vals=L.map(c=>String(r[1](c))),df=new Set(vals).size>1,nums=r[2]?L.map(r[2]):null,best=nums&&df?(r[3]==="min"?Math.min(...nums):Math.max(...nums)):null;
return h("tr",{key:r[0],className:df?"df":""},h("th",null,r[0]),L.map((c,i)=>h("td",{key:c.id,className:nums&&best!==null&&nums[i]===best?"best":""},vals[i])))}),
nv.map(n=>h("tr",{key:n},h("th",null,n),L.map(c=>h("td",{key:c.id,className:"mu"},"Not verified")))))))) }
function Contact(){const[f,sF]=useState({n:"",e:"",p:"",m:""}),[er,sE]=useState({}),[ok,sO]=useState(false);
const sub=()=>{const x={};if(f.n.trim().length<2)x.n="Enter your name.";if(!/^\S+@\S+\.\S+$/.test(f.e))x.e="Enter a valid email address.";if(f.p&&!/^[+\d\s-]{10,15}$/.test(f.p))x.p="Enter a valid phone number.";if(f.m.trim().length<10)x.m="Write at least 10 characters.";sE(x);if(!Object.keys(x).length)sO(true)};
const I=(k,l,t)=>h("label",{className:"mu",style:{display:"grid",gap:3}},l,t==="ta"?h("textarea",{rows:4,value:f[k],onChange:e=>sF({...f,[k]:e.target.value})}):h("input",{type:t||"text",value:f[k],onChange:e=>sF({...f,[k]:e.target.value})}),er[k]&&h("span",{className:"err",role:"alert"},er[k]));
return h("div",{className:"w sec"},h("h2",null,"Contact"),ok?h("div",{className:"em",role:"status"},h("h3",null,"Message validated"),h("p",{className:"mu"},"This is a demo site, so nothing was sent. Meridian Motors is a concept brand with no real dealership.")):h("div",{className:"fm",style:{marginTop:14}},I("n","Full name"),I("e","Email","email"),I("p","Phone (optional)","tel"),I("m","Message","ta"),h("button",{className:"btn",onClick:sub},"Send message")))}
function About(){return h("div",{className:"w sec",style:{maxWidth:760}},h("h2",null,"About Meridian Motors"),h("p",null,"Meridian Motors is a concept brand for a premium car marketplace focused on Pakistan. It is a design and functionality demonstration, not a real dealership, and has no manufacturer or dealer partnerships."),
h("div",{className:"note"},"All listings are sample data. Prices are estimated reference prices in PKR, not live asking prices, except a few listings that show a reported ex-factory price with a source link. Specs are sample values throughout. Specifications are not verified for exact variants and model years. No live inventory or customer reviews are included. Photographs, where shown, may not match the exact variant."),
h("h3",{style:{margin:"20px 0 6px"}},"Where to verify real information"),h("ul",null,["PakWheels.com for current listings and market prices","Official websites of Toyota (Indus Motor), Honda Atlas, Pak Suzuki, Kia Lucky Motors, Hyundai Nishat, Haval, MG, Changan and BYD Pakistan distributors","Manufacturer global sites for imported models"].map(x=>h("li",{key:x},x))),h("p",{className:"mu"},"These sources were not scraped for this page; they are the places to confirm figures."))}
function App(){const[route,setR]=useState(location.hash.slice(1)),[menu,sM]=useState(false),[flt,setF]=useState(F0),[ld,sLd]=useState(true),[tt,sT]=useState(""),[top,sTop]=useState(false);
const[favs,sFav]=useLS("mm_fav",[]),[cmp,sCmp]=useLS("mm_cmp",[]),[recent,sRec]=useLS("mm_recent",[]);
useEffect(()=>{const f=()=>{setR(location.hash.slice(1));sM(false);window.scrollTo(0,0)},s=()=>sTop(scrollY>500);addEventListener("hashchange",f);addEventListener("scroll",s);const t=setTimeout(()=>sLd(false),450);return()=>{removeEventListener("hashchange",f);removeEventListener("scroll",s);clearTimeout(t)}},[]);
const toast=m=>{sT(m);setTimeout(()=>sT(""),2000)},go=r=>{location.hash=r};
const S={favs,cmp,recent,toast,togF:i=>sFav(p=>p.includes(i)?p.filter(x=>x!==i):[...p,i]),togC:i=>{if(!cmp.includes(i)&&cmp.length>=3){toast("You can compare up to three cars");return}sCmp(p=>p.includes(i)?p.filter(x=>x!==i):[...p,i])},clrC:()=>sCmp([]),view:i=>sRec(p=>[i,...p.filter(x=>x!==i)].slice(0,8))};
const m=route.match(/^car-(\d+)$/);let page;
if(ld)page=h("div",{className:"w sec"},h("div",{className:"grid"},[1,2,3,4].map(i=>h("div",{key:i,className:"sk"}))));
else if(m)page=h(Detail,{id:+m[1],S,go,key:m[1]});else if(route==="explore")page=h(Explore,{S,go,flt,setF});else if(route==="favourites")page=h(Explore,{S,go,flt,setF,onlyFav:true});
else if(route==="compare")page=h(Compare,{S,go});else if(route==="about")page=h(About);else if(route==="contact")page=h(Contact);else page=h(Home,{S,go,setF});
const nav=[["","Home"],["explore","Explore Cars"],["compare","Compare ("+cmp.length+")"],["favourites","Favourites ("+favs.length+")"],["about","About"],["contact","Contact"]];
return h("div",null,h("header",{className:"hd"},h("div",{className:"w"},h("a",{href:"#",className:"logo","aria-label":"Meridian Motors home"},"MERIDIAN",h("small",null,"MOTORS PAKISTAN")),h("button",{className:"burger","aria-label":"Menu","aria-expanded":menu,onClick:()=>sM(!menu)},h(Ico,{d:P.menu})),
h("nav",{className:"nav"+(menu?" open":""),"aria-label":"Main"},nav.map(n=>h("a",{key:n[0],href:"#"+n[0],className:route===n[0]?"on":""},n[1]))))),
h("main",null,page),
h("footer",{className:"ft"},h("div",{className:"w g"},h("div",null,h("div",{className:"logo",style:{color:"#fff"}},"MERIDIAN"),h("p",null,"Concept marketplace for the Pakistani car market. Sample data; prices are estimated references."),h("p",null,"Not a real dealership. No partnerships implied.")),
h("div",null,h("b",null,"Explore"),h("a",{href:"#explore"},"All cars"),h("a",{href:"#compare"},"Compare"),h("a",{href:"#favourites"},"Favourites")),h("div",null,h("b",null,"Company"),h("a",{href:"#about"},"About"),h("a",{href:"#contact"},"Contact")),
h("div",null,h("b",null,"Verify with"),h("span",null,"PakWheels.com"),h("br"),h("span",null,"Official distributors"))),h("div",{className:"w fb2"},"© 2026 Meridian Motors (concept brand). Sample data and estimated prices; photographs where available. Not a real dealership.")),
top&&h("button",{className:"top","aria-label":"Back to top",onClick:()=>scrollTo({top:0,behavior:"smooth"})},h(Ico,{d:P.up})),tt&&h("div",{className:"tgl",role:"status"},tt))}
ReactDOM.createRoot(document.getElementById("root")).render(h(App));
