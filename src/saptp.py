# Tab „Săptămâna”: pașii pentru evenimentele săptămânii, cu bife (doar administratorul); separat cu ?sapt
h=open("base2.html",encoding="utf-8").read()
def rep(a,b):
    global h
    assert h.count(a)==1,("x",a[:90]); h=h.replace(a,b)
rep('''    <button role="tab" aria-selected="false" aria-controls="v-bani" data-view="bani" class="edit-only">Bani</button>''','''    <button role="tab" aria-selected="false" aria-controls="v-bani" data-view="bani" class="edit-only">Bani</button>
    <button role="tab" aria-selected="false" aria-controls="v-sapt" data-view="sapt" class="edit-only">Săptămâna</button>''')
rep('<section class="view" id="v-bani" role="tabpanel" hidden=""></section>','<section class="view" id="v-bani" role="tabpanel" hidden=""></section>\n  <section class="view" id="v-sapt" role="tabpanel" hidden=""></section>')
rep('if(tb==="bani"){','if(tb==="sapt"){h.innerHTML=`Săptămâna<span class="yr">pașii până la eveniment</span>`;return}if(tb==="bani"){')
rep('\n/* After a save reloads the page, reopen what was being edited */',"\n"+open("sapt.js",encoding="utf-8").read()+'\n/* After a save reloads the page, reopen what was being edited */')
rep("</style>\n</head>",""".sp-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:8px 0 8px}.sp-big{text-align:right}.sp-big b{display:block;font-size:2.4rem;line-height:1}.sp-big small{color:var(--muted)}
.sp-bar{height:10px;border-radius:5px;background:var(--line);overflow:hidden;margin:0 0 14px}.sp-bar i{display:block;height:100%;background:#2F7253;transition:width .3s}
.sp-card{border:1.5px solid var(--line);border-radius:16px;background:var(--card);padding:6px 14px 10px;margin:0 0 12px}.sp-card h3{margin:10px 0 4px;font-size:1rem}
.sp-ev>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;cursor:pointer}.sp-ev>summary::-webkit-details-marker{display:none}
.sp-ev>summary b{display:block;font-size:1.05rem}.sp-ev>summary small{color:var(--muted)}
.sp-pr{font-weight:700;padding:4px 10px;border-radius:999px;background:var(--line);white-space:nowrap}.sp-pr.ok{background:#2F7253;color:#fff}
.sp-g{margin:10px 0 2px;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:700}
.sp-row{display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);cursor:pointer}.sp-row>input{width:22px;height:22px;flex:none;margin-top:1px;accent-color:#2F7253}
.sp-row>span{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}.sp-row small{color:var(--muted);font-size:.82rem}.sp-row small.sp-no{color:#A3321F}
.sp-row.ok b{color:var(--muted);text-decoration:line-through;text-decoration-thickness:1px}
.sp-in{width:100%;box-sizing:border-box;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--paper);color:var(--ink);font:inherit}
.sp-metro{margin:8px 0 4px;padding-top:6px;border-top:1px solid var(--line)}.sp-metro summary{cursor:pointer;font-weight:600}.sp-metro ul{margin:8px 0 10px;padding-left:20px;line-height:1.6}
.sp-sep{margin-top:16px}
html.only-sapt nav.tabs{display:none!important}
.sp-x{border:0;background:none;color:var(--muted);font-size:1.1rem;line-height:1;padding:2px 6px;cursor:pointer;align-self:flex-start}
.sp-note{display:flex;gap:8px;align-items:baseline;margin:6px 0;padding:8px 10px;border-radius:10px;background:var(--paper);border:1px solid var(--line)}.sp-note small{color:var(--muted);margin-left:auto;white-space:nowrap}
.sp-chat-h{display:flex;justify-content:space-between;align-items:center}.sp-clr{font-size:.8rem}
.sp-log{max-height:42vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:6px 0}
.sp-m{margin:0;padding:8px 12px;border-radius:14px;max-width:85%;white-space:pre-wrap;line-height:1.4}
.sp-eu{align-self:flex-end;background:#2F7253;color:#fff;border-bottom-right-radius:4px}.sp-ea{align-self:flex-start;background:var(--paper);border:1px solid var(--line);border-bottom-left-radius:4px}
.sp-act{align-self:center;color:var(--muted);font-size:.85rem;background:none;text-align:center}.sp-wait{opacity:.7}
.sp-form{display:flex;gap:8px;align-items:flex-end;margin-top:6px}.sp-form textarea{flex:1;resize:none;box-sizing:border-box;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--paper);color:var(--ink);font:inherit;min-height:44px}
.sp-mic{border:1.5px solid var(--line);background:var(--paper);border-radius:12px;width:44px;height:44px;font-size:1.2rem;cursor:pointer;flex:none}.sp-mic.on{background:#A3321F;border-color:#A3321F}
.sp-go{height:44px;flex:none}
.en-mn{display:flex;flex-wrap:wrap;gap:6px}.ev-menu .ev-rec{margin:0 4px 6px 0}
.en-split{margin:4px 0 14px;padding:12px 14px;border:1.5px solid var(--line);border-radius:14px;background:var(--card)}.en-split p{margin:0 0 8px}
</style>
</head>""")
# barurile aceluiași eveniment (… · BAR 1, BAR 2) au firesc aceleași persoane și oră: nu e o greșeală
rep("a.time===b.time&&dKey(a.date)===dKey(b.date))","a.time===b.time&&dKey(a.date)===dKey(b.date)&&!(/\\bBAR \\d+$/i.test(a.name)&&/\\bBAR \\d+$/i.test(b.name)))")
open("base2.html","w",encoding="utf-8").write(h)
print("sapt ok")
