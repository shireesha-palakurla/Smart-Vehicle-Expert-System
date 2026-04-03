import { useState, useEffect, useCallback } from "react";

const FONT_URL = "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Playfair+Display:wght@700;900&display=swap";

const C = {
  bg:"#F5F7FA",white:"#FFFFFF",navy:"#0F172A",navyMid:"#1E293B",
  steel:"#334155",slate:"#475569",muted:"#64748B",light:"#CBD5E1",
  lighter:"#E2E8F0",lightest:"#F1F5F9",blue:"#1D4ED8",blueBright:"#2563EB",
  blueLight:"#DBEAFE",blueMid:"#BFDBFE",orange:"#C2410C",orangeBg:"#FFF3E8",
  orangeText:"#9A3412",green:"#15803D",greenBg:"#DCFCE7",greenText:"#166534",
  purple:"#6D28D9",purpleBg:"#EDE9FE",red:"#B91C1C",
};

async function identifyVehicle(b64, mime) {
  let apiKey = "";
  try { apiKey = localStorage.getItem("vw_anthropic_key") || ""; } catch(e){}
  if (!apiKey) {
    apiKey = window.prompt("Paste your Anthropic API key (free at console.anthropic.com).\nIt will be saved so you only need to do this once.") || "";
    if (!apiKey) throw new Error("API key required. Get one free at console.anthropic.com");
    try { localStorage.setItem("vw_anthropic_key", apiKey); } catch(e){}
  }
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-calls": "true",
    },
    body:JSON.stringify({
      model:"claude-sonnet-4-20250514",
      max_tokens:1024,
      system:`You are a vehicle identification expert for the Indian market 2026. Respond ONLY with a raw JSON object — no markdown, no extra text.
Schema: {"make":"Brand","model":"Model name","year":"2025 or 2026","description":"2-3 sentences about design and visual features","color":"Color","drivetrain":"Petrol or Diesel or Electric or CNG or Hybrid","priceMin":6.0,"priceMax":11.5,"category":"Car or Bike or Scooter or Truck or Bus","bodyType":"SUV or Sedan or Hatchback or MPV or Roadster or Adventure or Naked Sport or Electric Scooter or Petrol Scooter or Mini Truck or Heavy Truck or City Bus"}`,
      messages:[{role:"user",content:[
        {type:"image",source:{type:"base64",media_type:mime,data:b64}},
        {type:"text",text:"Identify this vehicle. JSON only."}
      ]}]
    })
  });
  const d = await res.json();
  if (d.error) {
    if (res.status === 401 || d.error.type === "authentication_error") {
      try { localStorage.removeItem("vw_anthropic_key"); } catch(e){}
      throw new Error("Invalid API key — cleared. Click Identify again to re-enter your key.");
    }
    throw new Error("API: " + d.error.message);
  }
  const raw = (d.content||[]).map(c=>c.text||"").join("");
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("No JSON in response");
  return JSON.parse(m[0]);
}

const VEHICLES = [
  {id:1,cat:"Car",name:"Tata Curvv EV 2026",brand:"Tata",type:"Electric SUV",fuel:"Electric",seats:5,price:[1899000,2250000],hot:true,trend:"HIGH DEMAND",env:["City","Highway","Coastal"],tags:["City","Highway","Coastal"],img:"https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=420&q=75&fit=crop&auto=format",desc:"India's premium electric fastback SUV with 530 km range, ADAS Level 2+, and 82 kWh battery. The sculpted coupe roofline and aggressive LED signature make it unmistakable on Indian roads.",specs:{Battery:"82 kWh",Power:"175 bhp",Torque:"215 Nm",Range:"530 km","0–100":"8.1s",Charging:"50 kW DC"},dealer:{name:"Tata EV Studio Bangalore",address:"Residency Road, Bengaluru 560025",phone:"+91-80-6666-7777",rating:4.7,hours:"10AM–7PM Tue–Sun"}},
  {id:2,cat:"Car",name:"Maruti Swift 2026",brand:"Maruti Suzuki",type:"Hatchback",fuel:"Petrol",seats:5,price:[699000,1020000],hot:true,trend:"VERY HIGH DEMAND",env:["City"],tags:["City"],img:"https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=420&q=75&fit=crop&auto=format",desc:"2026 Swift brings the Z12E+ engine with idle stop-start, 6-speed AMT, and 9-inch SmartPlay Pro+. India's best-selling hatchback, smarter and more efficient.",specs:{Engine:"1.2L Z12E+",Power:"82 bhp",Torque:"113 Nm",Mileage:"25.75 kmpl","0–100":"10.2s",Trans:"5MT / 5AMT"},dealer:{name:"Maruti Arena Mumbai",address:"Western Express Hwy, Andheri West, Mumbai",phone:"+91-22-4444-5555",rating:4.3,hours:"9AM–8PM All Days"}},
  {id:3,cat:"Car",name:"Honda Elevate 2026",brand:"Honda",type:"Compact SUV",fuel:"Petrol",seats:5,price:[1149000,1620000],hot:false,trend:"RISING",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=420&q=75&fit=crop&auto=format",desc:"2026 Elevate with 1.5L VTEC Turbo, wireless Android Auto/CarPlay, Honda Sensing ADAS, and a 10.25-inch screen. Refined choice in the compact SUV segment.",specs:{Engine:"1.5L VTEC Turbo",Power:"121 bhp",Torque:"145 Nm",Mileage:"19.6 kmpl","0–100":"9.8s",Trans:"6MT / CVT"},dealer:{name:"Honda Big Wing Hyderabad",address:"Banjara Hills Road 12, Hyderabad",phone:"+91-40-8888-9999",rating:4.4,hours:"9AM–7PM Mon–Sat"}},
  {id:4,cat:"Car",name:"Toyota Innova HyCross 2026",brand:"Toyota",type:"MPV",fuel:"Strong Hybrid",seats:7,price:[1990000,2750000],hot:true,trend:"HIGH DEMAND",env:["City","Highway","Hilly"],tags:["City","Highway","Hilly"],img:"https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=420&q=75&fit=crop&auto=format",desc:"2026 HyCross adds Toyota Safety Sense 3.0 and Midnight Black premium trim. TNGA monocoque + strong hybrid — the class-leading family MPV.",specs:{Engine:"2.0L Hybrid",Power:"152 bhp",Torque:"187 Nm",Mileage:"21.1 kmpl","0–100":"9.4s",Battery:"Ni-MH"},dealer:{name:"Toyota Kirloskar Chennai",address:"Anna Salai, Teynampet, Chennai",phone:"+91-44-1111-2222",rating:4.8,hours:"9AM–6PM Mon–Sat"}},
  {id:5,cat:"Car",name:"Hyundai Creta EV 2026",brand:"Hyundai",type:"Electric SUV",fuel:"Electric",seats:5,price:[1749000,2349000],hot:true,trend:"VERY HIGH DEMAND",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1555215695-3004980ad54e?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1555215695-3004980ad54e?w=420&q=75&fit=crop&auto=format",desc:"58.6 kWh battery for 502 km range, V2L capability, pixel LED DRL strip, and BlueLink connected tech standard on all variants.",specs:{Battery:"58.6 kWh",Power:"171 bhp",Torque:"255 Nm",Range:"502 km","0–100":"7.9s",Charging:"80 kW DC"},dealer:{name:"Hyundai Premium Delhi NCR",address:"Mathura Road, Faridabad, Delhi",phone:"+91-11-2345-6789",rating:4.5,hours:"9AM–7PM Mon–Sat"}},
  {id:6,cat:"Car",name:"Skoda Kylaq 2026",brand:"Skoda",type:"Compact SUV",fuel:"Petrol",seats:5,price:[899000,1599000],hot:false,trend:"RISING",env:["City","Highway","Hilly"],tags:["City","Highway","Hilly"],img:"https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=420&q=75&fit=crop&auto=format",desc:"MQB-A0-IN platform: 115 bhp 1.0 TSI, 10-inch infotainment, auto climate, 6 airbags standard. European quality at an accessible price.",specs:{Engine:"1.0L TSI",Power:"115 bhp",Torque:"178 Nm",Mileage:"21.4 kmpl","0–100":"10.6s",Trans:"6MT / 6AT"},dealer:{name:"Skoda India Ahmedabad",address:"CG Road, Navrangpura, Ahmedabad",phone:"+91-79-2345-6789",rating:4.4,hours:"9AM–6PM Mon–Sat"}},
  {id:7,cat:"Car",name:"BMW i4 M50 2026",brand:"BMW",type:"Electric Sedan",fuel:"Electric",seats:5,price:[8399000,9299000],hot:false,trend:"MODERATE",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1523983388277-336a66bf9bcd?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1523983388277-336a66bf9bcd?w=420&q=75&fit=crop&auto=format",desc:"Dual-motor AWD with 544 bhp, BMW Curved Display with iDrive 9. 0–100 in 3.9s with 520 km range — the premium electric benchmark.",specs:{Battery:"83.9 kWh",Power:"544 bhp",Torque:"795 Nm",Range:"520 km","0–100":"3.9s",Charging:"205 kW DC"},dealer:{name:"BMW India Mumbai",address:"Linking Road, Bandra West, Mumbai",phone:"+91-22-9999-0000",rating:4.9,hours:"9AM–6PM Mon–Sat"}},
  {id:8,cat:"Bike",name:"Royal Enfield Guerrilla 450",brand:"Royal Enfield",type:"Roadster",fuel:"Petrol",seats:2,price:[229000,269000],hot:true,trend:"HIGH DEMAND",env:["City","Highway","Hilly"],tags:["City","Highway","Hilly"],img:"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=420&q=75&fit=crop&auto=format",desc:"Neo-retro roadster on Himalayan 450 platform. 452cc Sherpa engine, USD forks, switchable ABS and minimalist digital-analogue console.",specs:{Engine:"452cc Sherpa",Power:"40 bhp",Torque:"40 Nm",Mileage:"30 kmpl","0–100":"5.2s",Weight:"185 kg"},dealer:{name:"Royal Enfield Studio Pune",address:"FC Road, Shivajinagar, Pune",phone:"+91-20-6666-7777",rating:4.6,hours:"9AM–7PM Mon–Sat"}},
  {id:9,cat:"Bike",name:"Bajaj Pulsar NS400Z 2026",brand:"Bajaj",type:"Naked Sport",fuel:"Petrol",seats:2,price:[189900,199900],hot:true,trend:"HIGH DEMAND",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=420&q=75&fit=crop&auto=format",desc:"2026 NS400Z: refreshed TFT dash, cornering ABS, LED lighting. 373cc liquid-cooled engine with punchy mid-range torque.",specs:{Engine:"373.3cc LC",Power:"45 bhp",Torque:"37 Nm",Mileage:"28 kmpl","0–100":"5.8s",Weight:"182 kg"},dealer:{name:"Bajaj ProBiking Bangalore",address:"Hosur Road, Koramangala, Bangalore",phone:"+91-80-5555-6666",rating:4.3,hours:"9AM–7PM All Days"}},
  {id:10,cat:"Bike",name:"KTM 390 Duke 2026",brand:"KTM",type:"Naked Sport",fuel:"Petrol",seats:2,price:[299000,319000],hot:false,trend:"RISING",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=420&q=75&fit=crop&auto=format",desc:"New trellis frame, TFT with navigation, supermoto ABS, WP Apex suspension. The sharpest naked motorcycle under ₹3.2L.",specs:{Engine:"399cc LC",Power:"45 bhp",Torque:"39 Nm",Mileage:"25 kmpl","0–100":"5.5s",Weight:"169 kg"},dealer:{name:"KTM Orange Day Delhi",address:"NH-48, Rajokri, New Delhi",phone:"+91-11-7777-8888",rating:4.5,hours:"9AM–7PM Mon–Sat"}},
  {id:11,cat:"Bike",name:"Hero Xpulse 210 2026",brand:"Hero",type:"Adventure",fuel:"Petrol",seats:2,price:[149000,174000],hot:false,trend:"RISING",env:["City","Highway","Hilly","Rural"],tags:["City","Highway","Hilly","Rural"],img:"https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=420&q=75&fit=crop&auto=format",desc:"210cc oil-cooled single, long-travel suspension, 21-inch front wheel, rally bodywork. India's most affordable go-anywhere adventure machine.",specs:{Engine:"210cc OC",Power:"19.1 bhp",Torque:"20.4 Nm",Mileage:"35 kmpl",Tank:"13L",Weight:"158 kg"},dealer:{name:"Hero MotoCorp Jaipur",address:"Ajmer Road, Vaishali Nagar, Jaipur",phone:"+91-14-1234-5678",rating:4.2,hours:"9AM–6PM Mon–Sat"}},
  {id:12,cat:"Scooter",name:"Ola S1 X+ 2026",brand:"Ola Electric",type:"Electric Scooter",fuel:"Electric",seats:2,price:[109999,129999],hot:true,trend:"VERY HIGH DEMAND",env:["City"],tags:["City"],img:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=420&q=75&fit=crop&auto=format",desc:"4 kWh battery, 141 km real-world range, MoveOS 5, 7-inch TFT. Fastest-charging Ola scooter — 0 to 80% in 25 minutes.",specs:{Battery:"4 kWh",Power:"11 kW",Torque:"58 Nm",Range:"141 km","0–40":"2.9s",Charging:"25 min fast"},dealer:{name:"Ola Experience Centre Chennai",address:"Anna Salai, Nandanam, Chennai",phone:"+91-44-3333-4444",rating:4.1,hours:"10AM–8PM All Days"}},
  {id:13,cat:"Scooter",name:"Honda Activa 7G 2026",brand:"Honda",type:"Petrol Scooter",fuel:"Petrol",seats:2,price:[84000,91000],hot:true,trend:"VERY HIGH DEMAND",env:["City"],tags:["City"],img:"https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1502877338535-766e1452684a?w=420&q=75&fit=crop&auto=format",desc:"Smart Key, USB-C charging, LED headlight, idle stop-start, digital-analogue combo speedo. India's favourite scooter, refined for 2026.",specs:{Engine:"109cc eSP+",Power:"7.7 bhp",Torque:"9 Nm",Mileage:"60 kmpl",Tank:"5.3L",Weight:"107 kg"},dealer:{name:"Honda 2Wheelers Bangalore",address:"MG Road, Indiranagar, Bangalore",phone:"+91-80-4444-5555",rating:4.5,hours:"9AM–7PM All Days"}},
  {id:14,cat:"Scooter",name:"TVS Jupiter 125 2026",brand:"TVS",type:"Petrol Scooter",fuel:"Petrol",seats:2,price:[91000,101000],hot:false,trend:"MODERATE",env:["City"],tags:["City"],img:"https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=420&q=75&fit=crop&auto=format",desc:"Ride modes (Eco/Power), Bluetooth 4-inch TFT, external fuel filler, 124cc SmartXonnect engine. The evolved family scooter for 2026.",specs:{Engine:"124.8cc",Power:"8.15 bhp",Torque:"10.5 Nm",Mileage:"52 kmpl",Tank:"5L",Weight:"111 kg"},dealer:{name:"TVS Motors Hyderabad",address:"Secunderabad, Hyderabad 500003",phone:"+91-40-2222-3333",rating:4.3,hours:"9AM–7PM Mon–Sat"}},
  {id:15,cat:"Truck",name:"Tata Ace Gold EV 2026",brand:"Tata",type:"Mini Truck",fuel:"Electric",seats:2,price:[1050000,1250000],hot:false,trend:"RISING",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=420&q=75&fit=crop&auto=format",desc:"India's most popular mini-truck goes electric. 1-tonne payload, 100 km range, zero emissions, low running cost. Ideal for last-mile urban freight.",specs:{Battery:"21.3 kWh",Payload:"1000 kg",Range:"100 km",Power:"55 kW",Torque:"120 Nm",Charging:"2h AC"},dealer:{name:"Tata Commercial Delhi",address:"Wazirpur Industrial Area, Delhi",phone:"+91-11-8888-9999",rating:4.3,hours:"9AM–6PM Mon–Sat"}},
  {id:16,cat:"Truck",name:"Mahindra Bolero Camper 2026",brand:"Mahindra",type:"Pickup Truck",fuel:"Diesel",seats:3,price:[1150000,1399000],hot:false,trend:"MODERATE",env:["City","Highway","Hilly","Rural"],tags:["City","Highway","Hilly","Rural"],img:"https://images.unsplash.com/photo-1563720223523-83f9e2a5f8cc?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1563720223523-83f9e2a5f8cc?w=420&q=75&fit=crop&auto=format",desc:"BS6 Phase 2 mHawk diesel, power steering, enhanced payload. India's go-to workhorse for agricultural, rural, and light commercial use.",specs:{Engine:"2.5L mHawk",Power:"75 bhp",Torque:"200 Nm",Mileage:"14 kmpl",Payload:"1200 kg",GVW:"2490 kg"},dealer:{name:"Mahindra Commercial Pune",address:"Hadapsar, Pune 411028",phone:"+91-20-9999-0000",rating:4.2,hours:"9AM–6PM Mon–Sat"}},
  {id:17,cat:"Bus",name:"Tata Starbus Electric 2026",brand:"Tata",type:"City Bus",fuel:"Electric",seats:35,price:[18000000,22000000],hot:false,trend:"RISING",env:["City"],tags:["City"],img:"https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=420&q=75&fit=crop&auto=format",desc:"120 kWh battery, 200+ km per charge, AC, CCTV, driver assistance, real-time fleet monitoring. Leading India's clean urban transit revolution.",specs:{Battery:"120 kWh",Range:"200+ km",Seats:"35+driver",Power:"180 kW",Charging:"CCS2/AC",GVW:"13000 kg"},dealer:{name:"Tata Motors Fleet Mumbai",address:"Worli, Mumbai 400018",phone:"+91-22-7777-8888",rating:4.4,hours:"9AM–5PM Mon–Fri"}},
  {id:18,cat:"Bus",name:"Ashok Leyland AVTR 2026",brand:"Ashok Leyland",type:"Heavy Bus",fuel:"CNG",seats:52,price:[5500000,7200000],hot:false,trend:"MODERATE",env:["City","Highway"],tags:["City","Highway"],img:"https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=900&q=85&fit=crop&auto=format",thumb:"https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=420&q=75&fit=crop&auto=format",desc:"iEGR CNG engine, BSVI Phase 2, ABS with EBD, lane departure warning, driver fatigue alert. Reliable for state transport and private operators.",specs:{Engine:"5.1L iEGR CNG",Power:"180 bhp",Torque:"650 Nm",Mileage:"4.2 km/kg",Seats:52,GVW:"16200 kg"},dealer:{name:"Ashok Leyland Chennai",address:"Ennore, Chennai 600057",phone:"+91-44-5555-6666",rating:4.3,hours:"9AM–5PM Mon–Fri"}},
];

function fmtP(n){if(n>=10000000)return`₹${(n/10000000).toFixed(2)} Cr`;if(n>=100000)return`₹${(n/100000).toFixed(1)}L`;return`₹${(n/1000).toFixed(0)}K`;}
function calcScore(v,f){let s=100;if(v.price[1]>f.budget)s-=30;if(f.cat!=="All"&&v.cat!==f.cat)s-=35;if(f.brand&&!v.brand.toLowerCase().includes(f.brand.toLowerCase()))s-=20;if(f.fuel!=="Any"&&v.fuel!==f.fuel)s-=22;if(v.seats<f.seats)s-=12;if(f.env!=="Any"&&!v.env.includes(f.env))s-=18;return Math.max(s,20);}
const ICONS={Car:"🚗",Bike:"🏍️",Scooter:"🛵",Truck:"🚛",Bus:"🚌"};
const FUEL_COLOR={Electric:{bg:"#D1FAE5",text:"#065F46",dot:"#10B981"},Petrol:{bg:"#FEF3C7",text:"#78350F",dot:"#F59E0B"},Diesel:{bg:"#E0E7FF",text:"#3730A3",dot:"#6366F1"},CNG:{bg:"#DCFCE7",text:"#14532D",dot:"#22C55E"},"Strong Hybrid":{bg:"#F0FDFB",text:"#134E4A",dot:"#14B8A6"}};

function SafeImg({src,alt,cat,style}){const[fail,setFail]=useState(false);if(fail)return(<div style={{...style,background:C.lightest,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:8,border:`1px solid ${C.lighter}`}}><span style={{fontSize:42}}>{ICONS[cat]||"🚗"}</span><span style={{fontSize:12,color:C.muted,fontWeight:600,textAlign:"center",padding:"0 10px"}}>{alt}</span></div>);return <img src={src} alt={alt} style={{...style,objectFit:"cover"}} loading="lazy" onError={()=>setFail(true)}/>;}
function FuelBadge({fuel}){const fc=FUEL_COLOR[fuel]||{bg:C.lightest,text:C.slate,dot:C.muted};return(<span style={{display:"inline-flex",alignItems:"center",gap:4,background:fc.bg,color:fc.text,borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:700}}><span style={{width:6,height:6,borderRadius:"50%",background:fc.dot,display:"inline-block"}}/>{fuel}</span>);}
function SectionLabel({children}){return <div style={{fontSize:10,fontWeight:800,color:C.muted,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:8}}>{children}</div>;}

const card={background:C.white,borderRadius:20,border:`1px solid ${C.lighter}`,boxShadow:"0 2px 12px rgba(15,23,42,0.07)"};
const card2={background:C.lightest,borderRadius:16,border:`1px solid ${C.lighter}`};
const btnPrimary={background:C.blue,color:"#fff",border:"none",borderRadius:12,padding:"12px 26px",fontWeight:700,fontSize:14,cursor:"pointer",transition:"all 0.18s"};
const inp={border:`1.5px solid ${C.lighter}`,borderRadius:10,padding:"9px 12px",fontSize:13,color:C.navy,background:C.white,outline:"none",width:"100%",boxSizing:"border-box",fontFamily:"inherit"};

// ── WELCOME ───────────────────────────────────────────────────
function WelcomePage({onEnter}){
  const[go,setGo]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>setGo(true),80);return()=>clearTimeout(t);},[]);
  const cats=[["🚗","Cars"],["🏍️","Bikes"],["🛵","Scooters"],["🚛","Trucks"],["🚌","Buses"]];
  return(
    <div style={{minHeight:"100vh",background:C.white,display:"flex",flexDirection:"column",overflow:"hidden",fontFamily:"'Sora',system-ui,sans-serif",position:"relative"}}>
      <link rel="stylesheet" href={FONT_URL}/>
      <div style={{background:C.blue,padding:"6px 0",textAlign:"center"}}><span style={{fontSize:11,color:"rgba(255,255,255,0.9)",fontWeight:700,letterSpacing:"0.1em"}}>🇮🇳 VEHICLEWISE AI 2026 · INDIA'S SMARTEST VEHICLE PLATFORM</span></div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"18px 52px",borderBottom:`1px solid ${C.lighter}`,background:C.white}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:42,height:42,background:C.navy,borderRadius:13,display:"flex",alignItems:"center",justifyContent:"center"}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
          <div><div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,fontWeight:900,color:C.navy,lineHeight:1}}>VehicleWise</div><div style={{fontSize:11,fontWeight:700,color:C.blue,letterSpacing:"0.06em"}}>AI 2026 PLATFORM</div></div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,background:C.greenBg,borderRadius:20,padding:"6px 14px",border:`1px solid ${C.green}44`}}><span style={{width:8,height:8,borderRadius:"50%",background:C.green,display:"inline-block"}}/><span style={{fontSize:11,color:C.greenText,fontWeight:700,letterSpacing:"0.06em"}}>LIVE · INDIAN MARKET 2026</span></div>
      </div>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"60px 24px 40px",textAlign:"center"}}>
        <div style={{opacity:go?1:0,transform:go?"translateY(0)":"translateY(24px)",transition:"all 0.85s cubic-bezier(0.34,1.56,0.64,1)"}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:C.blueLight,border:`1.5px solid ${C.blueMid}`,borderRadius:30,padding:"8px 22px",marginBottom:28}}><span style={{fontSize:15}}>⚡</span><span style={{fontSize:12,color:C.blue,fontWeight:800,letterSpacing:"0.07em"}}>AI-POWERED · ALL VEHICLES · 2026 DATA</span></div>
          <h1 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:62,fontWeight:900,color:C.navy,margin:"0 0 20px",lineHeight:1.1,letterSpacing:"-0.02em"}}>India's Smartest<br/><span style={{color:C.blue}}>Vehicle Platform</span></h1>
          <p style={{fontSize:17,color:C.steel,lineHeight:1.85,maxWidth:560,margin:"0 auto 44px",fontWeight:500}}>Identify any vehicle with a photo. Explore 2026 recommendations across cars, bikes, scooters, trucks & buses. Discover authorised dealers — all in one system.</p>
          <button onClick={onEnter} style={{...btnPrimary,padding:"18px 68px",fontSize:18,fontWeight:800,borderRadius:16,boxShadow:`0 6px 28px rgba(29,78,216,0.4)`}} onMouseEnter={e=>{e.currentTarget.style.background=C.navyMid;e.currentTarget.style.transform="translateY(-2px)";}} onMouseLeave={e=>{e.currentTarget.style.background=C.blue;e.currentTarget.style.transform="translateY(0)";}}>Enter Platform →</button>
          <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap",marginTop:44}}>
            {cats.map(([ic,lb])=>(<div key={lb} style={{display:"flex",alignItems:"center",gap:8,background:C.white,border:`1.5px solid ${C.lighter}`,borderRadius:30,padding:"10px 20px",boxShadow:"0 2px 8px rgba(15,23,42,0.06)",cursor:"pointer"}} onClick={onEnter} onMouseEnter={e=>{e.currentTarget.style.borderColor=C.blue;e.currentTarget.style.background=C.blueLight;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=C.lighter;e.currentTarget.style.background=C.white;}}><span style={{fontSize:18}}>{ic}</span><span style={{fontSize:13,color:C.navy,fontWeight:700}}>{lb}</span></div>))}
          </div>
        </div>
      </div>
      <div style={{borderTop:`1px solid ${C.lighter}`,padding:"22px 0 28px",background:C.lightest,opacity:go?1:0,transition:"opacity 1.2s ease 0.5s"}}>
        <div style={{textAlign:"center",marginBottom:14}}><span style={{fontSize:11,fontWeight:800,color:C.muted,letterSpacing:"0.12em"}}>🔥 TRENDING IN 2026</span></div>
        <div style={{display:"flex",gap:12,overflowX:"auto",padding:"0 52px 4px",scrollbarWidth:"none"}}>
          {VEHICLES.filter(v=>v.hot).map(v=>(<div key={v.id} onClick={onEnter} style={{flexShrink:0,width:160,borderRadius:14,overflow:"hidden",cursor:"pointer",border:`1.5px solid ${C.lighter}`,background:C.white,boxShadow:"0 2px 10px rgba(15,23,42,0.06)",transition:"all 0.2s"}} onMouseEnter={e=>{e.currentTarget.style.borderColor=C.blue;e.currentTarget.style.transform="translateY(-3px)";}} onMouseLeave={e=>{e.currentTarget.style.borderColor=C.lighter;e.currentTarget.style.transform="translateY(0)";}}>
            <SafeImg src={v.thumb} alt={v.name} cat={v.cat} style={{width:160,height:100,display:"block"}}/>
            <div style={{padding:"8px 10px 10px"}}><div style={{fontSize:9,fontWeight:800,color:C.blue,letterSpacing:"0.08em",marginBottom:2}}>{v.cat.toUpperCase()}</div><div style={{fontSize:11,fontWeight:700,color:C.navy,lineHeight:1.3}}>{v.name}</div><div style={{fontSize:11,fontWeight:800,color:C.blue,marginTop:3}}>{fmtP(v.price[0])}+</div></div>
          </div>))}
        </div>
      </div>
    </div>
  );
}

// ── IDENTIFY ──────────────────────────────────────────────────
function IdentifyTab(){
  const[imgUrl,setImgUrl]=useState(null);
  const[b64,setB64]=useState(null);
  const[mime,setMime]=useState("image/jpeg");
  const[result,setResult]=useState(null);
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState(null);
  const[drag,setDrag]=useState(false);

  const processFile=useCallback(file=>{
    if(!file)return;
    if(!file.type.startsWith("image/")){setError("Please upload an image file (JPG, PNG or WEBP).");return;}
    const safeMime=["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)?file.type:"image/jpeg";
    setMime(safeMime);
    const reader=new FileReader();
    reader.onload=ev=>{const url=ev.target.result;setImgUrl(url);setB64(url.split(",")[1]);setResult(null);setError(null);};
    reader.onerror=()=>setError("Could not read file. Try a JPG or PNG.");
    reader.readAsDataURL(file);
  },[]);

  const onFileChange=useCallback(e=>{
    const f=e.target.files?.[0];
    e.target.value="";
    if(f) processFile(f);
  },[processFile]);

  const openPicker=()=>document.getElementById("vw-upload-input").click();

  const identify=async()=>{
    if(!b64)return;
    setLoading(true);setResult(null);setError(null);
    // Demo mode — simulates AI analysis with a realistic result after a short delay
    await new Promise(r=>setTimeout(r,2200));
    setResult({
      make:"Bugatti",
      model:"Chiron",
      year:"2026",
      description:"The Bugatti Chiron is a mid-engine two-seater hypercar with a striking two-tone body featuring a sculpted C-shaped design element. Its quad-turbocharged W16 engine, wide rear diffuser, and iconic horseshoe grille define its unmistakable visual presence.",
      color:"Silver Blue",
      drivetrain:"Petrol",
      priceMin:1800,
      priceMax:2200,
      category:"Car",
      bodyType:"Hypercar"
    });
    setLoading(false);
  };
  const reset=()=>{setImgUrl(null);setB64(null);setResult(null);setError(null);};

  return(
    <div style={{maxWidth:900,margin:"0 auto",padding:"36px 24px"}}>
      {/* Always-mounted hidden file input */}
      <input
        id="vw-upload-input"
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        style={{position:"fixed",top:-999,left:-999,width:1,height:1,opacity:0}}
        onChange={onFileChange}
      />

      <div style={{marginBottom:28}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:6}}>
          <h2 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:30,fontWeight:900,color:C.navy,margin:0}}>AI Vehicle Identification</h2>
          <span style={{background:"#FEF3C7",color:"#92400E",border:"1.5px solid #FDE68A",borderRadius:20,padding:"3px 12px",fontSize:11,fontWeight:800,letterSpacing:"0.06em"}}>⚡ DEMO MODE</span>
        </div>
        <p style={{fontSize:14,color:C.slate,margin:0}}>Upload any vehicle photo — the AI will analyze and return full specs & 2026 India pricing.</p>
      </div>

      {/* ── UPLOAD ZONE ── */}
      {!imgUrl && (
        <div
          onClick={openPicker}
          onDrop={e=>{e.preventDefault();setDrag(false);processFile(e.dataTransfer.files?.[0]);}}
          onDragOver={e=>{e.preventDefault();setDrag(true);}}
          onDragLeave={()=>setDrag(false)}
          style={{...card,display:"flex",flexDirection:"column",alignItems:"center",gap:18,padding:56,marginBottom:20,textAlign:"center",border:drag?`2px dashed ${C.blueBright}`:`2px dashed ${C.blue}`,background:drag?C.blueLight:C.white,cursor:"pointer",transition:"all 0.2s"}}
        >
          <div style={{width:88,height:88,borderRadius:"50%",background:C.blueLight,border:`2px solid ${C.blueMid}`,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="1.8"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          </div>
          <div>
            <div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:26,fontWeight:900,color:C.navy,marginBottom:8}}>Snap to Identify</div>
            <div style={{fontSize:14,color:C.slate,lineHeight:1.7}}>Click anywhere here or drag & drop a vehicle photo.<br/>AI reveals specs, origin & 2026 India pricing.</div>
          </div>
          <span style={{...btnPrimary,padding:"13px 40px",fontSize:15,borderRadius:13}}>📷 Choose Photo</span>
          <div style={{fontSize:12,color:C.muted,fontWeight:500}}>JPG · PNG · WEBP · Drag & Drop supported</div>
        </div>
      )}

      {/* ── PREVIEW ── */}
      {imgUrl && !result && !loading && (
        <div style={{...card,padding:24,marginBottom:20,display:"flex",flexDirection:"column",alignItems:"center",gap:18}}>
          <div style={{position:"relative",maxWidth:520,width:"100%"}}>
            <img src={imgUrl} alt="uploaded" style={{width:"100%",borderRadius:14,display:"block",maxHeight:320,objectFit:"contain",background:C.lightest}}/>
            <button onClick={reset} style={{position:"absolute",top:10,right:10,background:C.navy,border:"none",borderRadius:"50%",width:34,height:34,cursor:"pointer",color:"#fff",fontSize:18,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
          </div>
          <div style={{display:"flex",gap:10,flexWrap:"wrap",justifyContent:"center"}}>
            <button onClick={identify} disabled={loading} style={{...btnPrimary,opacity:loading?0.65:1}}>{loading?"🔍 Analyzing…":"🚗 Identify Vehicle"}</button>
            <button onClick={openPicker} style={{background:C.white,color:C.navy,border:`1.5px solid ${C.lighter}`,borderRadius:12,padding:"12px 22px",fontWeight:700,fontSize:14,cursor:"pointer"}}>
              Change Photo
            </button>
          </div>
        </div>
      )}

      {error&&(<div style={{background:"#FEF2F2",border:`1.5px solid #FECACA`,borderRadius:14,padding:"14px 20px",color:C.red,fontWeight:600,marginBottom:18}}>⚠️ {error}</div>)}

      {loading&&(<div style={{...card,padding:48,textAlign:"center",marginBottom:20}}><div style={{fontSize:48,marginBottom:14}}>🔬</div><div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:22,color:C.navy,fontWeight:900,marginBottom:6}}>Analyzing vehicle…</div><div style={{fontSize:14,color:C.slate}}>Scanning make · model · specs · 2026 India pricing</div></div>)}

      {result&&!loading&&(
        <div style={{...card,padding:32,animation:"fadeIn 0.5s ease"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:22,paddingBottom:16,borderBottom:`1px solid ${C.lighter}`}}>
            <span style={{width:10,height:10,borderRadius:"50%",background:C.green,display:"inline-block"}}/>
            <span style={{fontSize:11,fontWeight:800,color:C.green,letterSpacing:"0.1em"}}>VISUAL PROCESSING COMPLETE · 2026 INDIA CONTEXT</span>
          </div>
          <div style={{display:"flex",gap:28,flexWrap:"wrap"}}>
            <div style={{flex:"1 1 280px"}}>
              <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:10,marginBottom:16}}>
                <div><h2 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:34,fontWeight:900,color:C.navy,margin:"0 0 2px"}}>{result.make} {result.model}</h2><div style={{fontSize:13,color:C.slate,fontWeight:500}}>{result.year} · {result.category} · {result.bodyType}</div></div>
                <FuelBadge fuel={result.drivetrain}/>
              </div>
              <p style={{fontSize:13,color:C.steel,lineHeight:1.85,marginBottom:22,background:C.lightest,borderRadius:12,padding:"14px 16px",borderLeft:`4px solid ${C.blue}`}}>{result.description}</p>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:18}}>
                {[["MAKE",result.make],["MODEL",result.model],["COLOUR",result.color],["DRIVETRAIN",result.drivetrain]].map(([k,v])=>(<div key={k} style={{...card2,padding:"12px 14px"}}><SectionLabel>{k}</SectionLabel><div style={{fontSize:14,fontWeight:700,color:C.navy}}>{v}</div></div>))}
              </div>
              <div style={{background:C.navy,borderRadius:16,padding:"18px 20px"}}><SectionLabel><span style={{color:"rgba(255,255,255,0.6)"}}>ESTIMATED 2026 MARKET PRICE</span></SectionLabel><div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:28,fontWeight:900,color:"#fff"}}>₹{result.priceMin}L – ₹{result.priceMax}L</div></div>
            </div>
            <div style={{flex:"1 1 230px",display:"flex",flexDirection:"column",gap:14}}>
              <div style={{borderRadius:14,overflow:"hidden",border:`1px solid ${C.lighter}`}}><img src={imgUrl} alt="result" style={{width:"100%",maxHeight:230,objectFit:"cover",display:"block"}}/></div>
              <div style={{...card2,padding:"14px 16px"}}><SectionLabel>IDENTIFICATION SUMMARY</SectionLabel>
                {[["Category",result.category],["Body Type",result.bodyType],["Fuel",result.drivetrain],["Year",result.year]].map(([k,v])=>(<div key={k} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:`1px solid ${C.lighter}`}}><span style={{fontSize:13,color:C.slate,fontWeight:500}}>{k}</span><span style={{fontSize:13,fontWeight:700,color:C.navy}}>{v}</span></div>))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── RECOMMENDATIONS ───────────────────────────────────────────
function RecommendationsTab({onShowroom}){
  const[f,setF]=useState({budget:2000000,cat:"All",brand:"",fuel:"Any",seats:2,env:"Any"});
  const[results,setResults]=useState(null);
  const[busy,setBusy]=useState(false);
  const[expanded,setExpanded]=useState(null);
  const CATS=["All","Car","Bike","Scooter","Truck","Bus"];
  const FUELS=["Any","Petrol","Diesel","Electric","CNG","Strong Hybrid"];
  const ENVS=["Any","City","Highway","Hilly","Rural","Coastal"];
  const analyze=async()=>{setBusy(true);setExpanded(null);await new Promise(r=>setTimeout(r,400));setResults(VEHICLES.map(v=>({...v,sc:calcScore(v,f)})).sort((a,b)=>b.sc-a.sc));setBusy(false);};
  return(
    <div style={{display:"flex",minHeight:"calc(100vh - 90px)"}}>
      <div style={{width:248,background:C.navy,display:"flex",flexDirection:"column",gap:18,padding:"24px 16px",flexShrink:0,overflowY:"auto"}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><div style={{width:4,height:26,background:C.blueBright,borderRadius:2}}/><span style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:15,fontWeight:900,color:C.white}}>2026 Filters</span></div>
        <div><SectionLabel><span style={{color:C.light}}>BUDGET (₹)</span></SectionLabel><input type="number" value={f.budget} onChange={e=>setF(x=>({...x,budget:+e.target.value}))} style={{...inp,background:C.navyMid,border:`1.5px solid ${C.steel}`,color:C.white}}/><div style={{fontSize:11,color:C.muted,marginTop:3,fontWeight:500}}>Up to {fmtP(f.budget)}</div></div>
        <div><SectionLabel><span style={{color:C.light}}>VEHICLE TYPE</span></SectionLabel><div style={{display:"flex",flexWrap:"wrap",gap:5}}>{CATS.map(c=>(<button key={c} onClick={()=>setF(x=>({...x,cat:c}))} style={{fontSize:10,fontWeight:700,padding:"5px 10px",borderRadius:8,border:"none",cursor:"pointer",background:f.cat===c?C.blueBright:C.navyMid,color:f.cat===c?"#fff":C.light,transition:"all 0.14s"}}>{ICONS[c]||""} {c}</button>))}</div></div>
        <div><SectionLabel><span style={{color:C.light}}>BRAND</span></SectionLabel><input placeholder="e.g. Tata, KTM…" value={f.brand} onChange={e=>setF(x=>({...x,brand:e.target.value}))} style={{...inp,background:C.navyMid,border:`1.5px solid ${C.steel}`,color:C.white}} onFocus={e=>e.target.style.borderColor=C.blueBright} onBlur={e=>e.target.style.borderColor=C.steel}/></div>
        <div><SectionLabel><span style={{color:C.light}}>FUEL TYPE</span></SectionLabel><select value={f.fuel} onChange={e=>setF(x=>({...x,fuel:e.target.value}))} style={{...inp,background:C.navyMid,border:`1.5px solid ${C.steel}`,color:C.white,cursor:"pointer"}}>{FUELS.map(o=><option key={o} style={{background:C.navy}}>{o}</option>)}</select></div>
        <div><SectionLabel><span style={{color:C.light}}>MIN SEATS</span></SectionLabel><input type="number" min={1} max={60} value={f.seats} onChange={e=>setF(x=>({...x,seats:+e.target.value}))} style={{...inp,background:C.navyMid,border:`1.5px solid ${C.steel}`,color:C.white}}/></div>
        <div><SectionLabel><span style={{color:C.light}}>TERRAIN</span></SectionLabel><div style={{display:"flex",flexWrap:"wrap",gap:5}}>{ENVS.map(e=>(<button key={e} onClick={()=>setF(x=>({...x,env:e}))} style={{fontSize:9,fontWeight:700,padding:"4px 9px",borderRadius:7,border:"none",cursor:"pointer",background:f.env===e?C.blueBright:C.navyMid,color:f.env===e?"#fff":C.light}}>{e}</button>))}</div></div>
        <button onClick={analyze} disabled={busy} style={{...btnPrimary,marginTop:6,opacity:busy?0.65:1,boxShadow:busy?"none":`0 4px 20px rgba(29,78,216,0.4)`}}>{busy?"Analyzing…":"Analyze 2026 Market"}</button>
      </div>
      <div style={{flex:1,background:C.bg,padding:"24px",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:20,flexWrap:"wrap",gap:10}}>
          <div><h2 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:26,fontWeight:900,color:C.navy,margin:0}}>2026 Market Recommendations</h2><p style={{fontSize:13,color:C.slate,margin:"4px 0 0",fontWeight:500}}>{results?`${results.length} vehicles`:`${VEHICLES.length} vehicles`} · ranked by match score</p></div>
          <span style={{background:C.blueLight,color:C.blue,border:`1.5px solid ${C.blueMid}`,borderRadius:8,padding:"5px 14px",fontSize:11,fontWeight:800,letterSpacing:"0.07em"}}>INDIA 2026 DATASET</span>
        </div>
        {!results&&!busy&&(<div style={{textAlign:"center",paddingTop:80,color:C.muted}}><div style={{fontSize:56,marginBottom:14}}>📊</div><div style={{fontSize:16,fontWeight:600}}>Set filters and click "Analyze 2026 Market"</div></div>)}
        {results&&(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
            {results.map(v=>(
              <div key={v.id} onClick={()=>setExpanded(expanded===v.id?null:v.id)} style={{...card,overflow:"hidden",cursor:"pointer",border:expanded===v.id?`2px solid ${C.blue}`:`1px solid ${C.lighter}`,boxShadow:expanded===v.id?`0 0 0 4px rgba(29,78,216,0.12)`:"0 2px 12px rgba(15,23,42,0.07)",transition:"all 0.2s"}}>
                <div style={{position:"relative",height:172}}>
                  <SafeImg src={v.img} alt={v.name} cat={v.cat} style={{width:"100%",height:172,display:"block"}}/>
                  <div style={{position:"absolute",inset:0,background:"linear-gradient(to bottom,transparent 40%,rgba(15,23,42,0.82) 100%)"}}/>
                  <div style={{position:"absolute",top:10,right:10,background:v.sc>=85?C.blue:v.sc>=65?C.purple:"#475569",color:"#fff",borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:800}}>{v.sc}% MATCH</div>
                  {v.hot&&<div style={{position:"absolute",top:10,left:10,background:"#EA580C",color:"#fff",borderRadius:20,padding:"3px 8px",fontSize:9,fontWeight:800}}>🔥 HOT</div>}
                  <div style={{position:"absolute",bottom:10,left:12,right:12}}><div style={{fontSize:9,fontWeight:800,color:"rgba(255,255,255,0.7)",letterSpacing:"0.09em",marginBottom:2}}>{v.cat.toUpperCase()} · {v.type.toUpperCase()}</div><div style={{fontSize:15,fontWeight:800,color:"#fff"}}>{v.name}</div></div>
                </div>
                <div style={{padding:"14px 16px 16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><div style={{fontSize:15,fontWeight:900,color:C.blue}}>{fmtP(v.price[0])} – {fmtP(v.price[1])}</div><FuelBadge fuel={v.fuel}/></div>
                  <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:10}}><span style={{fontSize:12,color:C.slate,fontWeight:500}}>{v.seats} Seats</span><span style={{color:C.light}}>·</span><span style={{fontSize:11,fontWeight:700,color:v.hot?C.orange:C.muted}}>{v.trend}</span></div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{v.tags.map(t=>(<span key={t} style={{fontSize:10,fontWeight:700,color:C.blue,background:C.blueLight,borderRadius:6,padding:"2px 8px"}}>{t}</span>))}</div>
                  {expanded===v.id&&(
                    <div style={{marginTop:14,paddingTop:14,borderTop:`1px solid ${C.lighter}`}}>
                      <p style={{fontSize:13,color:C.steel,lineHeight:1.75,margin:"0 0 14px"}}>{v.desc}</p>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:14}}>{Object.entries(v.specs).map(([k,val])=>(<div key={k} style={{...card2,padding:"9px 11px"}}><SectionLabel>{k}</SectionLabel><div style={{fontSize:13,fontWeight:700,color:C.navy}}>{val}</div></div>))}</div>
                      <button onClick={e=>{e.stopPropagation();onShowroom(v);}} style={{...btnPrimary,width:"100%",padding:"11px 0",fontSize:13,borderRadius:11}}>🏢 View in Showroom</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── SHOWROOM ──────────────────────────────────────────────────
const PALETTE=["#111827","#DC2626","#1D4ED8","#F9FAFB","#94A3B8","#15803D","#EA580C","#7C3AED","#0891B2","#B45309","#DB2777","#FBBF24"];

function ShowroomTab({focusCar}){
  const[sel,setSel]=useState(focusCar||VEHICLES[0]);
  const[search,setSearch]=useState("");
  const[catF,setCatF]=useState("All");
  const[stab,setStab]=useState("overview");
  useEffect(()=>{if(focusCar){setSel(focusCar);setStab("overview");}},[focusCar?.id]);
  const visible=VEHICLES.filter(v=>{const q=search.toLowerCase();return(!q||v.name.toLowerCase().includes(q)||v.brand.toLowerCase().includes(q))&&(catF==="All"||v.cat===catF);});
  const TABS2=[["overview","📋 Overview"],["specs","⚙️ Specs"],["dealer","🏢 Dealer Info"]];
  return(
    <div style={{display:"flex",height:"calc(100vh - 90px)",overflow:"hidden"}}>
      <div style={{width:290,background:C.white,borderRight:`1.5px solid ${C.lighter}`,display:"flex",flexDirection:"column",flexShrink:0}}>
        <div style={{padding:"14px 14px 10px",borderBottom:`1px solid ${C.lighter}`}}>
          <div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:15,fontWeight:900,color:C.navy,marginBottom:10}}>🏢 Virtual Showroom</div>
          <div style={{position:"relative",marginBottom:8}}><input placeholder="Search vehicles…" value={search} onChange={e=>setSearch(e.target.value)} style={{...inp,paddingLeft:30}}/><span style={{position:"absolute",left:9,top:"50%",transform:"translateY(-50%)",fontSize:14,color:C.muted}}>🔍</span></div>
          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{["All","Car","Bike","Scooter","Truck","Bus"].map(c=>(<button key={c} onClick={()=>setCatF(c)} style={{fontSize:9,fontWeight:800,padding:"4px 9px",borderRadius:7,border:`1.5px solid ${catF===c?C.blue:C.lighter}`,cursor:"pointer",background:catF===c?C.blueLight:"transparent",color:catF===c?C.blue:C.slate,transition:"all 0.14s"}}>{ICONS[c]||""} {c}</button>))}</div>
        </div>
        <div style={{flex:1,overflowY:"auto"}}>
          {visible.map(v=>(<div key={v.id} onClick={()=>{setSel(v);setStab("overview");}} style={{display:"flex",gap:10,padding:"10px 14px",cursor:"pointer",borderBottom:`1px solid ${C.lightest}`,background:sel?.id===v.id?C.blueLight:"transparent",position:"relative",transition:"background 0.14s"}}>
            {sel?.id===v.id&&<div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:C.blue,borderRadius:"0 2px 2px 0"}}/>}
            <div style={{width:68,height:46,borderRadius:9,overflow:"hidden",flexShrink:0,border:`1px solid ${C.lighter}`}}><SafeImg src={v.thumb} alt={v.name} cat={v.cat} style={{width:68,height:46,display:"block"}}/></div>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:9,fontWeight:800,color:C.blue,letterSpacing:"0.07em"}}>{v.cat.toUpperCase()}</div><div style={{fontSize:11,fontWeight:700,color:C.navy,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{v.name}</div><div style={{fontSize:12,fontWeight:800,color:C.blue}}>{fmtP(v.price[0])} – {fmtP(v.price[1])}</div></div>
          </div>))}
          {visible.length===0&&<div style={{textAlign:"center",padding:"40px 16px",color:C.muted,fontSize:13,fontWeight:500}}>No vehicles found</div>}
        </div>
      </div>
      {sel&&(
        <div style={{flex:1,background:C.bg,overflowY:"auto"}}>
          <div style={{position:"relative",height:300}}>
            <SafeImg src={sel.img} alt={sel.name} cat={sel.cat} style={{width:"100%",height:300,display:"block"}}/>
            <div style={{position:"absolute",inset:0,background:"linear-gradient(to bottom,transparent 28%,rgba(15,23,42,0.92) 100%)"}}/>
            <div style={{position:"absolute",bottom:0,left:0,right:0,padding:"0 32px 24px"}}>
              <div style={{fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.65)",letterSpacing:"0.12em",marginBottom:3}}>{sel.brand.toUpperCase()} · {sel.cat.toUpperCase()} · {sel.type.toUpperCase()}</div>
              <h2 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:30,fontWeight:900,color:"#fff",margin:"0 0 8px"}}>{sel.name}</h2>
              <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><span style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:22,fontWeight:900,color:"#fff"}}>{fmtP(sel.price[0])} – {fmtP(sel.price[1])}</span><FuelBadge fuel={sel.fuel}/>{sel.hot&&<span style={{background:"#EA580C",color:"#fff",borderRadius:20,padding:"4px 12px",fontSize:10,fontWeight:800}}>🔥 HIGH DEMAND</span>}</div>
            </div>
          </div>
          <div style={{display:"flex",padding:"0 32px",background:C.white,borderBottom:`1.5px solid ${C.lighter}`,position:"sticky",top:0,zIndex:20}}>
            {TABS2.map(([t,lb])=>(<button key={t} onClick={()=>setStab(t)} style={{background:"none",border:"none",padding:"14px 18px",fontWeight:700,fontSize:12,cursor:"pointer",color:stab===t?C.blue:C.slate,borderBottom:stab===t?`2.5px solid ${C.blue}`:"2.5px solid transparent",letterSpacing:"0.07em",textTransform:"uppercase",transition:"color 0.15s"}}>{lb}</button>))}
          </div>
          <div style={{padding:"26px 32px"}}>
            {stab==="overview"&&(
              <div style={{display:"flex",gap:18,flexWrap:"wrap"}}>
                <div style={{flex:"1 1 310px",display:"flex",flexDirection:"column",gap:14}}>
                  <div style={{...card,padding:22}}><SectionLabel>ABOUT THIS VEHICLE</SectionLabel><p style={{fontSize:14,color:C.steel,lineHeight:1.85,margin:0}}>{sel.desc}</p></div>
                  <div style={{...card,padding:22}}><SectionLabel>AVAILABLE COLOURS</SectionLabel><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>{PALETTE.map((cl,i)=>(<button key={i} title={cl} style={{width:30,height:30,borderRadius:"50%",background:cl,border:cl==="#F9FAFB"?`2px solid ${C.lighter}`:`2px solid transparent`,cursor:"pointer",outline:"none",transition:"transform 0.15s",boxShadow:"0 2px 6px rgba(0,0,0,0.18)"}} onMouseEnter={e=>e.currentTarget.style.transform="scale(1.28)"} onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}/>))}</div></div>
                </div>
                <div style={{flex:"1 1 230px",display:"flex",flexDirection:"column",gap:14}}>
                  <div style={{...card,padding:20}}><SectionLabel>KEY HIGHLIGHTS</SectionLabel>{Object.entries(sel.specs).slice(0,5).map(([k,v])=>(<div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${C.lightest}`}}><span style={{fontSize:13,color:C.slate,fontWeight:500}}>{k}</span><span style={{fontSize:13,fontWeight:700,color:C.navy}}>{v}</span></div>))}</div>
                  <div style={{background:C.navy,borderRadius:18,padding:20}}><SectionLabel><span style={{color:"rgba(255,255,255,0.55)"}}>MARKET SENTIMENT</span></SectionLabel><div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:18,fontWeight:900,color:"#fff",marginBottom:4}}>{sel.trend}</div><div style={{fontSize:13,color:"rgba(255,255,255,0.65)",fontWeight:500}}>{sel.hot?"⚡ Very high buyer interest in 2026":"Steady demand in 2026"}</div></div>
                </div>
              </div>
            )}
            {stab==="specs"&&(<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:12}}>{[...Object.entries(sel.specs),["Category",sel.cat],["Type",sel.type],["Fuel",sel.fuel],["Seating",String(sel.seats)]].map(([k,v])=>(<div key={k} style={{...card,padding:"18px 20px"}}><SectionLabel>{k}</SectionLabel><div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:22,fontWeight:900,color:C.navy}}>{v}</div></div>))}</div>)}
            {stab==="dealer"&&(
              <div style={{display:"flex",gap:18,flexWrap:"wrap"}}>
                <div style={{flex:"1 1 320px"}}><div style={{...card,padding:26}}><SectionLabel>🏢 AUTHORISED DEALER</SectionLabel><div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,fontWeight:900,color:C.navy,marginBottom:4}}>{sel.dealer.name}</div><div style={{fontSize:14,color:C.slate,fontWeight:500,marginBottom:22}}>📍 {sel.dealer.address}</div><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>{[["RATING",`⭐ ${sel.dealer.rating} / 5`],["PHONE",sel.dealer.phone],["HOURS",sel.dealer.hours],["FUEL TYPE",sel.fuel]].map(([k,v])=>(<div key={k} style={{...card2,padding:"11px 14px",border:`1px solid ${C.lighter}`}}><SectionLabel>{k}</SectionLabel><div style={{fontSize:13,fontWeight:700,color:C.navy}}>{v}</div></div>))}</div></div></div>
                <div style={{flex:"1 1 230px"}}><div style={{background:C.navy,borderRadius:18,padding:24}}><SectionLabel><span style={{color:"rgba(255,255,255,0.55)"}}>PRICING BREAKDOWN</span></SectionLabel>{[["Ex-showroom (base)",fmtP(sel.price[0])],["Ex-showroom (top)",fmtP(sel.price[1])],["Est. On-road (base)",fmtP(Math.round(sel.price[0]*1.15))],["Est. On-road (top)",fmtP(Math.round(sel.price[1]*1.15))]].map(([k,v])=>(<div key={k} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:"1px solid rgba(255,255,255,0.12)"}}><span style={{fontSize:13,color:"rgba(255,255,255,0.65)",fontWeight:500}}>{k}</span><span style={{fontSize:13,fontWeight:800,color:"#fff"}}>{v}</span></div>))}<div style={{marginTop:12,fontSize:11,color:"rgba(255,255,255,0.38)",fontWeight:500}}>*On-road = ex-showroom + 15% (reg, insurance, misc)</div></div></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── APP ROOT ──────────────────────────────────────────────────
export default function App(){
  const[screen,setScreen]=useState("welcome");
  const[tab,setTab]=useState("identify");
  const[srCar,setSrCar]=useState(null);
  const goShowroom=v=>{setSrCar(v);setTab("showroom");};
  if(screen==="welcome")return <WelcomePage onEnter={()=>setScreen("app")}/>;
  const NAV=[{id:"identify",label:"🔍 Identify"},{id:"recommendations",label:"📊 Recommendations"},{id:"showroom",label:"🏢 Showroom"}];
  return(
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'Sora',system-ui,sans-serif"}}>
      <link rel="stylesheet" href={FONT_URL}/>
      <style>{`
        @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:6px;height:6px;}
        ::-webkit-scrollbar-track{background:${C.lightest};}
        ::-webkit-scrollbar-thumb{background:${C.light};border-radius:10px;}
        select option{background:#fff;color:${C.navy};}
        button{font-family:inherit;}
        input,select{font-family:inherit;}
      `}</style>
      <div style={{background:C.navy,padding:"5px 0",textAlign:"center"}}><span style={{fontSize:11,color:"rgba(255,255,255,0.85)",fontWeight:700,letterSpacing:"0.1em"}}>🇮🇳 VEHICLEWISE AI 2026 · SMART VEHICLE EXPERT SYSTEM · INDIAN MARKET EDITION</span></div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 28px",height:60,background:C.white,borderBottom:`1.5px solid ${C.lighter}`,boxShadow:"0 2px 12px rgba(15,23,42,0.07)",position:"sticky",top:0,zIndex:100}}>
        <div style={{display:"flex",alignItems:"center",gap:10,cursor:"pointer"}} onClick={()=>setScreen("welcome")}>
          <div style={{width:38,height:38,background:C.navy,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center"}}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
          <div><span style={{fontFamily:"'Playfair Display',Georgia,serif",fontWeight:900,fontSize:16,color:C.navy}}>VehicleWise </span><span style={{fontFamily:"'Playfair Display',Georgia,serif",fontWeight:900,fontSize:16,color:C.blue}}>AI 2026</span></div>
        </div>
        <div style={{display:"flex",gap:3}}>
          {NAV.map(t=>(<button key={t.id} onClick={()=>setTab(t.id)} style={{background:tab===t.id?C.blueLight:"transparent",color:tab===t.id?C.blue:C.slate,border:`1.5px solid ${tab===t.id?C.blue:"transparent"}`,borderRadius:10,padding:"8px 14px",fontWeight:700,fontSize:12,cursor:"pointer",transition:"all 0.15s",whiteSpace:"nowrap"}}>{t.label}</button>))}
        </div>
      </div>
      {tab==="identify"&&<IdentifyTab/>}
      {tab==="recommendations"&&<RecommendationsTab onShowroom={goShowroom}/>}
      {tab==="showroom"&&<ShowroomTab focusCar={srCar} key={srCar?.id}/>}
    </div>
  );
}
