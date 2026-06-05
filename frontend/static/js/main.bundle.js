(()=>{function h(r,e,t,n,o="\u{1F4A7}",d=""){let c=t==="\u20AC"||t==="kWh",s=Number(e).toLocaleString(void 0,{minimumFractionDigits:c?2:3,maximumFractionDigits:c?2:3});return`
        <div class="card-modern ${d}">
            <div class="card-header">
                <h3>${r}</h3>
                <div class="card-icon">${o}</div>
            </div>
            <div class="value-display-large">
                ${s} <small>${t}</small>
            </div>
            <div class="sub-values-modern">
                ${n}
            </div>
        </div>
    `}function u(r,e,t="",n="\u{1F4A1}",o="",d=""){return`
        <div class="card-modern ${o}" style="padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 75px; margin-bottom: 0;">
            <div style="display: flex; align-items: flex-start; gap: 12px;">
                <div style="font-size: 22px; opacity: 0.8; display: flex; align-items: center; margin-top: 2px;">${n}</div>
                <div style="display: flex; flex-direction: column; gap: 2px;">
                    <h4 style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; line-height: 1.2; margin: 0;">${r}</h4>
                    ${t?`<span style="color: var(--text-muted); font-size: 0.7rem; opacity: 0.8; line-height: 1.1;">${t}</span>`:""}
                    ${d?`<span style="color: var(--text-muted); font-size: 0.65rem; opacity: 0.6; display: inline; white-space: nowrap;">${d}</span>`:""}
                </div>
            </div>
            <div style="font-size: 1.25rem; font-weight: 700; color: var(--text-main); white-space: nowrap; text-align: right;">
                ${e}
            </div>
        </div>
    `}var m=null;function _(r,e){let t=document.getElementById(r);if(!t)return;m&&m.destroy();let n=e.map(s=>s.zeit||s.zeitraum),o=e.map(s=>s.wasser),d=e.map(s=>s.gas),c=e.map(s=>s.warmwasser);m=new Chart(t,{type:"line",data:{labels:n,datasets:[{label:"Wasser Gesamt (m\xB3)",data:o,borderColor:"#38bdf8",backgroundColor:"rgba(56, 189, 248, 0.03)",borderWidth:1.8,pointRadius:1.5,pointHoverRadius:4,tension:.2,yAxisID:"y"},{label:"Warmwasser (m\xB3)",data:c,borderColor:"#f43f5e",backgroundColor:"rgba(244, 63, 94, 0.03)",borderWidth:1.8,pointRadius:1.5,pointHoverRadius:4,tension:.2,yAxisID:"y"},{label:"Gas (m\xB3)",data:d,borderColor:"#fb923c",backgroundColor:"rgba(251, 146, 60, 0.03)",borderWidth:1.8,pointRadius:1.5,pointHoverRadius:4,tension:.2,yAxisID:"yGas"}]},options:{responsive:!0,maintainAspectRatio:!1,scales:{x:{type:"category",grid:{color:"#334155"},ticks:{color:"#94a3b8",autoSkip:!0,autoSkipPadding:20,maxTicksLimit:12,maxRotation:0,minRotation:0}},y:{type:"linear",display:!0,position:"left",grid:{color:"#334155"},ticks:{color:"#94a3b8"},title:{display:!0,text:"Wasser / Warmwasser m\xB3",color:"#94a3b8"}},yGas:{type:"linear",display:!0,position:"right",grid:{drawOnChartArea:!1},ticks:{color:"#94a3b8"},title:{display:!0,text:"Gas m\xB3",color:"#94a3b8"}}}}})}function z(r){!m||!r||r.length===0||(m.data.labels=r.map(e=>e.zeit||e.zeitraum),m.data.datasets[0].data=r.map(e=>e.wasser),m.data.datasets[1].data=r.map(e=>e.warmwasser),m.data.datasets[2].data=r.map(e=>e.gas),m.update())}var $={Heute:"today",Gestern:"gestern","Diese Woche":"woche","Letzte 7 Tage":"7tage","Letzte 30 Tage":"30tage","Dieser Monat":"monat"},F="em-period-label";function E(r){let e=new Date,t=new Date,n=new Date;switch(t.setHours(0,0,0,0),n.setHours(23,59,59,999),r){case"today":break;case"gestern":t.setDate(e.getDate()-1),n.setDate(e.getDate()-1);break;case"woche":{let o=e.getDay();t.setDate(e.getDate()-o+(o===0?-6:1));break}case"7tage":t.setDate(e.getDate()-6);break;case"30tage":t.setDate(e.getDate()-29);break;case"monat":t.setDate(1);break}return{from:b(t),to:b(n)}}function b(r){return r.getFullYear()+"-"+String(r.getMonth()+1).padStart(2,"0")+"-"+String(r.getDate()).padStart(2,"0")}function W(r,e){let t=localStorage.getItem(F)||"Heute";!$[t]&&!t.startsWith("Jahr ")&&t!=="Individuell"&&(t="Heute");let n=new Date().getFullYear(),o="";for(let a=n;a>=2024;a--)o+=`<option value="${a}">Jahr ${a}</option>`;if(!document.getElementById("ds-styles")){let a=document.createElement("style");a.id="ds-styles",a.textContent=`
            .ds-wrap { position: relative; display: inline-flex; align-items: center; gap: 8px; margin-bottom: 15px; }
            .ds-label { font-size: 0.9rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600; letter-spacing: 0.05em; }
            .ds-btn {
                padding: 8px 16px; border-radius: 8px;
                border: 1px solid #334155; background: var(--bg-card);
                color: var(--text-main); cursor: pointer; font-size: .85rem; font-weight: 600; font-family: inherit;
            }
            .ds-btn::after { content: " \u25BE"; opacity: .6; }
            .ds-dropdown {
                position: absolute;
                top: calc(100% + 6px);
                right: 0;               /* \u{1F527} Schmiegt sich b\xFCndig an den rechten Rand */
                min-width: 220px;
                border-radius: 12px;
                padding: 6px;
                z-index: 9999;          /* \u{1F527} H\xF6chste Ebene: \xDCberlagert das Canvas-Chart fehlerfrei */
                max-height: 420px;
                overflow-y: auto;
                box-shadow: 0 16px 48px rgba(0,0,0,.6);
                background: #1e293b;
                border: 1px solid #334155;
            }
            .ds-dropdown.hidden { display: none; }
            .ds-section { font-size: .7rem; font-weight: 700; color: var(--text-muted); padding: 8px 12px 2px; text-transform: uppercase; letter-spacing: .5px; }
            .ds-item { padding: 8px 12px; border-radius: 8px; font-size: .85rem; color: var(--text-main); cursor: pointer; }
            .ds-item:hover { background: rgba(255,255,255,.05); }
            .ds-item.active { background: var(--color-water); color: var(--bg-dark); font-weight: 600; }
            .ds-select { width: calc(100% - 24px); margin: 4px 12px; padding: 6px; border-radius: 6px; border: 1px solid #334155; background: var(--bg-dark); color: var(--text-main); font-size: .82rem; }
            .ds-custom { padding: 8px 12px; display: none; }
            .ds-custom.show { display: flex; flex-direction: column; gap: 6px; }
            .ds-custom input { padding: 6px; border-radius: 6px; border: 1px solid #334155; background: var(--bg-dark); color: var(--text-main); font-size: .82rem; font-family: inherit; }
            .ds-custom button { padding: 6px; border-radius: 6px; border: none; background: var(--color-water); color: var(--bg-dark); font-size: .82rem; cursor: pointer; font-weight: 600; }
        `,document.head.appendChild(a)}let d=document.createElement("div");d.className="ds-wrap",d.innerHTML=`
        <span class="ds-label">\u{1F4C5} Zeitraum:</span>
        <button class="ds-btn" id="dsBtn">${t}</button>
        <div class="ds-dropdown hidden" id="dsDrop">
            <div class="ds-section">Relativ</div>
            <div class="ds-item" data-key="today">Heute</div>
            <div class="ds-item" data-key="gestern">Gestern</div>
            <div class="ds-item" data-key="woche">Diese Woche</div>
            <div class="ds-item" data-key="7tage">Letzte 7 Tage</div>
            <div class="ds-item" data-key="30tage">Letzte 30 Tage</div>
            <div class="ds-item" data-key="monat">Dieser Monat</div>
            <div class="ds-section">Archiv</div>
            <select class="ds-select" id="dsYear">
                <option value="">Jahr ausw\xE4hlen\u2026</option>
                ${o}
            </select>
            <div class="ds-section" style="cursor:pointer; margin-top:5px;" id="dsCustomToggle">Individuell\u2026</div>
            <div class="ds-custom" id="dsCustom">
                <input type="date" id="dsFrom">
                <input type="date" id="dsTo">
                <button id="dsApply">Anwenden</button>
            </div>
        </div>
    `,r.appendChild(d);let c=d.querySelector("#dsBtn"),s=d.querySelector("#dsDrop"),i=d.querySelector("#dsYear"),l=d.querySelector("#dsCustomToggle"),p=d.querySelector("#dsCustom"),g=d.querySelector("#dsFrom"),x=d.querySelector("#dsTo"),y=d.querySelector("#dsApply");c.addEventListener("click",a=>{a.stopPropagation(),s.classList.toggle("hidden")}),document.addEventListener("click",()=>s.classList.add("hidden")),s.addEventListener("click",a=>a.stopPropagation()),l.addEventListener("click",()=>p.classList.toggle("show"));function f(a,k,v){t=a,localStorage.setItem(F,a),c.textContent=a,s.classList.add("hidden"),s.querySelectorAll(".ds-item").forEach(L=>{L.classList.toggle("active",L.textContent.trim()===a)}),e(k,v)}s.querySelectorAll(".ds-item").forEach(a=>{a.addEventListener("click",()=>{let k=a.getAttribute("data-key"),v=E(k);f(a.textContent.trim(),v.from,v.to)})}),i.addEventListener("change",()=>{if(!i.value)return;let a=i.value;f(`Jahr ${a}`,`${a}-01-01`,`${a}-12-31`)}),y.addEventListener("click",()=>{!g.value||!x.value||f("Individuell",g.value,x.value)});function w(){if($[t]){let a=E($[t]);e(a.from,a.to)}else if(t.startsWith("Jahr ")){let a=t.replace("Jahr ","");e(`${a}-01-01`,`${a}-12-31`)}else e(g.value||b(new Date),x.value||b(new Date))}return w}var C=!0,D="",S="";async function R(){let r=document.getElementById("filter-container");r&&W(r,async(t,n)=>{D=t,S=n,await I(t,n)})(),setInterval(G,3e4)}async function G(){D&&S&&await I(D,S)}async function I(r,e){try{let t=await fetch(`api/v1/consumption/range?start=${r}&end=${e}`);if(!t.ok)return;let n=await t.json();n&&n.version&&(T=n.version),H(n);let o=n.kpi,d=document.getElementById("kpi-container");if(d&&o){let c=`Schnitt: ${o.stats.mean_wasser.toLocaleString(void 0,{minimumFractionDigits:3})} m\xB3/Eintrag`,s=`Schnitt: ${o.stats.mean_gas.toLocaleString(void 0,{minimumFractionDigits:3})} m\xB3/Eintrag`,i=o.kosten.kosten_wasser+o.kosten.kosten_gas;d.innerHTML=`
                ${h("Wasser Gesamt",o.verbrauch_total_wasser,"m\xB3",c,"\u{1F6B0}","water")}
                ${h("Warmwasser",o.verbrauch_total_warmwasser,"m\xB3",`Kaltwasser: ${o.verbrauch_total_kaltwasser.toLocaleString(void 0,{minimumFractionDigits:3})} m\xB3`,"\u2668\uFE0F","gas")}
                ${h("Gasverbrauch",o.verbrauch_total_gas,"m\xB3",s,"\u{1F525}","gas")}
                ${h("Kosten Zeitraum",i,"\u20AC",`Gas: ${o.kosten.kosten_gas.toLocaleString(void 0,{minimumFractionDigits:2})} \u20AC`,"\u{1F4B0}","water")}
            `}if(n.verlauf&&n.verlauf.length>0){let c=n.verlauf.map(s=>{let i=s.zeitraum;if(i&&i.includes(" "))try{let l=i.split(" "),p=l[0].split("-"),g=p[0].slice(-2);r===e?i=l[1].substring(0,5):i=`${p[2]}.${p[1]}.${g} ${l[1].substring(0,5)}`}catch{i=s.zeitraum}else if(i&&i.includes("-W"))try{i=`KW ${parseInt(i.split("W")[1],10)}`}catch{i=s.zeitraum}else if(i&&i.includes("-"))try{let l=i.split("-"),p=l[0].slice(-2);l.length===3?i=`${l[2]}.${l[1]}.${p}`:l.length===2&&(i=`${l[1]}.${p}`)}catch{i=s.zeitraum}return{...s,zeit:i}});C?(_("consumptionChart",c),C=!1):z(c)}}catch(t){console.error("Fehler beim Verarbeiten der API-Daten:",t)}}function H(r){let e=r.kpi,t=r.live,n=document.getElementById("mini-kpi-container");if(n&&e&&t){let o=e.stats.trend_gas>0?"\u{1F53A}":"\u{1F53B}",d=e.stats.trend_gas>0?"gas":"water",c=t.wasser_current||0,s=t.warmwasser_current||0,i=0;c>0&&(i=Math.round(s/c*100*10)/10);let l={day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"},p=t.watermeter_ts?new Date(t.watermeter_ts).toLocaleString("de-DE",l):"--",g=t.warmwasser_ts?new Date(t.warmwasser_ts).toLocaleString("de-DE",l):"--",x=t.gasmeter_ts?new Date(t.gasmeter_ts).toLocaleString("de-DE",l):"--",[y,f]=r.ts.split("T"),w=f.slice(0,8),a=y.split("-").reverse().join(".");n.innerHTML=`
            ${u("Z\xE4hler Wasser",`${t.watermeter.toLocaleString(void 0,{minimumFractionDigits:3})} m\xB3`,"Z\xE4hlerstand","\u{1F6B0}","water",p)}
            ${u("Z\xE4hler Warmwasser",`${t.warmwasser.toLocaleString(void 0,{minimumFractionDigits:3})} m\xB3`,"Z\xE4hlerstand","\u2668\uFE0F","gas",g)}
            ${u("Z\xE4hler Gas",`${t.gasmeter.toLocaleString(void 0,{minimumFractionDigits:2})} m\xB3`,"Z\xE4hlerstand","\u{1F525}","gas",x)}
            ${u("Wasser-Fluss Live",`${t.wasser_current.toFixed(1)} L/min`,"Aktuelle Rate","\u{1F6E1}\uFE0F","water")}
            ${u("Dusch-Faktor (Live)",`${i.toFixed(1)} %`,"Warmwasser-Anteil","\u{1F6C1}","gas")}
            ${u("Gas Trend",`${e.stats.trend_gas.toFixed(1)} m\xB3`,"im gew\xE4hlten Fenster",o,d)}
            ${u("Aktualisiert",w,`Stand: ${a}`,"\u{1F504}","water")}
        `}}var T="3.0.1";console.info(`%c \u26A1 Wasser, Gas Dashboard %c ESM v${T} `,"color:#fff;background:#e94560;padding:4px 8px;border-radius:4px 0 0 4px;font-size:11px","color:#1a1a2e;background:#a8dadc;padding:4px 8px;border-radius:0 4px 4px 0;font-size:11px");document.addEventListener("DOMContentLoaded",R);})();
//# sourceMappingURL=main.bundle.js.map
