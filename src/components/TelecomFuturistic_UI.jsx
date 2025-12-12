import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Wifi, Activity, Server, Globe, Settings,
    Plus, Save, Trash2, Edit3, X, ChevronRight, ChevronDown, Layers
} from "lucide-react";

// --- DEFAULT DATA ---
// Note: We added a 'gen' field to arrays (e.g., ['2G'], ['4G'], or ['2G','3G'])
const INITIAL_DATA = {
    imageUrl: "/test.png", // Make sure your image file name matches exactly
    points: [
        // --- ACCESS NETWORK (Radio Side) ---
        {
            id: 1, x: 6, y: 22,
            label: "BTS",
            desc: "Base Transceiver Station. The radio antenna hardware for 2G networks.",
            category: "Access Network",
            gen: ["2G"]
        },
        {
            id: 2, x: 25, y: 30,
            label: "BSC",
            desc: "Base Station Controller. Manages radio resources and handovers for BTS units.",
            category: "Access Network",
            gen: ["2G"]
        },
        {
            id: 3, x: 12, y: 45,
            label: "NodeB",
            desc: "3G Base Station. Handles radio signals for UMTS/WCDMA.",
            category: "Access Network",
            gen: ["3G"]
        },
        {
            id: 4, x: 25, y: 41,
            label: "RNC",
            desc: "Radio Network Controller. Manages NodeBs and encryption for 3G.",
            category: "Access Network",
            gen: ["3G"]
        },
        {
            id: 5, x: 15, y: 70,
            label: "eNodeB",
            desc: "Evolved NodeB. 4G Base Station with built-in control logic (no controller needed).",
            category: "Access Network",
            gen: ["4G"]
        },

        // --- CORE NETWORK (Legacy CS & PS) ---
        {
            id: 6, x: 53, y: 25,
            label: "MSC/VLR",
            desc: "Mobile Switching Center. Routes voice calls and manages roaming users (VLR).",
            category: "Core Network",
            gen: ["2G", "3G"]
        },
        {
            id: 7, x: 70, y: 34,
            label: "GMSC",
            desc: "Gateway MSC. The interface between the mobile network and landlines (PSTN).",
            category: "Core Network",
            gen: ["2G", "3G"]
        },
        {
            id: 8, x: 43, y: 24,
            label: "SMSC",
            desc: "Short Message Service Center. Handles SMS text delivery.",
            category: "Core Network",
            gen: ["2G", "3G"]
        },
        {
            id: 9, x: 64, y: 26,
            label: "HLR/AuC",
            desc: "Home Location Register. Main database for user profiles and authentication keys.",
            category: "Core Network",
            gen: ["2G", "3G"]
        },
        {
            id: 10, x: 39, y: 45,
            label: "SGSN",
            desc: "Serving GPRS Support Node. Routes data packets for 2G/3G users.",
            category: "Core Network",
            gen: ["2G", "3G"]
        },
        {
            id: 11, x: 52, y: 45,
            label: "GGSN",
            desc: "Gateway GPRS Support Node. Gateway to the external Internet for 2G/3G.",
            category: "Core Network",
            gen: ["2G", "3G"]
        },

        // --- CORE NETWORK (4G EPC) ---
        {
            id: 12, x: 50, y: 60,
            label: "MME",
            desc: "Mobility Management Entity. The control brain of 4G (Auth, Tracking).",
            category: "Core Network",
            gen: ["4G"]
        },
        {
            id: 13, x: 40, y: 65,
            label: "S-GW",
            desc: "Serving Gateway. Anchors data sessions when users move between towers.",
            category: "Core Network",
            gen: ["4G"]
        },
        {
            id: 14, x: 62, y: 65,
            label: "P-GW",
            desc: "Packet Data Network Gateway. Assigns IP addresses and connects to the Internet.",
            category: "Core Network",
            gen: ["4G"]
        },
        {
            id: 15, x: 37, y: 59,
            label: "HSS",
            desc: "Home Subscriber Server. The master user database for 4G (Evolution of HLR).",
            category: "Core Network",
            gen: ["4G"]
        },
        {
            id: 16, x: 61, y: 58,
            label: "PCRF",
            desc: "Policy & Charging Rules Function. Manages data speeds and billing rules.",
            category: "Core Network",
            gen: ["4G"]
        },

        // --- PUBLIC NETWORK ---
        {
            id: 17, x: 85, y: 40,
            label: "SS7 / PSTN",
            desc: "Signaling System 7. Connects calls to landlines and other telecom networks.",
            category: "Public Network",
            gen: ["2G", "3G"]
        },
        {
            id: 18, x: 85, y: 57,
            label: "Internet",
            desc: "Public Data Network (PDN). The global World Wide Web.",
            category: "Public Network",
            gen: ["2G", "3G", "4G"]
        }
    ]
};

const CATEGORIES = ["Access Network", "Core Network", "Public Network"];
const GENERATIONS = ["2G", "3G", "4G", "5G"];

export default function RanArchitecture() {
    // --- STATE ---
    const [viewMode, setViewMode] = useState("Legacy"); // "Legacy" or "5G"
    const [filterGen, setFilterGen] = useState("ALL"); // "ALL", "2G", "3G", "4G"
    const [isEditMode, setIsEditMode] = useState(false);

    // Data Container
    const [data, setData] = useState(INITIAL_DATA);


    // UI State
    const [selectedPoint, setSelectedPoint] = useState(null);
    const [expandedCat, setExpandedCat] = useState("Access Network");
    const imgRef = useRef(null);

    // --- ACTIONS ---

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const url = URL.createObjectURL(file);
            setData(prev => ({...prev, imageUrl: url}));
        }
    };

    const handleMapClick = (e) => {
        // 1. Safety Check: Must be in edit mode
        if (!isEditMode) return;

        // 2. Get click coordinates relative to the container
        const rect = e.currentTarget.getBoundingClientRect();

        // Safety check to prevent dividing by zero
        if (rect.width === 0 || rect.height === 0) return;

        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        // 3. DETERMINE GENERATION SMARTLY
        // If user is looking at "2G", make the new node "2G".
        // If "ALL", default to "4G" (Legacy) or "5G".
        let defaultGen = "4G";
        if (viewMode === "5G") {
            defaultGen = "5G";
        } else if (filterGen !== "ALL") {
            defaultGen = filterGen;
        }

        const newPoint = {
            id: Date.now(),
            x,
            y,
            label: "New Node",
            desc: "Click to edit description...",
            category: "Access Network",
            gen: [defaultGen] // <--- This ensures it stays visible!
        };

        // 4. Update State
        setData(prev => ({
            ...prev,
            points: [...prev.points, newPoint]
        }));

        // 5. Select it immediately so the editor opens
        setSelectedPoint(newPoint);
    };
    const updatePoint = (id, field, value) => {
        setData(prev => ({
            ...prev,
            points: prev.points.map(p => p.id === id ? {...p, [field]: value} : p)
        }));
    };

    const togglePointGen = (id, gen) => {
        const point = data.points.find(p => p.id === id);
        if (!point) return;

        let newGens = point.gen.includes(gen)
            ? point.gen.filter(g => g !== gen)
            : [...point.gen, gen];

        // Prevent empty generation array
        if (newGens.length === 0) newGens = [gen];

        updatePoint(id, "gen", newGens);
    }

    const deletePoint = (id) => {
        setData(prev => ({...prev, points: prev.points.filter(p => p.id !== id)}));
        setSelectedPoint(null);
    };

    const exportConfig = () => {
        navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        alert("Config copied to clipboard!");
    };

    // --- FILTERING LOGIC ---
    // 1. Filter by View Mode (Legacy vs 5G)
    let visiblePoints = data.points.filter(p => {
        if (viewMode === "5G") return p.gen.includes("5G");
        // Legacy includes 2G, 3G, 4G
        return p.gen.some(g => ["2G", "3G", "4G"].includes(g));
    });

    // 2. Filter by Specific Generation Toggle (Visual Dimming)
    const isPointDimmed = (point) => {
        if (filterGen === "ALL") return false;
        return !point.gen.includes(filterGen);
    };

    return (
        <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans flex flex-col overflow-hidden">

            {/* BACKGROUND TEXTURE */}
            <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
                <div
                    className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/40 via-[#0f172a] to-[#0f172a]"></div>
                <div
                    className="w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                {/* Grid Overlay */}
                <div className="w-full h-full"
                     style={{
                         backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)',
                         backgroundSize: '40px 40px'
                     }}
                ></div>
            </div>

            {/* HEADER */}
            <header
                className="relative z-20 h-16 border-b border-white/10 bg-[#0f172a]/80 backdrop-blur-md flex items-center justify-between px-6 shadow-lg">
                <div className="flex items-center gap-3">
                    <div
                        className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.5)]">
                        <Activity className="text-white" size={20}/>
                    </div>
                    <div>
                        <h1 className="font-bold text-lg tracking-wide text-white">1G TO 6G  <span
                            className="text-blue-500 font-normal">Evolution</span></h1>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest">RAN Visualization System</p>
                    </div>
                </div>

                {/* VIEW SWITCHER */}
                <div className="flex bg-slate-800/50 p-1 rounded-lg border border-white/5">
                    <button
                        onClick={() => {
                            setViewMode("Legacy");
                            setFilterGen("ALL");
                            setSelectedPoint(null);
                        }}
                        className={`px-4 py-1.5 text-sm rounded-md transition-all flex items-center gap-2 ${viewMode === "Legacy" ? "bg-blue-600 text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
                    >
                        <Layers size={14}/> Legacy (2G-4G)
                    </button>
                    <button
                        onClick={() => {
                            setViewMode("5G");
                            setFilterGen("ALL");
                            setSelectedPoint(null);
                        }}
                        className={`px-4 py-1.5 text-sm rounded-md transition-all flex items-center gap-2 ${viewMode === "5G" ? "bg-emerald-600 text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
                    >
                        <Wifi size={14}/> 5G NR
                    </button>
                </div>

                {/* EDIT TOOLS */}
                <div className="flex items-center gap-3">
                    <label
                        className="flex items-center gap-2 cursor-pointer text-xs text-slate-400 hover:text-white transition">
                        <input type="checkbox" checked={isEditMode} onChange={(e) => setIsEditMode(e.target.checked)}
                               className="hidden"/>
                        <div
                            className={`w-8 h-5 rounded-full relative transition-colors ${isEditMode ? "bg-amber-500" : "bg-slate-700"}`}>
                            <div
                                className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${isEditMode ? "translate-x-3" : ""}`}/>
                        </div>
                        {isEditMode ? "Editing On" : "View Only"}
                    </label>
                    {isEditMode && (
                        <button onClick={exportConfig} className="p-2 text-slate-400 hover:text-blue-400 transition"
                                title="Save Config">
                            <Save size={18}/>
                        </button>
                    )}
                </div>
            </header>

            <main className="relative z-10 flex-1 flex overflow-hidden">

                {/* LEFT SIDE: DIAGRAM */}
                <section className="flex-1 relative flex flex-col">

                    {/* GENERATION FILTER BAR (Only for Legacy) */}
                    {viewMode === "Legacy" && (
                        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 flex gap-2">
                            {["ALL", "2G", "3G", "4G"].map(gen => (
                                <button
                                    key={gen}
                                    onClick={() => setFilterGen(gen)}
                                    className={`px-4 py-1.5 rounded-full text-xs font-bold backdrop-blur-md border transition-all shadow-xl
                                        ${filterGen === gen
                                        ? "bg-white text-slate-900 border-white scale-105"
                                        : "bg-slate-900/60 text-slate-400 border-white/10 hover:bg-slate-800"
                                    }`}
                                >
                                    {gen === "ALL" ? "MERGED VIEW" : gen}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* UPLOAD BUTTON (Editor Only) */}
                    {isEditMode && (
                        <div className="absolute top-4 left-4 z-30">
                            <label
                                className="flex items-center gap-2 px-3 py-2 bg-slate-800/90 border border-white/20 rounded-lg cursor-pointer hover:bg-slate-700 text-xs">
                                <Plus size={14}/> Change Image
                                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload}/>
                            </label>
                        </div>
                    )}

                    {/* IMAGE CONTAINER */}
                    <div
                        className="flex-1 flex items-center justify-center bg-[#050914] relative overflow-hidden m-4 rounded-2xl border border-white/5 shadow-2xl">
                        <div
                            className="relative w-full h-full max-w-5xl max-h-[80vh]"
                            onClick={handleMapClick}
                        >
                            <img
                                ref={imgRef}
                                src={data.imageUrl}
                                alt="Network Architecture"
                                className={`w-full h-full object-contain pointer-events-none transition-opacity duration-500 ${isEditMode ? 'opacity-80' : 'opacity-100'}`}
                            />

                            {/* NODES */}
                            <AnimatePresence>
                                {visiblePoints.map(point => {
                                    const dimmed = isPointDimmed(point);
                                    const isSelected = selectedPoint?.id === point.id;

                                    return (
                                        <motion.button
                                            key={point.id}
                                            initial={{scale: 0, opacity: 0}}
                                            animate={{
                                                scale: isSelected ? 1.3 : 1,
                                                opacity: dimmed ? 0.2 : 1
                                            }}
                                            exit={{scale: 0, opacity: 0}}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedPoint(point);
                                            }}
                                            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group"
                                            style={{left: `${point.x}%`, top: `${point.y}%`}}
                                        >
                                            {/* Pulse Effect */}
                                            {!dimmed && (
                                                <span
                                                    className="absolute inset-0 rounded-full animate-ping bg-blue-500/50"></span>
                                            )}

                                            {/* Dot */}
                                            <div className={`relative w-4 h-4 md:w-6 md:h-6 rounded-full border-2 shadow-[0_0_20px_rgba(0,0,0,0.8)] flex items-center justify-center transition-colors
                                                ${isSelected
                                                ? "bg-white border-blue-500 text-blue-600"
                                                : point.gen.includes("2G") ? "bg-slate-900 border-amber-500"
                                                    : point.gen.includes("3G") ? "bg-slate-900 border-purple-500"
                                                        : point.gen.includes("4G") ? "bg-slate-900 border-blue-500"
                                                            : "bg-slate-900 border-emerald-500" // 5G
                                            }`}>
                                                <div
                                                    className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-current' : 'bg-white'}`}/>
                                            </div>

                                            {/* Floating Label */}
                                            {!dimmed && !isEditMode && (
                                                <div
                                                    className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-slate-900/90 text-slate-200 text-[10px] px-2 py-1 rounded border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none backdrop-blur-sm">
                                                    {point.label}
                                                </div>
                                            )}
                                        </motion.button>
                                    )
                                })}
                            </AnimatePresence>
                        </div>
                    </div>
                </section>

                {/* RIGHT SIDEBAR: DETAILS & EDITOR */}
                <aside
                    className="w-96 bg-[#0f172a]/95 border-l border-white/10 backdrop-blur-xl flex flex-col z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.3)]">

                    {/* --- IF EDITING --- */}
                    {isEditMode && selectedPoint ? (
                        <div className="p-6 flex flex-col gap-4 h-full overflow-y-auto">
                            <div className="flex justify-between items-center pb-4 border-b border-white/10">
                                <h3 className="font-bold text-white flex items-center gap-2"><Settings size={16}/> Node
                                    Editor</h3>
                                <button onClick={() => deletePoint(selectedPoint.id)}
                                        className="text-red-400 hover:text-red-300"><Trash2 size={16}/></button>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs text-slate-400 uppercase font-bold">Label</label>
                                <input
                                    className="w-full bg-slate-800 border border-white/10 rounded px-3 py-2 text-sm focus:border-blue-500 outline-none"
                                    value={selectedPoint.label}
                                    onChange={e => updatePoint(selectedPoint.id, "label", e.target.value)}
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs text-slate-400 uppercase font-bold">Category</label>
                                <select
                                    className="w-full bg-slate-800 border border-white/10 rounded px-3 py-2 text-sm focus:border-blue-500 outline-none"
                                    value={selectedPoint.category}
                                    onChange={e => updatePoint(selectedPoint.id, "category", e.target.value)}
                                >
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs text-slate-400 uppercase font-bold">Generations
                                    (Multi-select)</label>
                                <div className="flex flex-wrap gap-2">
                                    {GENERATIONS.map(gen => (
                                        <button
                                            key={gen}
                                            onClick={() => togglePointGen(selectedPoint.id, gen)}
                                            className={`px-3 py-1 text-xs rounded border transition-all ${selectedPoint.gen.includes(gen) ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'}`}
                                        >
                                            {gen}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs text-slate-400 uppercase font-bold">Description</label>
                                <textarea
                                    className="w-full bg-slate-800 border border-white/10 rounded px-3 py-2 text-sm h-32 focus:border-blue-500 outline-none resize-none"
                                    value={selectedPoint.desc}
                                    onChange={e => updatePoint(selectedPoint.id, "desc", e.target.value)}
                                />
                            </div>
                            <button onClick={() => setSelectedPoint(null)}
                                    className="mt-auto py-3 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300">Close
                                Editor
                            </button>
                        </div>
                    ) : selectedPoint ? (
                        /* --- IF VIEWING DETAILS --- */
                        <div className="flex flex-col h-full animate-in slide-in-from-right duration-300">
                            <div
                                className="h-48 bg-gradient-to-br from-blue-900 to-slate-900 relative flex items-end p-6 border-b border-white/10">
                                <button onClick={() => setSelectedPoint(null)}
                                        className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white/70 transition">
                                    <X size={16}/>
                                </button>
                                <div>
                                    <div className="flex gap-2 mb-3">
                                        {selectedPoint.gen.map(g => (
                                            <span key={g}
                                                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 border border-white/20 text-white">
                                                {g}
                                            </span>
                                        ))}
                                    </div>
                                    <h2 className="text-3xl font-bold text-white">{selectedPoint.label}</h2>
                                    <p className="text-blue-300 text-sm font-medium">{selectedPoint.category}</p>
                                </div>
                            </div>
                            <div className="p-6 flex-1 bg-slate-900/50">
                                <h4 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                                    <Server size={14}/> Component Details
                                </h4>
                                <p className="text-slate-300 leading-relaxed text-sm">
                                    {selectedPoint.desc}
                                </p>

                                <div className="mt-8 p-4 bg-blue-500/5 border border-blue-500/20 rounded-lg">
                                    <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
                                        <Globe size={14}/> NETWORK STATUS
                                    </div>
                                    <div className="text-slate-400 text-xs">Operational • Low Latency</div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* --- IF IDLE (LIST) --- */
                        <div className="flex flex-col h-full">
                            <div className="p-6 border-b border-white/5">
                                <h2 className="text-xl font-bold text-white">Infrastructure</h2>
                                <p className="text-sm text-slate-400">Select a category to inspect nodes.</p>
                            </div>
                            <div
                                className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-thin scrollbar-thumb-slate-700">
                                {CATEGORIES.map(cat => {
                                    // Filter list based on main tab AND sub-filter
                                    const items = visiblePoints.filter(p =>
                                        p.category === cat &&
                                        (filterGen === "ALL" || p.gen.includes(filterGen))
                                    );

                                    const isOpen = expandedCat === cat;

                                    return (
                                        <div key={cat}
                                             className="border border-white/5 rounded-xl bg-slate-800/30 overflow-hidden">
                                            <button
                                                onClick={() => setExpandedCat(isOpen ? null : cat)}
                                                className={`w-full flex items-center justify-between p-4 transition-colors ${isOpen ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                                            >
                                                <span className="font-medium text-sm">{cat}</span>
                                                {isOpen ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                                            </button>

                                            <AnimatePresence>
                                                {isOpen && (
                                                    <motion.div
                                                        initial={{height: 0}}
                                                        animate={{height: "auto"}}
                                                        exit={{height: 0}}
                                                        className="overflow-hidden"
                                                    >
                                                        <div className="p-2 space-y-1 bg-black/20">
                                                            {items.length === 0 ? (
                                                                <div
                                                                    className="px-4 py-2 text-xs text-slate-600 italic">No
                                                                    nodes in this view</div>
                                                            ) : items.map(p => (
                                                                <button
                                                                    key={p.id}
                                                                    onClick={() => setSelectedPoint(p)}
                                                                    className="w-full text-left px-3 py-2 rounded hover:bg-blue-600/20 hover:text-blue-300 text-slate-400 text-xs transition flex items-center justify-between group"
                                                                >
                                                                    <span>{p.label}</span>
                                                                    <span
                                                                        className="opacity-0 group-hover:opacity-100 text-[10px] border border-blue-500/30 px-1 rounded text-blue-400">OPEN</span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                </aside>
            </main>
        </div>
    );
}