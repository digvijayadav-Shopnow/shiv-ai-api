const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const STORE = {tasks:"shivai_tasks_v1",notes:"shivai_notes_v1",endpoint:"shivai_worker_url_v1"};
let history = [];
let busy = false;
const read = (key, fallback=[]) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showView(view){
  $$(".view").forEach(v=>v.classList.remove("active"));
  $(`#${view}View`).classList.add("active");
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  $("#topTitle").textContent=({chat:"AI Assistant",dashboard:"Dashboard",tasks:"My Tasks",notes:"Notes"})[view];
  $("#sidebar").classList.remove("open");
  if(view==="dashboard")renderDashboard(); if(view==="tasks")renderTasks(); if(view==="notes")renderNotes();
}
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#newChatBtn").addEventListener("click",()=>{history=[];$("#messages").innerHTML="";$("#welcome").hidden=false;$("#promptInput").value="";showView("chat");});
$$("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{showView("chat");$("#welcome").hidden=true;$("#promptInput").value=b.dataset.prompt;sendMessage();}));

function addMessage(role,text){
  const row=document.createElement("div");row.className=`message ${role}`;
  const avatar=role==="assistant"?'<div class="msg-avatar">S</div>':"";
  const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
  row.innerHTML=avatar;row.appendChild(bubble);$("#messages").appendChild(row);row.scrollIntoView({block:"nearest",behavior:"smooth"});
}
function setBusy(value){busy=value;$("#sendBtn").disabled=value;$("#sendBtn").textContent=value?"…":"↑";}
async function sendMessage(){
  const input=$("#promptInput"), message=input.value.trim(); if(!message||busy)return;
  input.value="";input.style.height="auto";$("#welcome").hidden=true;showView("chat");addMessage("user",message);history.push({role:"user",parts:[{text:message}]});
  const endpoint=localStorage.getItem(STORE.endpoint);
  if(!endpoint){addMessage("assistant","Your chat interface is ready, but the AI connection is not configured yet. Open Settings & setup and add your Cloudflare Worker URL. Follow README.md to deploy it securely.");return;}
  setBusy(true);const typing=document.createElement("div");typing.className="typing";typing.textContent="Shiv AI is thinking…";$("#messages").appendChild(typing);
  try{
    const response=await fetch(endpoint.replace(/\/$/,"")+"/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-20)})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Request failed");
    const answer=data.reply||"I couldn't create a response. Please try again.";
    history.push({role:"model",parts:[{text:answer}]});typing.remove();addMessage("assistant",answer);
  }catch(err){typing.remove();history.pop();addMessage("assistant",`I couldn't reach the AI service. ${err.message}. Check your Worker URL and deployment, then try again.`);}
  finally{setBusy(false);}
}
$("#sendBtn").addEventListener("click",sendMessage);
$("#promptInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
$("#promptInput").addEventListener("input",e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,150)+"px";});

const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
$("#voiceBtn").addEventListener("click",()=>{
  if(!SpeechRecognition){toast("Voice input is not supported in this browser. Try Chrome.");return;}
  const recognition=new SpeechRecognition();recognition.lang="en-IN";recognition.interimResults=false;recognition.onresult=e=>{$("#promptInput").value=e.results[0][0].transcript;$("#promptInput").focus();};recognition.onerror=()=>toast("Voice input could not start. Check microphone permission.");recognition.start();
});

function renderTasks(){
  const tasks=read(STORE.tasks);$("#taskSummary").textContent=`${tasks.length} task${tasks.length===1?"":"s"}`;
  $("#taskList").innerHTML=tasks.length?tasks.map(t=>`<div class="task-row ${t.done?"done":""}"><input type="checkbox" data-task="${t.id}" ${t.done?"checked":""} aria-label="Complete task"><span>${escapeHTML(t.text)}</span><button class="delete-btn" data-delete-task="${t.id}" aria-label="Delete task">×</button></div>`).join(""):'<div class="empty-state">No tasks yet. Add your first task above.</div>';
  $$("[data-task]").forEach(el=>el.addEventListener("change",()=>{const a=read(STORE.tasks);const t=a.find(x=>x.id===el.dataset.task);if(t)t.done=el.checked;write(STORE.tasks,a);renderTasks();}));
  $$("[data-delete-task]").forEach(el=>el.addEventListener("click",()=>{write(STORE.tasks,read(STORE.tasks).filter(t=>t.id!==el.dataset.deleteTask));renderTasks();}));
}
$("#taskForm").addEventListener("submit",e=>{e.preventDefault();const text=$("#taskInput").value.trim();if(!text)return;const a=read(STORE.tasks);a.unshift({id:crypto.randomUUID(),text,done:false});write(STORE.tasks,a);$("#taskInput").value="";renderTasks();toast("Task added.");});
$("#clearDoneBtn").addEventListener("click",()=>{write(STORE.tasks,read(STORE.tasks).filter(t=>!t.done));renderTasks();});
function renderNotes(){
  const notes=read(STORE.notes);$("#notesList").innerHTML=notes.length?notes.map(n=>`<article class="note-card"><button class="delete-btn" data-delete-note="${n.id}" aria-label="Delete note">×</button><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.body)}</p><small>${new Date(n.created).toLocaleString()}</small></article>`).join(""):'<div class="empty-state">No notes saved yet.</div>';
  $$("[data-delete-note]").forEach(el=>el.addEventListener("click",()=>{write(STORE.notes,read(STORE.notes).filter(n=>n.id!==el.dataset.deleteNote));renderNotes();}));
}
$("#noteForm").addEventListener("submit",e=>{e.preventDefault();const title=$("#noteTitle").value.trim(),body=$("#noteBody").value.trim();if(!title||!body)return;const a=read(STORE.notes);a.unshift({id:crypto.randomUUID(),title,body,created:Date.now()});write(STORE.notes,a);$("#noteForm").reset();renderNotes();toast("Note saved on this device.");});
function renderDashboard(){
  const tasks=read(STORE.tasks),notes=read(STORE.notes);$("#completedCount").textContent=tasks.filter(t=>t.done).length;$("#pendingCount").textContent=tasks.filter(t=>!t.done).length;$("#notesCount").textContent=notes.length;
  $("#todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  const pending=tasks.filter(t=>!t.done).slice(0,5);$("#dashboardTasks").innerHTML=pending.length?pending.map(t=>`<div class="dashboard-task">○ &nbsp;${escapeHTML(t.text)}</div>`).join(""):"No pending tasks. Add one in My Tasks.";
}

$("#settingsBtn").addEventListener("click",()=>{$("#apiEndpoint").value=localStorage.getItem(STORE.endpoint)||"";$("#connectionStatus").textContent="";$("#settingsDialog").showModal();});
$("#closeSettings").addEventListener("click",()=>$("#settingsDialog").close());
$("#saveSettings").addEventListener("click",()=>{const url=$("#apiEndpoint").value.trim();if(!/^https:\/\/.+/.test(url)){toast("Enter a valid HTTPS Worker URL.");return;}localStorage.setItem(STORE.endpoint,url.replace(/\/$/,""));$("#settingsDialog").close();toast("Worker URL saved.");});
$("#testConnection").addEventListener("click",async()=>{const url=$("#apiEndpoint").value.trim().replace(/\/$/,"");if(!url){$("#connectionStatus").textContent="Enter your Worker URL first.";return;}$("#connectionStatus").textContent="Testing…";try{const r=await fetch(url+"/health");const d=await r.json();if(!r.ok)throw new Error(d.error||"Not available");$("#connectionStatus").textContent="✓ Connected. Shiv AI service is reachable."; }catch(e){$("#connectionStatus").textContent="Connection failed: "+e.message;}});
renderTasks();renderNotes();renderDashboard();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
