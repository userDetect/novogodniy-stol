"use client";
import {useEffect,useRef,useState, type FormEvent} from "react";
import {Check,ChevronDown,Copy,Link2,Plus,Trash2,UsersRound,Utensils,PenLine,ChefHat,RefreshCw,Snowflake,X} from "lucide-react";

const dishes=["Оливье","Салат «Цезарь»","Сельдь под шубой","Запечённая курица","Тарталетки с икрой","Сырная тарелка","Торт «Наполеон»","Рыбная тарелка","Мандарины"];
type Row={id:string;guest:string;dish:string;mine:boolean};
type Session={owner:string};
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
function local(k:string,v?:string){
  try{if(v)localStorage.setItem(k,v);return localStorage.getItem(k)}catch{return null}
}
function photo(i:number){
  return i<0?<span className="photo custom"><ChefHat/></span>:<span className="photo" style={{backgroundPosition:(i%3)*50+"% "+Math.floor(i/3)*50+"%"}}/>;
}
function total(n:number){return n+" "+(n%100>=11&&n%100<=14?"блюд":n%10===1?"блюдо":[2,3,4].includes(n%10)?"блюда":"блюд")}
export default function Menu({server=""}:{server?:string}){
 const [rows,setRows]=useState<Row[]|null>(null);
 const [first,F]=useState(""),[last,L]=useState(""),[own,O]=useState("");
 const [selected,S]=useState<number|null>(null),[more,M]=useState(false);
 const [busy,B]=useState(false),[error,E]=useState(""),[offline,D]=useState(false);
 const [toast,T]=useState(""),[url,U]=useState("");
 const session=useRef<Session|null>(null),version=useRef(0),working=useRef(false);
 const dialog=useRef<HTMLDialogElement>(null),list=useRef<HTMLElement>(null);
 const pending=useRef({data:"",id:""});
 const dish=selected===null?own.trim():dishes[selected];
 async function request(payload:Record<string,string>){
   const seq=++version.current;
   const res=await fetch(server+"/api/menu",{method:"POST",body:JSON.stringify({...session.current,...payload}),credentials:"omit",signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error(String(res.status));
   const entries=await res.json();
   if(!Array.isArray(entries))throw Error();
   if(seq===version.current){setRows(entries);D(false)}
   return entries as Row[];
 }
 async function refresh(){
   if(working.current||!session.current||document.hidden)return;
   try{await request({action:"list"})}catch{D(true)}
 }
 useEffect(()=>{
   const owner=local("edit-key")||key();
   local("edit-key",owner);
   session.current={owner};
   U(location.origin+location.pathname);
   void refresh();
   const timer=setInterval(refresh,5000);

   document.addEventListener("visibilitychange",refresh);
   return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",refresh)}
 },[]);
 useEffect(()=>{if(toast){const t=setTimeout(()=>T(""),3000);return ()=>clearTimeout(t)}},[toast]);
 async function save(e:FormEvent){
   e.preventDefault();
   if(working.current||!session.current)return;
   if(![first,last].every(s=>/\p{L}/u.test(s)))return E("Укажите имя и фамилию.");
   if(!dish)return E("Выберите блюдо или напишите свой вариант.");
   const data={first,last,dish};
   const serialized=JSON.stringify(data);
   if(pending.current.data!==serialized)pending.current={data:serialized,id:key()};
   E("");working.current=true;B(true);
   try{
     const result=await request({action:"add",...data,id:pending.current.id});
     if(!result.some(r=>r.id===pending.current.id&&r.mine))throw Error();
     pending.current.data="";
     S(null);O("");T("Блюдо добавлено в общий список");
     requestAnimationFrame(()=>{const ul=list.current?.querySelector("ul");if(ul)ul.scrollTop=ul.scrollHeight;if(innerWidth<801)list.current?.scrollIntoView({behavior:"smooth"})});
   }catch(e){E(e instanceof Error&&e.message==="409"?"В списке уже 250 блюд.":e instanceof Error&&e.message==="400"?"Проверьте имя, фамилию и название блюда.":"Не удалось подтвердить добавление. Повторите попытку.")}
   finally{working.current=false;B(false)}
 }
 async function remove(row:Row){
   if(working.current||!confirm("Убрать «"+row.dish+"» из списка?"))return;
   working.current=true;B(true);
   try{await request({action:"remove",id:row.id});T("Блюдо удалено")}
   catch{T("Не удалось удалить блюдо. Повторите попытку.")}
   finally{working.current=false;B(false)}
 }
 async function copy(){
   try{await navigator.clipboard.writeText(url);dialog.current?.close();T("Ссылка скопирована")}
   catch{if(!dialog.current?.open)dialog.current?.showModal();dialog.current?.querySelector("input")?.select()}
 }
 return <>
  <header>
    <div className="year"><span/>✦ 2027 ✦<span/></div>
    <h1>Новогодний стол</h1>
    <p>Собираем праздничное меню вместе</p>
  </header>
  <main>
   <form id="add" onSubmit={save}>
    <h2><Utensils/>Что я принесу</h2>
    <div className="names">
     <label>Имя<input required autoComplete="given-name" maxLength={40} value={first} placeholder="Ваше имя" onChange={e=>F(e.target.value)}/></label>
     <label>Фамилия<input required autoComplete="family-name" maxLength={50} value={last} placeholder="Ваша фамилия" onChange={e=>L(e.target.value)}/></label>
    </div>
    <div className="picker"><strong>Выберите блюдо</strong><button type="button" className="more" aria-expanded={more} onClick={()=>M(!more)}>{more?"Свернуть":"Ещё блюда"}<ChevronDown size={16}/></button></div>
    <div className="grid">
    {dishes.map((name,i)=>i<6||more||selected===i?<button type="button" className="tile" key={name} aria-pressed={selected===i} onClick={()=>{S(selected===i?null:i);O("");E("")}}>
      {photo(i)}{name}{selected===i&&<Check size={18}/>}
    </button>:null)}
    </div>
    <label className="other"><PenLine size={18}/><input aria-label="Своё блюдо" maxLength={80} placeholder="Или напишите своё блюдо" value={own} onChange={e=>{O(e.target.value);S(null);E("")}}/></label>
    {dish&&rows?.some(r=>r.dish.toLowerCase()===dish.toLowerCase())&&<p className="notice">Это блюдо уже есть в списке. Можно добавить ещё одну порцию.</p>}
    {error&&<p className="error" role="alert">{error}</p>}
    <button className="primary" disabled={!url||busy}><Plus size={21}/>Добавить в список</button>
    <p className="privacy">Имя, фамилию и блюдо увидят все, у кого есть ссылка.</p>
   </form>
   <section ref={list} id="menu" className={rows?.length?"filled":""}>
    <div className="heading"><h2><UsersRound/>Кто что принесёт</h2>{rows&&<span className="count">{total(rows.length)}</span>}</div>
    {offline&&<button className="retry" onClick={refresh}><RefreshCw size={17}/>Нет связи. Обновить список</button>}
    {rows?.length?<ul>{rows.map(row=><li key={row.id}>{photo(dishes.indexOf(row.dish))}<div><b>{row.dish}</b><span>{row.guest}{row.mine&&" · вы"}</span></div>{row.mine&&<button disabled={busy} onClick={()=>remove(row)} aria-label={"Убрать "+row.dish}><Trash2 size={18}/></button>}</li>)}</ul>:
    <div className="empty">
     <img width="174" height="125" src="./serving.svg" alt=""/>
     <h3>{rows?"Пока здесь пусто":offline?"Список недоступен":url?"Загружаем меню…":"Новогодний стол"}</h3>
     {rows&&<p>Добавьте первое блюдо,<br/>и оно появится здесь</p>}
    </div>}
    <button className="invite" disabled={!url} onClick={()=>dialog.current?.showModal()}><Link2 size={20}/>Пригласить друзей</button>
   </section>
  </main>
  <footer><Snowflake size={16}/> С наступающим! <Snowflake size={16}/></footer>
  <dialog ref={dialog}>
    <button className="close" aria-label="Закрыть" onClick={()=>dialog.current?.close()}><X/></button>
    <h2>Пригласить друзей</h2>
    <p>Отправьте ссылку друзьям. Все, у кого она есть, увидят имена и блюда и смогут добавить свои.</p>
    <input readOnly aria-label="Ссылка на стол" value={url} onFocus={e=>e.target.select()}/>
    <button className="primary" onClick={copy}><Copy size={18}/>Скопировать ссылку</button>
  </dialog>
  {toast&&<div className="toast" role="status">{toast}</div>}
 </>
}
