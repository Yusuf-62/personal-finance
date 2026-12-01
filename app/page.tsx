"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bell, CalendarDays,
  ChartNoAxesCombined, ChevronDown, CircleHelp, CreditCard, Ellipsis,
  House, Landmark, Plus, Search, Settings, ShoppingBag,
  PiggyBank, Wallet, X, Utensils, Car, Receipt, Wifi, BriefcaseBusiness
} from "lucide-react";

type Tx = { id:number; title:string; category:string; date:string; amount:number; type:"income"|"expense"|"allocation"; icon:"salary"|"food"|"shopping"|"transport"|"bill"|"saving" };
const initialTransactions:Tx[] = [
  {id:1,title:"Gaji bulanan",category:"Gaji",date:"2026-12-01",amount:7500000,type:"income",icon:"salary"},
  {id:2,title:"Alokasi tabungan",category:"Tabungan",date:"2026-12-02",amount:1000000,type:"allocation",icon:"saving"},
  {id:3,title:"Makan siang",category:"Makanan",date:"2 Des 2026",amount:35000,type:"expense",icon:"food"},
  {id:4,title:"Belanja kebutuhan",category:"Belanja",date:"2026-12-03",amount:250000,type:"expense",icon:"shopping"},
  {id:5,title:"Internet bulanan",category:"Tagihan",date:"3 Des 2026",amount:250000,type:"expense",icon:"bill"},
];
const money = (n:number) => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const localDateISO = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const formatDate = (value:string) => new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric",
}).format(new Date(`${value}T12:00:00`));
const formatMonth = (value:string) => {
  if (!/^\\d{4}-\\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" })
    .format(new Date(`${value}-15T12:00:00`));
};
const navItems = [
  {label:"Home",icon:House},
  {label:"Transaksi",icon:ArrowLeftRight},
  {label:"Alokasi",icon:PiggyBank},
  {label:"Rekening",icon:Landmark},
  {label:"Laporan",icon:ChartNoAxesCombined},
];

export default function HomePage() {
  const [transactions,setTransactions] = useState(initialTransactions);
  const [active,setActive] = useState("Home");
  const [showForm,setShowForm] = useState(false);
  const [kind,setKind] = useState<"income"|"expense"|"allocation">("expense");
  const [category,setCategory] = useState("Makanan");
  const [other,setOther] = useState("");
  const [amount,setAmount] = useState("");
  const [note,setNote] = useState("");
  const [query,setQuery] = useState("");
  const [selectedMonth,setSelectedMonth] = useState(()=>localDateISO().slice(0,7));
  const monthlyTransactions = useMemo(
    ()=>transactions.filter(t=>t.date.slice(0,7)===selectedMonth),
    [transactions,selectedMonth]
  );
  const filtered = useMemo(
    ()=>monthlyTransactions.filter(t=>(t.title+" "+t.category).toLowerCase().includes(query.toLowerCase())),
    [monthlyTransactions,query]
  );
  const addTransaction = () => {
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0) return;
    const cat = category === "Other" ? other.trim() : category;
    if (!cat) return;
    setTransactions(prev=>[{id:Date.now(),title:note.trim() || cat,category:cat,date:localDateISO(),amount:value,type:kind,icon:kind==="income"?"salary":kind==="allocation"?"saving":"food"},...prev]);
    setAmount(""); setNote(""); setOther(""); setCategory("Makanan"); setShowForm(false);
  };
  const totalIncome = monthlyTransactions.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const totalExpense = monthlyTransactions.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  const iconFor = (name:Tx["icon"]) => {
    const props={size:18,strokeWidth:1.8};
    if(name==="salary") return <BriefcaseBusiness {...props}/>;
    if(name==="food") return <Utensils {...props}/>;
    if(name==="shopping") return <ShoppingBag {...props}/>;
    if(name==="transport") return <Car {...props}/>;
    if(name==="bill") return <Wifi {...props}/>;
    return <PiggyBank {...props}/>;
  };
  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Wallet size={20}/></span><span>my<span className="brand-accent">finance</span></span></div>
        <div className="side-label">MENU UTAMA</div>
        <nav>{navItems.map(item=><button key={item.label} className={active===item.label?"nav-item active":"nav-item"} onClick={()=>setActive(item.label)}><item.icon size={18}/><span>{item.label}</span></button>)}</nav>
        <div className="sidebar-bottom"><button className="nav-item" onClick={()=>setActive("Pengaturan")}><Settings size={18}/>Pengaturan</button><div className="profile"><div className="avatar">Y</div><div><strong>Personal</strong><small>Keuangan saya</small></div><Ellipsis size={18}/></div></div>
      </aside>
      <section className="main-area">
        <header className="topbar"><div className="mobile-brand"><Wallet size={20}/> my<span className="brand-accent">finance</span></div><div className="breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Bantuan"><CircleHelp size={18}/></button><button className="icon-button" aria-label="Notifikasi"><Bell size={18}/></button><label className="date-pill month-picker"><CalendarDays size={15}/><span>{formatMonth(selectedMonth)}</span><input aria-label="Pilih periode bulan" type="month" value={selectedMonth} onChange={e=>setSelectedMonth(e.target.value)}/></label></div><form className="logout-form" action="/api/auth/logout" method="post"><button className="text-button logout-button" type="submit">Keluar</button></form></header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">PERSONAL FINANCE</p><h1>{active==="Home"?"Ringkasan Keuangan":active}</h1><p className="muted">Pantau dan kelola seluruh uangmu dalam satu tempat.</p></div><button className="primary-button" onClick={()=>setShowForm(true)}><Plus size={17}/> Tambah Transaksi</button></div>
          <section className="balance-card"><div><p className="card-kicker">TOTAL UANG SAYA</p><h2>{money(12500000)}</h2><p className="balance-caption"><span className="status-dot"/> Semua rekening dan alokasi</p></div><div className="balance-icon"><Wallet size={28}/></div><div className="balance-foot"><span>Ringkasan posisi keuangan</span><span className="balance-period">SALDO KESELURUHAN</span></div></section>
          <section className="allocation-grid">
            <article className="allocation-card green"><div className="allocation-top"><span className="allocation-icon"><PiggyBank size={19}/></span><span className="allocation-label">Uang Tabungan</span><span className="allocation-more"><Ellipsis size={17}/></span></div><strong>{money(5000000)}</strong><small>40% dari total uang</small><div className="progress"><i style={{width:"40%"}}/></div></article>
            <article className="allocation-card yellow"><div className="allocation-top"><span className="allocation-icon"><Wallet size={19}/></span><span className="allocation-label">Bisa Digunakan</span><span className="allocation-more"><Ellipsis size={17}/></span></div><strong>{money(4500000)}</strong><small>36% dari total uang</small><div className="progress"><i style={{width:"36%"}}/></div></article>
            <article className="allocation-card purple"><div className="allocation-top"><span className="allocation-icon"><CalendarDays size={19}/></span><span className="allocation-label">Uang Terencana</span><span className="allocation-more"><Ellipsis size={17}/></span></div><strong>{money(2000000)}</strong><small>16% dari total uang</small><div className="progress"><i style={{width:"16%"}}/></div></article>
            <article className="allocation-card red"><div className="allocation-top"><span className="allocation-icon"><Receipt size={19}/></span><span className="allocation-label">Tagihan / Cicilan</span><span className="allocation-more"><Ellipsis size={17}/></span></div><strong>{money(1000000)}</strong><small>8% dari total uang</small><div className="progress"><i style={{width:"8%"}}/></div></article>
          </section>
          <section className="lower-grid">
            <article className="panel transactions-panel"><div className="panel-heading"><div><h3>Riwayat Transaksi</h3><p className="muted">Aktivitas keuangan terbaru</p></div><button className="text-button" onClick={()=>setActive("Transaksi")}>Lihat semua <ArrowUpRight size={15}/></button></div><div className="transaction-tools"><div className="search-box"><Search size={16}/><input aria-label="Cari transaksi" placeholder="Cari transaksi..." value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="filter-button">Semua <ChevronDown size={14}/></button></div><div className="transaction-list">{filtered.map(t=><div className="transaction-row" key={t.id}><div className={"transaction-icon "+t.type}>{iconFor(t.icon)}</div><div className="transaction-info"><strong>{t.title}</strong><small>{t.category} · {formatDate(t.date)}</small></div><div className={"transaction-amount "+t.type}>{t.type==="income"?"+":t.type==="expense"?"−":""}{money(t.amount)}</div></div>)}{filtered.length===0&&<div className="empty-state">Tidak ada transaksi yang cocok.</div>}</div><div className="transaction-summary"><span>{monthlyTransactions.length} transaksi · {formatMonth(selectedMonth)}</span><span>Masuk {money(totalIncome)} · Keluar {money(totalExpense)}</span></div></article>
            <article className="panel accounts-panel"><div className="panel-heading"><div><h3>Rekening Saya</h3><p className="muted">Sumber penyimpanan uang</p></div><button className="icon-button"><Ellipsis size={18}/></button></div><div className="account-row"><div className="account-icon bank"><Landmark size={19}/></div><div className="transaction-info"><strong>Bank utama</strong><small>Rekening bank</small></div><strong>{money(8500000)}</strong></div><div className="account-row"><div className="account-icon ewallet"><CreditCard size={19}/></div><div className="transaction-info"><strong>E-Wallet</strong><small>Dompet digital</small></div><strong>{money(2500000)}</strong></div><div className="account-row"><div className="account-icon cash"><Wallet size={19}/></div><div className="transaction-info"><strong>Uang tunai</strong><small>Cash</small></div><strong>{money(1500000)}</strong></div><button className="secondary-button" onClick={()=>setActive("Rekening")}><Plus size={16}/> Kelola rekening</button></article>
          </section>
        </div>
      </section>
      <nav className="mobile-nav">{navItems.slice(0,5).map(item=><button key={item.label} className={active===item.label?"mobile-nav-item active":"mobile-nav-item"} onClick={()=>setActive(item.label)}><item.icon size={19}/><span>{item.label}</span></button>)}</nav>
      {showForm&&<div className="modal-backdrop" onClick={()=>setShowForm(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><p className="eyebrow">CATAT KEUANGAN</p><h2>Tambah Transaksi</h2></div><button className="icon-button" onClick={()=>setShowForm(false)} aria-label="Tutup"><X size={19}/></button></div><div className="type-tabs"><button className={kind==="expense"?"selected":""} onClick={()=>{setKind("expense");setCategory("Makanan")}}><ArrowUpRight size={16}/> Pengeluaran</button><button className={kind==="income"?"selected":""} onClick={()=>{setKind("income");setCategory("Gaji")}}><ArrowDownLeft size={16}/> Pemasukan</button><button className={kind==="allocation"?"selected":""} onClick={()=>{setKind("allocation");setCategory("Tabungan")}}><ArrowLeftRight size={16}/> Alokasi</button></div><label className="field-label">Kategori</label><div className="category-grid">{(kind==="expense"?["Makanan","Transportasi","Belanja","Tagihan","Hiburan","Kesehatan","Other"]:kind==="income"?["Gaji","Bonus","Freelance","Hadiah","Investasi","Other"]:["Tabungan","Dana Darurat","Investasi","Dana Tujuan","Other"]).map(c=><button key={c} className={category===c?"category-chip selected": "category-chip"} onClick={()=>setCategory(c)}>{c}</button>)}</div>{category==="Other"&&<label className="field-label">Kategori lainnya<input className="form-input" value={other} onChange={e=>setOther(e.target.value)} placeholder="Masukkan nama kategori"/></label>}<label className="field-label">Nominal (IDR)<input className="form-input amount-input" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/[^0-9]/g,""))} placeholder="Contoh: 50000"/></label><label className="field-label">Catatan (opsional)<input className="form-input" value={note} onChange={e=>setNote(e.target.value)} placeholder="Keterangan transaksi"/></label><div className="modal-actions"><button className="secondary-button" onClick={()=>setShowForm(false)}>Batal</button><button className="primary-button" onClick={addTransaction} disabled={!amount||Number(amount)<=0||(category==="Other"&&!other.trim())}>Simpan transaksi</button></div></section></div>}
    </main>
  );
}