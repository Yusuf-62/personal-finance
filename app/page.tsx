  const [accountType,setAccountType]=useState("Bank");

  useEffect(()=>{setTransactions(readStore("finance.transactions",initialTransactions));setAccounts(readStore("finance.accounts",initialAccounts));setAllocations(readStore("finance.allocations",initialAllocations));setReady(true);},[]);
  useEffect(()=>{if(!ready)return;localStorage.setItem("finance.transactions",JSON.stringify(transactions));localStorage.setItem("finance.accounts",JSON.stringify(accounts));localStorage.setItem("finance.allocations",JSON.stringify(allocations));},[ready,transactions,accounts,allocations]);

  const filteredTransactions=useMemo(()=>transactions.filter(t=>t.date>=from&&t.date<=to&&(t.title+" "+t.category).toLowerCase().includes(search.toLowerCase())),[transactions,from,to,search]);
  const filteredAllocations=useMemo(()=>allocations.filter(a=>a.date>=from&&a.date<=to),[allocations,from,to]);
  const income=filteredTransactions.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0);
  const expense=filteredTransactions.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  const actualAllocation=filteredAllocations.filter(a=>a.type==="mine").reduce((s,a)=>s+a.amount,0);
  const plannedAllocation=filteredAllocations.filter(a=>a.type==="planned").reduce((s,a)=>s+a.amount,0);
  const balanceAt=(acc:Account,end:string)=>acc.date<=end?acc.openingBalance+transactions.filter(t=>t.accountId===acc.id&&t.date<=end).reduce((s,t)=>s+(t.type==="income"?t.amount:-t.amount),0):0;
  const totalBalance=accounts.reduce((s,a)=>s+balanceAt(a,to),0);