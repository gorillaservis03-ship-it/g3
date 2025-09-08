import React, { useEffect, useState } from "react";

async function safeFetch(url, options={}, timeoutMs=10000){
  const ctrl = new AbortController();
  const t = setTimeout(()=>ctrl.abort(), timeoutMs);
  try{
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    try { return JSON.parse(text); } catch { return { _raw: text }; }
  }finally{ clearTimeout(t); }
}

function normalizeFuel(code){
  const map = { NM:"Diesel", BA:"Benzin", LPG:"LPG", CNG:"CNG", E:"Elektro", HEV:"Hybrid", PHEV:"Plug-in Hybrid" };
  return map[String(code||"").toUpperCase()] || code || "";
}

function mapVehicle(json){
  const data = json?.Data || json;
  return {
    make: data?.TovarniZnacka,
    model: data?.ObchodniOznaceni || data?.Typ,
    year: (data?.DatumPrvniRegistrace||"").slice(0,4),
    engine: data?.MotorTyp,
    fuel: normalizeFuel(data?.Palivo),
    vin: data?.VIN,
    status: data?.StatusNazev,
    techDue: (data?.PravidelnaTechnickaProhlidkaDo||"").slice(0,10),
  };
}

function Info({ label, value }){
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="text-xs text-gray-500 dark:text-neutral-400">{label}</div>
      <div className="font-medium break-all text-gray-900 dark:text-neutral-50">{value || ""}</div>
    </div>
  );
}

export default function App(){
  const [dark, setDark] = useState(()=>{
    const saved = localStorage.getItem("gorilla_theme");
    if (saved) return saved === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  useEffect(()=>{
    const root = document.documentElement;
    if (dark) root.classList.add("dark"); else root.classList.remove("dark");
    localStorage.setItem("gorilla_theme", dark ? "dark" : "light");
  },[dark]);

  const [active, setActive] = useState("cars");
  const [queryType, setQueryType] = useState("VIN");
  const [input, setInput] = useState("WAUZZZ4G0GN064476");
  const [useProxy, setUseProxy] = useState(true);
  const [proxyUrl, setProxyUrl] = useState(import.meta.env.VITE_PROXY_URL || "");
  const [raw, setRaw] = useState(null);
  const [car, setCar] = useState({});

  const fetchVehicle = async () => {
    const pv = String(input||"").trim();
    if (!pv) return;
    const endpoint = useProxy && proxyUrl ? proxyUrl : "https://api.dataovozidlech.cz/api/vehicletechnicaldata/v2";
    const param = queryType.toLowerCase();
    const url = `${endpoint}?${param}=${encodeURIComponent(pv)}`;
    const json = await safeFetch(url, {}, 10000);
    setRaw(json);
    if (json?.Status === 1 || json?.Data) setCar(mapVehicle(json));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white dark:from-neutral-950 dark:to-neutral-900">
      <header className="h-14 sticky top-0 z-40 border-b border-gray-200 bg-white/70 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/70">
        <div className="mx-auto max-w-6xl h-full flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg bg-black text-white px-2 py-1 dark:bg-emerald-600">
              <span className="font-bold">Gorilla</span><span className="bg-emerald-500 px-2 py-0.5 rounded text-xs font-semibold dark:bg-black/30">CRM</span>
            </div>
            <span className="text-sm text-gray-500 dark:text-neutral-400">Lite  Theme</span>
          </div>
          <nav className="flex items-center gap-2">
            {["board","clients","cars","margin"].map(k=>(
              <button key={k}
                className={"px-3 py-1 rounded border "+(active===k
                  ? "bg-gray-900 text-white border-gray-900 dark:bg-neutral-800 dark:border-neutral-800"
                  : "border-gray-200 hover:bg-gray-100 text-gray-800 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-800/70")}
                onClick={()=>setActive(k)}>{k}</button>
            ))}
            <button onClick={()=>setDark(!dark)}
              className={"px-3 py-1 rounded border ml-2 "+(dark
                ? "border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700"
                : "border-gray-300 bg-white text-gray-800 hover:bg-gray-100")}
            >{dark ? "" : ""}</button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 text-gray-900 dark:text-neutral-100">
        {active==="cars" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-gray-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="mb-3 font-semibold">Дані по авто (VIN / TP / ORV)</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <div className="flex gap-2 text-sm">
                    {["VIN","TP","ORV"].map(t => (
                      <label key={t}
                        className={"flex items-center gap-2 border rounded px-2 py-1 "+(queryType===t
                          ? "bg-gray-900 text-white border-gray-900 dark:bg-neutral-800 dark:border-neutral-800"
                          : "border-gray-200 bg-white hover:bg-gray-100 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800/60")}>
                        <input type="radio" name="qt" checked={queryType===t} onChange={()=>setQueryType(t)} /> {t}
                      </label>
                    ))}
                  </div>
                  <input value={input} onChange={e=>setInput(e.target.value)}
                         className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm placeholder-gray-500 dark:border-neutral-800 dark:bg-neutral-950 dark:placeholder-neutral-500"
                         placeholder={queryType==="VIN"?"WAUZZZ4G0GN064476":(queryType==="TP"?"TP000001":"ORV0001")} />
                </div>
                <div className="flex items-end">
                  <button onClick={fetchVehicle}
                          className="w-full rounded-xl bg-emerald-600 text-white px-3 py-2 text-sm font-semibold hover:bg-emerald-700">
                    Підтягнути з API
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="text-sm flex items-center gap-2 text-gray-700 dark:text-neutral-300">
                  <input type="checkbox" checked={useProxy} onChange={e=>setUseProxy(e.target.checked)} /> Через проксі
                </label>
                <input value={proxyUrl} onChange={e=>setProxyUrl(e.target.value)}
                       className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm md:col-span-2 dark:border-neutral-800 dark:bg-neutral-950"
                       placeholder="https://<твій-проєкт>.vercel.app/api/vehicletechnicaldata" />
              </div>

              {raw && (
                <div className="mt-3 rounded-xl border border-gray-200 bg-white p-3 text-xs text-gray-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
                  <div className="font-semibold mb-1 text-gray-900 dark:text-neutral-200">Отриманий JSON</div>
                  <pre className="max-h-56 overflow-auto whitespace-pre-wrap">{JSON.stringify(raw, null, 2)}</pre>
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
                <Info label="Марка" value={car.make} />
                <Info label="Модель" value={car.model} />
                <Info label="Рік" value={car.year} />
                <Info label="Двигун" value={car.engine} />
                <Info label="Паливо" value={car.fuel} />
                <Info label="Статус" value={car.status} />
                <Info label="СТК до" value={car.techDue} />
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="font-semibold mb-3">Історія робіт</div>
              <div className="space-y-2 text-sm text-gray-700 dark:text-neutral-300">
                <div className="flex justify-between"><div>2025-08-02  Перевірка LIN / фари</div><span className="rounded bg-gray-100 px-2 dark:bg-neutral-800">Електрика</span></div>
                <div className="flex justify-between"><div>2025-05-14  ТО + фільтри</div><span className="rounded bg-gray-100 px-2 dark:bg-neutral-800">Сервіс</span></div>
              </div>
            </div>
          </div>
        )}
        {active!=="cars" && (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
            Для демо активний розділ cars. Інші  у розробці.
          </div>
        )}
      </main>
    </div>
  );
}