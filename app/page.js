"use client";

import React, { useEffect, useState, useRef } from "react";
import { ref, onValue, set } from "firebase/database";
import { database } from "../lib/firebase";

import { Activity, HeartPulse, Droplets, Zap, ArrowDownUp, AlertTriangle, History, X } from "lucide-react";

/** Shared Vital Card Component */
const VitalCard = ({ label, unit, value, icon: Icon, colorClass, bgClass, borderClass }) => (
  <div className={`bg-slate-900 border ${value !== null ? borderClass : 'border-slate-800'} rounded-2xl p-6 flex flex-col justify-between transition-colors`}>
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-medium text-slate-400">{label}</h3>
      <div className={`p-2 rounded-lg ${bgClass} ${colorClass}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
    <div>
      <div className="text-4xl font-bold tracking-tight text-white tabular-nums">
        {value !== null && value !== undefined ? Number(value).toFixed(1) : "0.0"}
      </div>
      <p className="text-sm text-slate-500 font-medium uppercase tracking-wider mt-1">{unit}</p>
    </div>
  </div>
);

export default function Dashboard() {
  const [vitals, setVitals] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [history, setHistory] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [pendingCheck, setPendingCheck] = useState(false);
  const firstVitalsSnapshot = useRef(true);
  const firstPredictionSnapshot = useRef(true);
  console.log(prediction,'prediction')
  console.log(vitals,'vitals')
  console.log(history,'history')
  useEffect(() => {
    const vitalsRef = ref(database, "/patient/vitals");
    const unsub = onValue(vitalsRef, (snapshot) => {
      const val = snapshot.val();
      // On first load, ignore any existing vitals so the UI
      // always starts from 0 / Offline and only reacts to
      // new measurements in this session.
      if (firstVitalsSnapshot.current) {
        firstVitalsSnapshot.current = false;
        if (!val) {
          setVitals(null);
          setIsConnected(false);
        }
        return;
      }

      if (val) {
        setVitals(val);
        setIsConnected(true);
      } else {
        setVitals(null);
        setIsConnected(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const predRef = ref(database, "/patient/prediction");
    const unsub = onValue(predRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        console.log("Firebase Data:", data); 

        // On first load, don't show the existing final result
        // in the big banner — only keep it in history.
        const shouldShowInBanner = !firstPredictionSnapshot.current;
        if (firstPredictionSnapshot.current) {
          firstPredictionSnapshot.current = false;
        }

        if (shouldShowInBanner) {
          setPrediction(data);
        } else {
          // Ensure banner starts empty on first load
          setPrediction(null);
        }

        // If backend moved out of CHECKING, stop local pending state
        if (data.status !== "CHECKING") {
          setPendingCheck(false);
        }

      }
    });
    return () => unsub();
  }, [vitals]);

  // Load persistent history list from Firebase
  useEffect(() => {
    const historyRef = ref(database, "/patient/prediction_history");
    const unsub = onValue(historyRef, (snapshot) => {
      const val = snapshot.val();
      if (!val) {
        setHistory([]);
        return;
      }

      const entries = Object.entries(val).map(([key, item]) => ({
        id: key,
        status: item.status,
        timestamp: item.timestamp,
        vitals: item.vitals_snapshot || null,
      }));

      // Sort newest first
      entries.sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));
      setHistory(entries);
    });
    return () => unsub();
  }, []);

  const formatTime = (isoString) => {
    if (!isoString) return "—";
    try {
      return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', second: 'numeric', month: 'short', day: 'numeric' }).format(new Date(isoString));
    } catch { return isoString; }
  };

  const VITAL_CONFIG = {
    saturation: { name: "o2", label: "SpO₂", unit: "%", icon: Droplets, colorClass: "text-blue-500", bgClass: "bg-blue-500/10", borderClass: "hover:border-blue-500/50 border-slate-700" },
    pulse: { name: "pulse_ir", label: "Heart Rate", unit: "BPM", icon: HeartPulse, colorClass: "text-red-500", bgClass: "bg-red-500/10", borderClass: "hover:border-red-500/50 border-slate-700" },
    emg: { name: "ecg", label: "EMG", unit: "µV", icon: Zap, colorClass: "text-purple-500", bgClass: "bg-purple-500/10", borderClass: "hover:border-purple-500/50 border-slate-700" },
    gsr: { name: "gsr", label: "GSR", unit: "µS", icon: ArrowDownUp, colorClass: "text-amber-500", bgClass: "bg-amber-500/10", borderClass: "hover:border-amber-500/50 border-slate-700" },
    temperature: { name: "temp_c", label: "Temp", unit: "°F", icon: Activity, colorClass: "text-green-500", bgClass: "bg-green-500/10", borderClass: "hover:border-green-500/50 border-slate-700" }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans selection:bg-slate-700 pb-12">
      
      {/* Top Banner */}
      <header className="border-b border-slate-800 bg-slate-950/50 sticky top-0 z-10 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-500/10 p-2 rounded-lg"><Activity className="h-6 w-6 text-blue-500" /></div>
            <div>
              <h1 className="text-xl font-bold text-white leading-tight">REAL-TIME SEIZURE PREDICTION</h1>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className={`px-4 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2 border ${isConnected ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-amber-500/10 text-amber-500 border-amber-500/20"}`}>
              {isConnected ? <><div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div> Connected</> : <><div className="h-2 w-2 rounded-full bg-amber-500"></div> Offline</>}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 mt-8 space-y-8">
        
        {/* Navigation Tabs */}
        <div className="flex p-1 bg-slate-900 border border-slate-800 rounded-lg w-full max-w-sm">
          <button onClick={() => setActiveTab("dashboard")} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${activeTab === "dashboard" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-200"}`}>Live Dashboard</button>
          <button onClick={() => setActiveTab("history")} className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${activeTab === "history" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-200"}`}>History Log</button>
        </div>

        {/* --- VIEW: DASHBOARD --- */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-300 relative">
            
            {/* Seizure Alert Banner */}
            {(prediction || pendingCheck) && (
              <div className={`rounded-2xl border-2 p-6 md:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6 ${
                (pendingCheck || prediction?.status === 'CHECKING')
                  ? 'border-blue-500/40 bg-blue-950/20'
                  : prediction?.status === 'YES'
                    ? 'border-red-500/50 bg-red-950/20 shadow-[0_0_40px_-10px_rgba(239,68,68,0.3)]'
                    : 'border-emerald-500/20 bg-emerald-950/20'
              }`}>
                <div className={`p-5 rounded-2xl ${
                  (pendingCheck || prediction?.status === 'CHECKING')
                    ? 'bg-blue-500/20 text-blue-400 animate-pulse'
                    : prediction?.status === 'YES'
                      ? 'bg-red-500/20 text-red-500 animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.4)]'
                      : 'bg-emerald-500/10 text-emerald-500'
                }`}>
                  {(pendingCheck || prediction?.status === 'CHECKING')
                    ? <Activity className="h-10 w-10" />
                    : prediction?.status === 'YES'
                      ? <AlertTriangle className="h-10 w-10" />
                      : <Activity className="h-10 w-10" />
                  }
                </div>
                <div className="flex-1">
                  {(pendingCheck || prediction?.status === 'CHECKING') ? (
                    <>
                      <h3 className="text-base font-semibold text-slate-400 uppercase tracking-wider">AI Analysis</h3>
                      <div className="flex flex-wrap items-center gap-4 mt-2">
                        <span className="text-3xl md:text-4xl font-black tracking-tight text-blue-400">
                          Checking your vitals...
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-400 max-w-md">
                        Please stay still for a few seconds while the system analyzes your current readings.
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-base font-semibold text-slate-400 uppercase tracking-wider">AI Classification</h3>
                      <div className="flex flex-wrap items-center gap-4 mt-1">
                        <span className={`text-4xl md:text-5xl font-black tracking-tight ${
                          prediction?.status === 'YES'
                            ? 'text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                            : 'text-emerald-400'
                        }`}>
                          {prediction?.status === 'YES' ? 'SEIZURE DETECTED' : 'NORMAL ACTIVITY'}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <div className="text-right flex flex-col items-end">
                   <span className="font-medium text-slate-400 text-sm">
                    {(pendingCheck || prediction?.status === 'CHECKING') ? 'Measurement started' : 'Last updated'}
                   </span>
                   <span className="text-lg font-mono text-slate-200 bg-slate-900 border border-slate-700 px-3 py-1 rounded-md mt-1">{formatTime(pendingCheck ? new Date().toISOString() : prediction?.timestamp)}</span>

                  {/* Show "Check again" only after a final result */}
                  {prediction && prediction.status !== "CHECKING" && (
                    <button
                      onClick={async () => {
                        setPendingCheck(true);
                        try {
                          await set(ref(database, "/patient/control/start"), true);
                        } catch (e) {
                          console.error("Failed to start measurement:", e);
                          setPendingCheck(false);
                        }
                      }}
                      className="mt-4 px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-500 border border-blue-500 text-white"
                    >
                      Check again
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Vitals Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
              {Object.entries(VITAL_CONFIG).map(([key, config]) => (
                <VitalCard key={key} label={config.label} unit={config.unit} icon={config.icon} value={vitals ? vitals[key] : null} colorClass={config.colorClass} bgClass={config.bgClass} borderClass={config.borderClass} />
              ))}
            </div>
            
            {!vitals && (
              <div className="text-center p-16 mt-8 border border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
                <Activity className="h-12 w-12 text-slate-600 mx-auto animate-pulse mb-4" />
                <h3 className="text-xl font-semibold text-slate-300">Awaiting Sensor Data</h3>
                <p className="mt-2 text-slate-500 max-w-sm mx-auto">Sensors are currently offline. Ensure ESP32 hardware is connected and transmitting to Firebase.</p>
              </div>
            )}
          </div>
        )}

        {/* --- VIEW: HISTORY --- */}
        {activeTab === "history" && (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-xl animate-in fade-in duration-300">
            <div className="p-6 md:p-8 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-3"><History className="h-5 w-5 text-slate-400"/> History Records</h2>
                <p className="text-sm text-slate-400 mt-1">View historical predictions and corresponding vital snapshots.</p>
              </div>
              <div className="px-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm font-medium text-slate-300">
                 {history.length}  Entry
              </div>
            </div>
            <div className="overflow-x-auto">
              {history.length === 0 ? (
                <div className="text-center p-16 text-slate-500">No history recorded yet.</div>
              ) : (
                <table className="w-full text-left">
                  <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-xs font-bold">
                    <tr>
                      <th className="px-8 py-5">Timestamp</th>
                      <th className="px-8 py-5">Classification</th>
                      <th className="px-8 py-5 text-right flex-1">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {history.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-800/40 transition-colors cursor-pointer group" onClick={() => setSelectedHistory(row)}>
                        <td className="px-8 py-4 whitespace-nowrap text-slate-300 font-medium font-mono text-sm">{formatTime(row.timestamp)}</td>
                        <td className="px-8 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full border ${row.status === 'YES' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                            {row.status === 'YES' ? 'SEIZURE DETECTED' : 'NORMAL'}
                          </span>
                        </td>
                        <td className="px-8 py-4 whitespace-nowrap text-right">
                           <span className="text-sm text-blue-400 font-medium group-hover:text-blue-300 transition-colors bg-blue-500/10 px-4 py-2 rounded-lg group-hover:bg-blue-500/20">View Snapshot →</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* --- MODAL DIALOG --- */}
        {selectedHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-700/50 rounded-2xl w-full max-w-2xl shadow-2xl relative flex flex-col max-h-[90vh]">
              
              <div className="p-6 md:p-8 border-b border-slate-800 flex items-start justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-white flex items-center gap-4">
                    Vital Snapshot
                    <span className={`px-3 py-1 text-sm font-bold rounded-full border ${selectedHistory.status === 'YES' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                      {selectedHistory.status === 'YES' ? 'SEIZURE DETECTED' : 'NORMAL'}
                    </span>
                  </h3>
                  <p className="text-slate-400 mt-2 font-mono text-sm bg-slate-950 inline-block px-3 py-1 rounded-md border border-slate-800">{formatTime(selectedHistory.timestamp)}</p>
                </div>
                <button onClick={() => setSelectedHistory(null)} className="text-slate-500 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors">
                   <X className="h-6 w-6" />
                </button>
              </div>

              <div className="p-6 md:p-8 overflow-y-auto">
                {selectedHistory.vitals ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(VITAL_CONFIG).map(([key, config]) => {
                      const val = selectedHistory.vitals[key];
                      return (
                        <div key={key} className="bg-slate-950 p-5 rounded-xl border border-slate-800/80">
                          <div className="flex items-center gap-3 mb-2">
                            <div className={`p-2 rounded-lg ${config.bg} ${config.color}`}><config.icon className="h-4 w-4" /></div>
                            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{config.label}</span>
                          </div>
                          <div className="text-3xl font-bold tabular-nums text-white mt-3">
                             {val !== undefined && val !== null ? Number(val).toFixed(1) : "—"}
                             <span className="text-sm font-medium text-slate-500 ml-1 uppercase">{config.unit}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center p-12 text-slate-500 border border-dashed border-slate-800 rounded-xl bg-slate-950">
                    No timeline sensor data available for this snapshot.
                  </div>
                )}
              </div>
              
              <div className="p-6 border-t border-slate-800 bg-slate-950/50 flex justify-end">
                <button onClick={() => setSelectedHistory(null)} className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-bold transition-colors border border-slate-700">Close Window</button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
