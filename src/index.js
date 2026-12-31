// VoiceBridge Cloud - 聲音之橋雲端版 (Cloudflare Workers)
// 首次流程: 歡迎 -> 用戶協議 -> 綁定 Kaggle API -> 安裝筆記本 voicebridge -> 完成 -> 主頁
const logo = `<img src="https://share.leleai.bond/f/JQ8VGAN6" alt="VoiceBridge logo" style="height:42px">`;
const page = (body) => new Response(`<!doctype html><html lang="zh-HK"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>聲音之橋</title><style>body{font-family:system-ui,sans-serif;margin:0;background:#0b1220;color:#e5e7eb}main{max-width:520px;margin:auto;padding:20px}button{background:#f97316;color:#fff;border:0;border-radius:12px;padding:12px 20px;font-size:16px;cursor:pointer}input,select{width:100%;padding:12px;border-radius:10px;border:1px solid #334155;background:#111827;color:#e5e7eb;box-sizing:border-box;margin:6px 0 14px}.card{border:1px solid #334155;border-radius:14px;padding:14px;margin:10px 0}hr{border:0;border-top:1px solid #334155}.fab{position:fixed;right:22px;bottom:22px;width:60px;height:60px;border-radius:50%;font-size:32px}</style><main>${body}</main></html>`, {headers:{"content-type":"text/html;charset=utf-8"}});
export default { async fetch(req, env) {
  const u = new URL(req.url);
  if (u.pathname === "/") return page(`<script>if(localStorage.vb_setup_done)location="/home"</script>`+(`${logo}<h1>歡迎使用聲音之橋</h1><p>開源項目 VoiceBridge（Apache-2.0）。貼上影片鏈接，用你自己 Kaggle 顯卡橋接，全自動拆音、翻譯、原聲克隆配音。</p><a href="/agreement"><button>下一步</button></a>`));
  if (u.pathname === "/agreement") return page(`<h1>用戶協議</h1><p>開源免費，自行部署；用自己 Kaggle 帳戶同額度，密鑰只存自己 Cloudflare；只處理有權處理嘅影片，聲線唔可冒充他人；生成內容責任歸用戶。</p><a href="/bind"><button>下一步</button></a>`);
  if (u.pathname === "/bind") return page(`<h1>綁定 Kaggle API</h1><label>API Token<input id="token" type="password"></label><button onclick="localStorage.vb_kaggle_token=document.getElementById('token').value;location='/install'">下一步</button>`);
  if (u.pathname === "/install") return page(`<h1>安裝筆記本</h1><p>需要安裝一個筆記本 <b>voicebridge</b> 到你 Kaggle，模型存硬盤掛載，唔使每次下載。</p><button onclick="installNotebook()">安裝筆記本</button><p id="msg"></p><script>async function installNotebook(){const m=document.getElementById("msg");m.textContent="安裝中…";try{const r=await fetch("/api/install-notebook",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token:localStorage.vb_kaggle_token})});const d=await r.json();m.textContent=d.ok?"安裝成功":"安裝失敗："+d.error;if(d.ok)location="/done";}catch(e){m.textContent="安裝失敗："+e}}</script>`);
  if (u.pathname === "/done") return page(`${logo}<h1>歡迎使用聲音之橋</h1><button onclick="localStorage.vb_setup_done=1;location='/home'">完成</button>`);
  if (u.pathname === "/login") return page(`<h1>登錄</h1><label>密碼<input type="password" id="pw"></label><button onclick="document.cookie='vb_pw='+document.getElementById('pw').value+';path=/';location='/home'">登錄</button><p style="color:#94a3b8">密碼喺 Cloudflare 變數 PASSWORD 設定，唔需要用戶名稱。</p>`);
  if (u.pathname === "/home") { const ok=!!env.PASSWORD && (req.headers.get("cookie")||"").split(";").some(c=>c.trim()==="vb_pw="+env.PASSWORD); if(!ok) return Response.redirect(new URL("/login",req.url),302); return page(`<div style="display:flex;align-items:center">${logo}<button style="margin-left:auto;background:#1f2937" onclick="location='/settings'">設定</button></div><hr><h2>任務</h2><div id="tasks"></div><script>const t=JSON.parse(localStorage.vb_tasks||"[]");document.getElementById("tasks").innerHTML=t.length?t.map(x=>'<div class="card">'+x.url+'<br><small>'+x.status+' · '+x.time+'</small></div>').join(""):'<div class="card">未有任務，按右下角加號生成新任務。</div>';</script><button class="fab" onclick="location='/new'">+</button>`); }
  if (u.pathname === "/new") return page(`<h1>新任務</h1><label>影片鏈接<input id="url" placeholder="粘貼 YouTube 鏈接"></label><details><summary>進階</summary><label>翻譯路線<select><option>英文 → 普通話</option><option>英文 → 粵語</option><option>普通話 → 粵語</option><option>粵語 → 普通話</option></select></label><label>畫質<select><option>1080P</option><option>720P</option></select></label><label>顯卡數量<input type="number" min="1" max="8" value="2"></label><label><input type="checkbox" checked style="width:auto"> 開啓動畫</label><br><label><input type="checkbox" checked style="width:auto"> 水印</label><br><label><input type="checkbox" checked style="width:auto"> 唱歌保留原唱</label></details><br><button onclick="const u=document.getElementById('url').value.trim();if(!u){alert('請粘貼鏈接');return}const t=JSON.parse(localStorage.vb_tasks||'[]');t.unshift({url:u,status:'已新增，等待運行',time:new Date().toLocaleString()});localStorage.vb_tasks=JSON.stringify(t);location='/home'">開始</button>`);
  if (u.pathname === "/settings") return page(`<h1>設定</h1><p>密碼喺 Cloudflare 變數 PASSWORD 設定。</p><button onclick="localStorage.removeItem('vb_setup_done');location='/'">重新設置</button> <button onclick="location='/home'">返回</button>`);
  if (u.pathname === "/api/install-notebook" && req.method === "POST") {
    const {token} = await req.json().catch(()=>({}));
    if (!token) return Response.json({ok:false,error:"未填 Kaggle API Token"});
    const code = "CONFIG={'url':'','route':'en-zh','quality':1080,'gpus':2,'opening_animation':True,'watermark':True,'background_volume':0.7,'keep_singing':True,'voice_library':'','output':'dub','notify':True}\nprint('VoiceBridge notebook ready',CONFIG)";
    // Kaggle 官方文檔: MCP https://www.kaggle.com/mcp, Bearer KGAT token,
    // tools/call save_notebook = 新建/更改筆記本並由頭運行到尾 (snake_case 欄位)
    const r = await fetch("https://www.kaggle.com/mcp", {method:"POST", headers:{authorization:"Bearer "+token,"content-type":"application/json",accept:"application/json, text/event-stream"}, body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"save_notebook",arguments:{new_title:"voicebridge",text:code,language:"python",kernel_type:"script",is_private:true}}})});
    const t = await r.text();
    const ok = r.ok && !t.includes('"isError":true') && !t.includes("error_message");
    return Response.json({ok,error:ok?"":t.slice(0,300)});
  }
  if (u.pathname === "/api/upload-result" && req.method === "POST") {
    const d = await req.json().catch(()=>({}));
    if (env.DB) { await env.DB.prepare("CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, url TEXT, result TEXT, time TEXT)").run(); await env.DB.prepare("INSERT INTO tasks (url,result,time) VALUES (?,?,?)").bind(d.url||"",d.result||"",new Date().toISOString()).run(); }
    return Response.json({ok:true,stored:!!env.DB});
  }
  return new Response("Not found", {status:404});
}};
