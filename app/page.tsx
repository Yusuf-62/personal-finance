"use client";

import Image from "next/image";
import FinanceAIBot from "@/components/finance-ai-bot";
import type { FinanceAiDraft } from "@/lib/finance-ai";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarDays, CheckCircle2, ChevronDown, Cloud, CloudOff, Eye, EyeOff, House, Landmark, LoaderCircle, PiggyBank, Plus, Search, X, Trash2 } from "lucide-react";

type Transaction = { id: string; title: string; category: string; date: string; amount: number; type: "income" | "expense"; accountId: string };
type Account = { id: string; name: string; type: string; openingBalance: number; date: string };
type Allocation = { id: string; name: string; amount: number; date: string; targetDate: string; type: "mine" | "planned"; note: string };
type Section = "Home" | "Transaksi" | "Alokasi" | "Rekening";
type FinanceData = { accounts:Account[]; transactions:Transaction[]; allocations:Allocation[] };
type SyncStatus = "loading" | "synced" | "saving" | "offline";
function isFinanceData(value:unknown):value is FinanceData { if(typeof value!=="object"||value===null)return false;const data=value as Partial<FinanceData>;return Array.isArray(data.accounts)&&Array.isArray(data.transactions)&&Array.isArray(data.allocations); }
function mergeById<T extends {id:string}>(remote:T[],legacy:T[]):T[] { const ids=new Set(remote.map(item=>item.id));return [...remote,...legacy.filter(item=>!ids.has(item.id))]; }
function mergeFinanceData(remote:FinanceData,legacy:FinanceData):FinanceData { return {accounts:mergeById(remote.accounts,legacy.accounts),transactions:mergeById(remote.transactions,legacy.transactions),allocations:mergeById(remote.allocations,legacy.allocations)}; }
const nav: {label:Section; icon:typeof House}[] = [
  { label: "Home", icon: House },
  { label: "Transaksi", icon: ArrowLeftRight },
  { label: "Alokasi", icon: PiggyBank },
  { label: "Rekening", icon: Landmark },
];
const money = (n:number) => new Intl.NumberFormat("id-ID", {style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const formatAmountInput = (value:string) => { const digits=value.replace(/\D/g,""); return digits ? Number(digits).toLocaleString("id-ID") : ""; };
const parseAmountInput = (value:string) => Number(value.replace(/\D/g,""));
const isoDate = (d=new Date()) => { const x=new Date(d.getTime()-d.getTimezoneOffset()*60000); return x.toISOString().slice(0,10); };
const formatDate = (v:string) => new Intl.DateTimeFormat("id-ID",{day:"numeric",month:"short",year:"numeric"}).format(new Date(v+"T12:00:00"));
const currentMonth = () => isoDate().slice(0,7);
const formatMonth = (value:string,month:"short"|"long"="long") => new Intl.DateTimeFormat("id-ID",{month,year:"numeric"}).format(new Date(`${value}-01T12:00:00`));
const endOfMonth = (value:string) => { const [year,month]=value.split("-").map(Number); return `${value}-${String(new Date(Date.UTC(year,month,0)).getUTCDate()).padStart(2,"0")}`; };
const monthOptions = Array.from({length:96},(_,index)=>{const date=new Date(new Date().getFullYear(),new Date().getMonth()-60+index,1);const value=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;return {value,label:formatMonth(value,"short")};});

const initialAccounts:Account[] = [
  {id:"bank-utama",name:"Bank utama",type:"Bank",openingBalance:8500000,date:isoDate()},
  {id:"ewallet",name:"E-Wallet",type:"Dompet digital",openingBalance:2500000,date:isoDate()},
  {id:"tunai",name:"Uang tunai",type:"Tunai",openingBalance:1500000,date:isoDate()},
];
const initialTransactions:Transaction[] = [
  {id:"tx1",title:"Gaji bulanan",category:"Gaji",date:isoDate(),amount:7500000,type:"income",accountId:"bank-utama"},
  {id:"tx2",title:"Makan siang",category:"Makanan",date:isoDate(),amount:35000,type:"expense",accountId:"ewallet"},
  {id:"tx3",title:"Belanja kebutuhan",category:"Belanja",date:isoDate(),amount:250000,type:"expense",accountId:"bank-utama"},
];
const initialAllocations:Allocation[] = [
  {id:"al1",name:"Tabungan",amount:1000000,date:isoDate(),targetDate:"",type:"mine",note:""},
  {id:"al2",name:"Dana darurat",amount:2000000,date:isoDate(),targetDate:"",type:"planned",note:"Target dana darurat"},
];

function readStore<T>(key:string, fallback:T):T { try { const value=localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } }

export default function HomePage() {
  const [active,setActive]=useState<Section>("Home");
  const [transactions,setTransactions]=useState(initialTransactions);
  const [accounts,setAccounts]=useState(initialAccounts);
  const [allocations,setAllocations]=useState(initialAllocations);
  const [ready,setReady]=useState(false);
  const [syncStatus,setSyncStatus]=useState<SyncStatus>("loading");
  const skipInitialSave=useRef(true);
  const [hideTotalBalance,setHideTotalBalance]=useState(false);
  const [selectedMonth,setSelectedMonth]=useState(currentMonth());
  const [search,setSearch]=useState("");
  const [modal,setModal]=useState<"transaction"|"allocation"|"account"|null>(null);
  const [title,setTitle]=useState(""); const [category,setCategory]=useState(""); const [amount,setAmount]=useState("");
  const [date,setDate]=useState(isoDate()); const [kind,setKind]=useState<"income"|"expense">("expense");
  const [accountId,setAccountId]=useState(initialAccounts[0].id);
  const [allocationType,setAllocationType]=useState<"mine"|"planned">("mine"); const [targetDate,setTargetDate]=useState(""); const [note,setNote]=useState("");
  const [accountType,setAccountType]=useState("Bank");
  const [toast,setToast]=useState<{message:string;tone:"success"|"error"}|null>(null);
  const [accountToDelete,setAccountToDelete]=useState<Account|null>(null);
  const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

  function notify(message:string,tone:"success"|"error"="success") {
    if(toastTimer.current)clearTimeout(toastTimer.current);
    setToast({message,tone});
    toastTimer.current=setTimeout(()=>setToast(null),3200);
  }

  useEffect(()=>{
    let cancelled=false;
    async function loadFinanceData(){
      const localData:FinanceData={
        transactions:readStore("finance.transactions",initialTransactions),
        accounts:readStore("finance.accounts",initialAccounts),
        allocations:readStore("finance.allocations",initialAllocations),
      };
      const hasLegacyData=["finance.transactions","finance.accounts","finance.allocations"].some(key=>localStorage.getItem(key)!==null);
      let resolvedData=localData;
      let resolvedStatus:SyncStatus="synced";
      let updatedAt:string|undefined;
      try{
        const response=await fetch("/api/finance",{cache:"no-store"});
        if(!response.ok)throw new Error("Could not load cloud data");
        const result=await response.json() as {data?:unknown;updatedAt?:string};
        if(isFinanceData(result.data)){
          resolvedData=result.data;
          updatedAt=result.updatedAt;
          const hasLegacySyncMarker=localStorage.getItem("finance.syncedAt")!==null;
          if(hasLegacyData&&!hasLegacySyncMarker){
            const merged=mergeFinanceData(result.data,localData);
            if(JSON.stringify(merged)!==JSON.stringify(result.data)){
              resolvedData=merged;
              try{
                const saved=await fetch("/api/finance",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:merged})});
                if(!saved.ok)throw new Error("Could not migrate local data");
                const savedResult=await saved.json() as {updatedAt?:string};
                updatedAt=savedResult.updatedAt;
              }catch{resolvedStatus="offline";}
            }
          }
        }else if(hasLegacyData){
          try{
            const saved=await fetch("/api/finance",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:localData})});
            if(!saved.ok)throw new Error("Could not migrate local data");
            const savedResult=await saved.json() as {updatedAt?:string};
            updatedAt=savedResult.updatedAt;
          }catch{resolvedStatus="offline";}
        }
        if(!cancelled){
          setTransactions(resolvedData.transactions);
          setAccounts(resolvedData.accounts);
          setAllocations(resolvedData.allocations);
          localStorage.setItem("finance.transactions",JSON.stringify(resolvedData.transactions));
          localStorage.setItem("finance.accounts",JSON.stringify(resolvedData.accounts));
          localStorage.setItem("finance.allocations",JSON.stringify(resolvedData.allocations));
          if(updatedAt)localStorage.setItem("finance.syncedAt",updatedAt);
          setSyncStatus(resolvedStatus);
        }
      }catch{
        if(!cancelled){
          setTransactions(localData.transactions);
          setAccounts(localData.accounts);
          setAllocations(localData.allocations);
          setSyncStatus("offline");
        }
      }finally{
        if(!cancelled){skipInitialSave.current=true;setReady(true);}
      }
    }
    void loadFinanceData();
    return ()=>{cancelled=true;};
  },[]);
  useEffect(()=>{
    if(!ready)return;
    localStorage.setItem("finance.transactions",JSON.stringify(transactions));
    localStorage.setItem("finance.accounts",JSON.stringify(accounts));
    localStorage.setItem("finance.allocations",JSON.stringify(allocations));
    if(skipInitialSave.current){skipInitialSave.current=false;return;}
    const data:FinanceData={accounts,transactions,allocations};
    const timeout=window.setTimeout(async()=>{
      setSyncStatus("saving");
      try{
        const response=await fetch("/api/finance",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({data})});
        if(!response.ok)throw new Error("Could not save cloud data");
        const result=await response.json() as {updatedAt?:string};
        if(result.updatedAt)localStorage.setItem("finance.syncedAt",result.updatedAt);
        setSyncStatus("synced");
      }catch{setSyncStatus("offline");}
    },450);
    return ()=>window.clearTimeout(timeout);
  },[ready,transactions,accounts,allocations]);

  const monthEndDate=endOfMonth(selectedMonth);
  const filteredTransactions=useMemo(()=>transactions.filter(t=>t.date.slice(0,7)===selectedMonth&&(t.title+" "+t.category).toLowerCase().includes(search.toLowerCase())),[transactions,selectedMonth,search]);
  const filteredAllocations=useMemo(()=>allocations.filter(a=>a.date.slice(0,7)===selectedMonth),[allocations,selectedMonth]);
  const income=filteredTransactions.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const expense=filteredTransactions.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  const actualAllocation=filteredAllocations.filter(a=>a.type==="mine").reduce((s,a)=>s+a.amount,0);
  const plannedAllocation=filteredAllocations.filter(a=>a.type==="planned").reduce((s,a)=>s+a.amount,0);
  const balanceAt=(acc:Account,end:string)=>acc.date<=end?acc.openingBalance+transactions.filter(t=>t.accountId===acc.id&&t.date<=end).reduce((s,t)=>s+(t.type==="income"?t.amount:-t.amount),0):0;
  const totalBalance=accounts.reduce((s,a)=>s+balanceAt(a,monthEndDate),0);
  const accountName=(id:string)=>accounts.find(a=>a.id===id)?.name??"Rekening dihapus";

  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const value=parseAmountInput(amount);if(!title.trim()||!Number.isSafeInteger(value)||value<=0)return;
    const id=crypto.randomUUID();
    if(modal==="transaction")setTransactions(p=>[{id,title:title.trim(),category:category.trim()||"Lainnya",date,amount:value,type:kind,accountId},...p]);
    if(modal==="allocation")setAllocations(p=>[{id,name:title.trim(),amount:value,date,targetDate,type:allocationType,note:note.trim()},...p]);
    if(modal==="account")setAccounts(p=>[{id,name:title.trim(),type:accountType,openingBalance:value,date},...p]);
    const savedMessage=modal==="transaction"?"Transaksi berhasil disimpan":modal==="allocation"?"Alokasi berhasil disimpan":"Rekening berhasil ditambahkan";
    setTitle("");setCategory("");setAmount("");setDate(isoDate());setTargetDate("");setNote("");setModal(null);notify(savedMessage);
  }
  const removeTransaction=(id:string)=>{const item=transactions.find(x=>x.id===id);setTransactions(p=>p.filter(x=>x.id!==id));if(item)notify("Transaksi berhasil dihapus");};
  const removeAllocation=(id:string)=>{const item=allocations.find(x=>x.id===id);setAllocations(p=>p.filter(x=>x.id!==id));if(item)notify("Alokasi berhasil dihapus");};
  const removeAccount=(id:string)=>{const account=accounts.find(x=>x.id===id);if(account)setAccountToDelete(account);};
  const confirmRemoveAccount=()=>{const account=accountToDelete;if(!account)return;setAccounts(p=>p.filter(x=>x.id!==account.id));setAccountId(current=>current===account.id?(accounts.find(x=>x.id!==account.id)?.id??""):current);setAccountToDelete(null);notify(`Rekening ${account.name} dihapus`);};

  function addBotTransaction(draft: FinanceAiDraft) {
    if (!Number.isSafeInteger(draft.amount) || draft.amount <= 0 || !accounts.some((account) => account.id === draft.accountId)) {
      notify("Draft transaksi tidak valid. Periksa kembali rekening dan nominal.", "error");
      return;
    }
    const id = crypto.randomUUID();
    setTransactions((current) => [{ id, ...draft }, ...current]);
    notify("Transaksi ditambahkan dari Finance Assistant.");
  }

  const heading=active==="Home"?"Ringkasan keuangan":active;
  if(!ready)return <main className="app-shell app-loading"><div className="app-loading-card"><Image src="/icons/finance-app.svg" alt="" width={48} height={48} unoptimized/><strong>Menghubungkan data keuangan…</strong><span>Memuat simpanan Anda</span></div></main>;
  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><Image className="app-logo-image" src="/icons/finance-app.svg" alt="" width={36} height={36} unoptimized/><span>my<span className="brand-accent">finance</span></span></div>
      <div className="side-label">MENU UTAMA</div>
      <nav>{nav.map(item=><button key={item.label} className={active===item.label?"nav-item active":"nav-item"} onClick={()=>setActive(item.label)}><item.icon size={18}/><span>{item.label}</span></button>)}</nav>
      <div className="sidebar-bottom"><form className="logout-form" action="/api/auth/logout" method="post"><button className="text-button logout-button" type="submit">Keluar</button></form><div className="profile"><div className="avatar">Y</div><div><strong>Personal</strong><small>Keuangan saya</small></div></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="mobile-brand"><Image className="app-logo-image" src="/icons/finance-app.svg" alt="" width={28} height={28} unoptimized/> my<span className="brand-accent">finance</span></div><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div><div className="top-actions"><div className={"sync-status "+syncStatus} role="status" aria-live="polite" title={syncStatus==="offline"?"Belum tersinkron; data lokal tetap tersimpan":syncStatus==="saving"?"Menyimpan ke Supabase":"Tersinkron dengan Supabase"}>{syncStatus==="offline"?<CloudOff size={16}/>:syncStatus==="saving"||syncStatus==="loading"?<LoaderCircle size={16} className="sync-spinner"/>:<Cloud size={16}/>}<span>{syncStatus==="offline"?"Offline":syncStatus==="saving"?"Menyimpan…":syncStatus==="loading"?"Memuat…":"Tersimpan"}</span></div>
        <label className="date-pill month-filter"><CalendarDays size={16}/><span>Bulan</span><select aria-label="Pilih bulan" value={selectedMonth} onChange={event=>setSelectedMonth(event.target.value)}>{monthOptions.map(month=><option key={month.value} value={month.value}>{month.label}</option>)}</select><ChevronDown size={14}/></label>
      </div></header>
      <div className="content">
        <div className="page-heading"><div><p className="eyebrow">PERSONAL FINANCE</p><h1>{heading}</h1><p className="muted">Periode {formatMonth(selectedMonth)}</p></div>
          <button className="primary-button" onClick={()=>setModal(active==="Transaksi"||active==="Home"?"transaction":active==="Alokasi"?"allocation":"account")}><Plus size={17}/> Tambah {active==="Transaksi"||active==="Home"?"transaksi":active==="Alokasi"?"alokasi":"rekening"}</button>
        </div>

        {active==="Home"&&<><section className="balance-card"><div><p className="card-kicker">TOTAL UANG SAYA</p><h2>{hideTotalBalance?"••••••••":money(totalBalance)}<button type="button" className="balance-visibility" aria-label={hideTotalBalance?"Tampilkan total uang":"Sembunyikan total uang"} onClick={()=>setHideTotalBalance(value=>!value)}>{hideTotalBalance?<Eye size={19}/>:<EyeOff size={19}/>}</button></h2><p className="balance-caption">Saldo rekening per {formatDate(monthEndDate)}</p></div><div className="balance-foot"><span>Masuk {money(income)} · Keluar {money(expense)}</span><span className="balance-period">PERIODE TERPILIH</span></div></section>
          <section className="allocation-grid">
            <article className="allocation-card green"><span className="allocation-label">Pemasukan</span><strong>{money(income)}</strong><small>Dalam periode</small></article>
            <article className="allocation-card red"><span className="allocation-label">Pengeluaran</span><strong>{money(expense)}</strong><small>Dalam periode</small></article>
            <article className="allocation-card purple"><span className="allocation-label">Alokasi saya</span><strong>{money(actualAllocation)}</strong><small>Dalam periode</small></article>
            <article className="allocation-card yellow"><span className="allocation-label">Rencana alokasi</span><strong>{money(plannedAllocation)}</strong><small>Dalam periode</small></article>
          </section>
          <section className="lower-grid"><article className="panel"><PanelHeader title="Transaksi terbaru" onClick={()=>setActive("Transaksi")}/><TransactionList items={filteredTransactions.slice(0,5)} accountName={accountName} onDelete={removeTransaction}/></article><article className="panel"><PanelHeader title="Rekening saya" onClick={()=>setActive("Rekening")}/>{accounts.filter(a=>a.date<=monthEndDate).map(a=><div className="account-row" key={a.id}><div className="account-icon bank"><Landmark size={19}/></div><div className="transaction-info"><strong>{a.name}</strong><small>{a.type}</small></div><strong>{money(balanceAt(a,monthEndDate))}</strong></div>)}</article></section>
        </>}

        {active==="Transaksi"&&<section className="panel"><div className="transaction-tools"><div className="search-box"><Search size={16}/><input aria-label="Cari transaksi" placeholder="Cari transaksi..." value={search} onChange={e=>setSearch(e.target.value)}/></div></div><TransactionList items={filteredTransactions} accountName={accountName} onDelete={removeTransaction}/><div className="transaction-summary">{filteredTransactions.length} transaksi · Masuk {money(income)} · Keluar {money(expense)}</div></section>}

        {active==="Alokasi"&&<section className="panel"><div className="panel-heading"><div><h3>Alokasi saya & rencana</h3><p className="muted">Catat alokasi yang sudah dibuat dan rencana berikutnya.</p></div></div><div className="allocation-grid two"><article className="allocation-card purple"><span className="allocation-label">Sudah dialokasikan</span><strong>{money(actualAllocation)}</strong></article><article className="allocation-card yellow"><span className="allocation-label">Rencana</span><strong>{money(plannedAllocation)}</strong></article></div>{filteredAllocations.map(a=><div className="transaction-row" key={a.id}><div className={"transaction-icon "+(a.type==="mine"?"allocation":"income")}><PiggyBank size={18}/></div><div className="transaction-info"><strong>{a.name}{a.type==="planned"?" · Rencana":""}</strong><small>{formatDate(a.date)}{a.targetDate?" · Target "+formatDate(a.targetDate):""}{a.note?" · "+a.note:""}</small></div><div className="transaction-amount allocation">{money(a.amount)}</div><button className="icon-button compact" aria-label={"Hapus alokasi "+a.name} onClick={()=>removeAllocation(a.id)}><Trash2 size={15}/></button></div>)}</section>}

        {active==="Rekening"&&<section className="panel"><div className="panel-heading"><div><h3>Uang saya</h3><p className="muted">Saldo dihitung dari saldo awal dan transaksi rekening.</p></div></div>{accounts.filter(a=>a.date<=monthEndDate).map(a=><div className="account-row" key={a.id}><div className="account-icon bank"><Landmark size={19}/></div><div className="transaction-info"><strong>{a.name}</strong><small>{a.type} · Dibuat {formatDate(a.date)}</small></div><strong>{money(balanceAt(a,monthEndDate))}</strong><button className="icon-button compact" aria-label={"Hapus rekening "+a.name} onClick={()=>removeAccount(a.id)}><Trash2 size={15}/></button></div>)}{accounts.length===0&&<div className="empty-state">Belum ada rekening. Tambahkan uang/rekening pertama Anda.</div>}</section>}
      </div>
    </section>
    <nav className="mobile-nav">{nav.map(item=><button key={item.label} className={active===item.label?"mobile-nav-item active":"mobile-nav-item"} onClick={()=>setActive(item.label)}><item.icon size={19}/><span>{item.label}</span></button>)}</nav>

    {toast&&<div className={`toast-message ${toast.tone}`} role="status" aria-live="polite"><CheckCircle2 size={19}/><span>{toast.message}</span><button type="button" onClick={()=>setToast(null)} aria-label="Tutup notifikasi"><X size={15}/></button></div>}

    {accountToDelete&&<div className="modal-backdrop confirm-backdrop" onClick={()=>setAccountToDelete(null)}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" onClick={event=>event.stopPropagation()}><div className="confirm-icon"><AlertCircle size={21}/></div><h2 id="delete-account-title">Hapus rekening?</h2><p>Rekening <strong>{accountToDelete.name}</strong> akan dihapus. Riwayat transaksinya tetap tersimpan.</p><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setAccountToDelete(null)}>Batal</button><button type="button" className="danger-button" onClick={confirmRemoveAccount}><Trash2 size={15}/> Hapus rekening</button></div></section></div>}

    {modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><p className="eyebrow">CATAT KEUANGAN</p><h2>{modal==="transaction"?"Tambah transaksi":modal==="allocation"?"Tambah alokasi":"Tambah rekening / uang"}</h2></div><button className="icon-button" onClick={()=>setModal(null)} aria-label="Tutup"><X size={19}/></button></div>
      <form onSubmit={submit}>
        {modal==="transaction"&&<><label className="field-label">Jenis transaksi<select className="form-input" value={kind} onChange={e=>setKind(e.target.value as "income"|"expense")}><option value="expense">Pengeluaran</option><option value="income">Pemasukan</option></select></label><label className="field-label">Rekening<select className="form-input" value={accountId} onChange={e=>setAccountId(e.target.value)}>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label><label className="field-label">Kategori<input className="form-input" value={category} onChange={e=>setCategory(e.target.value)} placeholder="Contoh: Makanan"/></label></>}
        {modal==="allocation"&&<><label className="field-label">Jenis alokasi<select className="form-input" value={allocationType} onChange={e=>setAllocationType(e.target.value as "mine"|"planned")}><option value="mine">Alokasi saya</option><option value="planned">Rencana</option></select></label><label className="field-label">Tanggal target (opsional)<input className="form-input" type="date" value={targetDate} onChange={e=>setTargetDate(e.target.value)}/></label><label className="field-label">Catatan<input className="form-input" value={note} onChange={e=>setNote(e.target.value)} placeholder="Tujuan alokasi"/></label></>}
        {modal==="account"&&<label className="field-label">Jenis rekening<select className="form-input" value={accountType} onChange={e=>setAccountType(e.target.value)}><option>Bank</option><option>Dompet digital</option><option>Tunai</option><option>Lainnya</option></select></label>}
        <label className="field-label">{modal==="account"?"Nama rekening":modal==="allocation"?"Nama alokasi":"Keterangan"}<input className="form-input" value={title} onChange={e=>setTitle(e.target.value)} required placeholder="Masukkan nama"/></label>
        <label className="field-label">{modal==="account"?"Saldo awal":"Nominal"} (IDR)<input className="form-input amount-input" inputMode="numeric" value={amount} onChange={e=>setAmount(formatAmountInput(e.target.value))} required placeholder="Contoh: 50.000"/></label>
        <label className="field-label">Tanggal<input className="form-input" type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModal(null)}>Batal</button><button type="submit" className="primary-button" disabled={!title.trim()||!amount||parseAmountInput(amount)<=0}>Simpan</button></div>
      </form>
    </section></div>}
    <FinanceAIBot accounts={accounts.map(({ id, name, type }) => ({ id, name, type }))} onCreateTransaction={addBotTransaction} />
  </main>;
}

function PanelHeader({title,onClick}:{title:string;onClick:()=>void}) { return <div className="panel-heading"><div><h3>{title}</h3></div><button className="text-button" onClick={onClick}>Lihat semua <ArrowUpRight size={15}/></button></div>; }
function TransactionList({items,accountName,onDelete}:{items:Transaction[];accountName:(id:string)=>string;onDelete:(id:string)=>void}) { return <div className="transaction-list">{items.map(t=><div className="transaction-row" key={t.id}><div className={"transaction-icon "+t.type}>{t.type==="income"?<ArrowDownLeft size={18}/>:<ArrowUpRight size={18}/>}</div><div className="transaction-info"><strong>{t.title}</strong><small>{t.category} · {accountName(t.accountId)} · {formatDate(t.date)}</small></div><div className={"transaction-amount "+t.type}>{t.type==="income"?"+":"−"}{money(t.amount)}</div><button className="icon-button compact" aria-label={"Hapus transaksi "+t.title} onClick={()=>onDelete(t.id)}><Trash2 size={15}/></button></div>)}{items.length===0&&<div className="empty-state">Tidak ada data pada periode ini.</div>}</div>; }
