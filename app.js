(()=> {
  const box=document.querySelector("#messages"),form=document.querySelector("#form"),input=document.querySelector("#input"),note=document.querySelector("#note"),key="gpt-musume-chat-v2";
  const API_URL="https://gpt-musume-ai.13277747944.workers.dev/chat";
  let history=[];
  try{history=JSON.parse(localStorage.getItem(key)||"[]")}catch(e){}
  function save(){localStorage.setItem(key,JSON.stringify(history.slice(-40)))}
  function add(role,text,saveIt=true){
    const el=document.createElement("div");el.className="msg "+(role==="user"?"user":"bot");
    const b=document.createElement("b");b.textContent=role==="user"?"你":"GPT 娘";
    const p=document.createElement("p");p.textContent=text;el.append(b,p);box.append(el);box.scrollTop=box.scrollHeight;
    if(saveIt){history.push({role:role==="bot"?"assistant":role,content:text});history=history.slice(-40);save()}
  }
  history.forEach(m=>add(m.role==="assistant"?"bot":m.role,m.content||m.text||"",false));
  async function send(text){
    add("user",text);input.value="";input.disabled=true;note.textContent="GPT 娘正在认真思考…";
    const waiting=document.createElement("div");waiting.className="msg bot";waiting.textContent="正在想怎么回答你…";box.append(waiting);box.scrollTop=box.scrollHeight;
    try{
      if(API_URL.startsWith("在这里")) throw new Error("还差最后一步：先部署后端，并把 Worker 网址填入网页。");
      const response=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-20).map(m=>({role:m.role,content:m.content}))})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"服务暂时不可用");
      waiting.remove();add("assistant",data.reply);note.textContent="已连接 AI。聊天记录保存在当前浏览器。";
    }catch(err){waiting.remove();add("assistant","哎呀，连接还没成功："+err.message+"。你可以稍后再试。");note.textContent="AI 连接遇到问题。"}
    finally{input.disabled=false;input.focus()}
  }
  form.addEventListener("submit",e=>{e.preventDefault();const t=input.value.trim();if(t)send(t)});
  document.querySelector("#clear").onclick=()=>{if(confirm("清空当前浏览器中的聊天记录？")){history=[];localStorage.removeItem(key);box.innerHTML="";add("assistant","记录清空啦，我们重新开始吧！",false)}};
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  document.querySelector("#mic").onclick=()=>{
    if(!SR){note.textContent="当前浏览器不支持网页语音识别，请使用键盘听写。";return}
    const r=new SR();r.lang="zh-CN";r.onresult=e=>{input.value=e.results[0][0].transcript;note.textContent="识别完成，请检查文字后发送。"};
    r.onerror=()=>note.textContent="语音输入不可用，请检查麦克风权限。";r.start();note.textContent="正在聆听…"
  };
})();