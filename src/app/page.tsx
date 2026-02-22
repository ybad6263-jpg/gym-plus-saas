
'use client';
import { supabase } from './lib/supabase'; // Import the brain
import React, { useState } from 'react';
import { useEffect } from 'react';

function formatTimeAgo(dateInput: string | number | null) {
  if (!dateInput) return "Never";
  
  // If it's the number 0 (from our old code), treat it as "now"
  if (dateInput === 0) return "Just now";

  const now = new Date();
  const past = new Date(dateInput); // JS is smart enough to turn a string timestamp into a Date object
  
  const seconds = Math.floor((now.getTime() - past.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
type Member = {
  id: string;
  name: string;
  phone: string;
  last_check_in: number;
  goal: string;
};

export default function GymDashboard() {
 // 1. FETCH MEMBERS (Run this when the page loads)
useEffect(() => {
  fetchMembers();
}, []);

const [searchQuery, setSearchQuery] = useState(""); // <--- MOVE IT

const fetchMembers = async () => {
  const { data, error } = await supabase
    .from('members')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) console.error('Error fetching:', error);
  else setMembers(data || []);
};

// 2. SAVE MEMBER TO CLOUD
const addMember = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  
  const newMember = {
    name: formData.get('name') as string,
    phone: formData.get('phone') as string, // Capture the phone
    goal: formData.get('goal') as string,
    last_check_in: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('members')
    .insert([newMember])
    .select();

  if (!error) {
    setMembers([data[0], ...members]);
    setIsModalOpen(false);
  }
};
//checkin
const checkIn = async (id: string) => {
  // Use ISO string for database compatibility
  const timestamp = new Date().toISOString(); 

  const { error } = await supabase
    .from('members')
    .update({ last_check_in: timestamp })
    .eq('id', id);

  if (error) {
    console.error("Update failed:", error.message);
  } else {
    // Update UI instantly (Optimistic Update)
    setMembers(prev => prev.map(m => 
      m.id === id ? { ...m, last_check_in: timestamp } : m
    ));
  }
};
// 3. DELETE MEMBER FROM CLOUD
const deleteMember = async (id: string) => {
  const confirmDelete = confirm("Are you sure you want to remove this member?");
  if (!confirmDelete) return;

  const { error } = await supabase
    .from('members')
    .delete()
    .eq('id', id);

  if (error) {
    alert("Could not delete");
  } else {
    setMembers(members.filter(m => m.id !== id)); // Remove from UI
  }
};
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [members, setMembers] = useState<Member[]>([
    { id: '1', name: 'John Doe', last_check_in: 2, goal: 'Hypertrophy' },
    { id: '2', name: 'Sarah Smith', last_check_in: 8, goal: 'Fat Loss' },
    { id: '3', name: 'Mike Ross', last_check_in: 15, goal: 'Endurance' },
  ]);
const [isGenerating, setIsGenerating] = useState<string | null>(null);

const generateAIPlan = async (member: Member) => {
  setIsGenerating(member.id); // Mark this specific member as "loading"
  // 1. Give the user feedback that it's working
  console.log("Brain is thinking for:", member.name);

  try {
    // 2. Call our secret backend route
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        name: member.name, 
        goal: member.goal 
      }),
    });

    const data = await response.json();

    // 3. Save to Supabase so it's permanent
    const { error } = await supabase
      .from('members')
      .update({ ai_plan: data.plan })
      .eq('id', member.id);

    if (error) throw error;

    // 4. Update the UI instantly
    setMembers(prev => prev.map(m => 
      m.id === member.id ? { ...m, ai_plan: data.plan } : m
    ));

  } catch (err) {
    console.error("AI Error:", err);
    alert("The AI Coach is resting. Try again in a minute!");
  }
  setIsGenerating(null); // Clear loading state
};

  return (
    <main className="p-4 md:p-8 bg-[#0B0F1A] min-h-screen text-slate-100 font-sans pb-24">
  
  {/* MINIMALIST HEADER */}
  <div className="max-w-2xl mx-auto mb-10 pt-6 text-center md:text-left">
    <h1 className="text-3xl font-black text-white tracking-tighter uppercase italic">
      Winner<span className="text-orange-500 underline decoration-2 underline-offset-4">Gym</span>
    </h1>
    <p className="text-slate-500 text-[10px] font-bold tracking-[0.2em] uppercase mt-2">
      Athlete Management System
    </p>
  {/*UI bar*/}
  </div>
  {/* STATS SUMMARY (Clean Version) */}
  <div className="grid grid-cols-2 gap-4 mb-10 max-w-2xl mx-auto">
    <div className="bg-gradient-to-br from-slate-900 to-[#161B22] border border-slate-800/50 p-5 rounded-[2rem] shadow-xl">
      <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Squad Size</p>
      <p className="text-3xl font-black text-white">{members.length}</p>
    </div>
    <div className="bg-gradient-to-br from-slate-900 to-[#161B22] border border-slate-800/50 p-5 rounded-[2rem] shadow-xl">
      <p className="text-orange-500/80 text-[10px] font-black uppercase tracking-widest mb-1">At Risk</p>
      <p className="text-3xl font-black text-orange-500">
        {members.filter(m => {
          if(!m.last_check_in) return false;
          const days = (new Date().getTime() - new Date(m.last_check_in).getTime()) / (1000*60*60*24);
          return days > 7;
        }).length}
      </p>
    </div>
  </div>

  {/* MEMBER LIST */}
  <div className="grid gap-4 max-w-2xl mx-auto">
    {members.map((member) => (
      
      <div key={member.id} className="group relative bg-[#121721] border border-slate-800/60 hover:border-orange-500/30 p-5 rounded-[2.5rem] transition-all duration-300 shadow-lg">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 font-black text-xl">
              {member.name[0]}
            </div>

            
         
            <div>
  <h3 className="font-extrabold text-white text-sm tracking-tight leading-none mb-1">
    {member.name}
  </h3>
  {/* THIS IS THE MISSING PIECE */}
  <p className="text-orange-500/80 text-[15px] font-mono tracking-tighter">
    {member.phone || "No phone added"}
  </p>
  <p className="text-slate-500 text-[13px] font-medium italic mt-1">
    {member.goal}
  </p>
</div>
          </div>
          <button 
            onClick={() => deleteMember(member.id)}
            className="opacity-0 group-hover:opacity-100 p-2 text-slate-600 hover:text-red-500 transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
          {/* 1. MAKE SURE THIS IS INSIDE THE MAP LOOP */}
  <div className="mt-4 p-4 bg-orange-500/5 rounded-2xl border border-orange-500/10">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <span className="text-orange-500 text-lg">✨</span>
        <span className="text-[10px] font-black text-orange-500 uppercase tracking-widest">AI Coach</span>
      </div>
      
      {/* 2. ADD THE BUTTON TO TRIGGER THE AI */}
 <button onClick={() => generateAIPlan(member)}>
  {isGenerating === member.id ? "THINKING..." : "GENERATE"}
</button>
    </div>

   <p className="text-xs text-slate-400 whitespace-pre-wrap leading-relaxed mt-2">
  {member.ai_plan || "No plan generated yet. Tap to create one."}
</p>
  </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/40">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Last Seen</span>
            <span className="text-sm font-mono text-slate-300">
              {member.last_check_in ? formatTimeAgo(member.last_check_in) : "New Athlete"}
            </span>
          </div>
          
          <button 
            onClick={() => checkIn(member.id)}
            className="bg-white text-black px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-tighter hover:bg-orange-500 hover:text-white transition-all transform active:scale-95 shadow-md"
          >
            Check In
          </button>
        </div>
      </div>
    ))}
  </div>

  {/* FLOATING ACTION BUTTON (FAB) */}
  <button 
    onClick={() => setIsModalOpen(true)}
    className="fixed bottom-10 right-8 w-16 h-16 bg-orange-500 rounded-[2rem] shadow-[0_15px_40px_rgba(249,115,22,0.5)] flex items-center justify-center text-white transition-all hover:rotate-90 active:scale-75 z-50 border-4 border-[#0B0F1A]"
  >
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
  </button>

  {/* MODAL OVERLAY */}
{isModalOpen && (
  <div className="fixed inset-0 bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 z-[100]">
    <div className="bg-[#121721] border border-slate-800 rounded-[3rem] p-8 w-full max-w-md shadow-2xl">
      <h2 className="text-3xl font-black text-white mb-2 italic">NEW ATHLETE</h2>
      <p className="text-slate-500 text-sm mb-8">Onboard a new squad member.</p>
      
      <form onSubmit={addMember} className="space-y-5">
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Full Name</label>
          <input name="name" required autoFocus className="w-full p-4 bg-slate-900 rounded-2xl border border-slate-800 focus:border-orange-500 outline-none text-white transition-all" placeholder="e.g. Mike Tyson" />
        </div>
        
        {/* ADDED PHONE INPUT BACK */}
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Phone Number</label>
          <input name="phone" type="tel" required className="w-full p-4 bg-slate-900 rounded-2xl border border-slate-800 focus:border-orange-500 outline-none text-white transition-all" placeholder="+959..." />
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Primary Goal</label>
          <select name="goal" className="w-full p-4 bg-slate-900 rounded-2xl border border-slate-800 focus:border-orange-500 outline-none text-white appearance-none">
            <option>Hypertrophy</option>
            <option>Strength</option>
            <option>Fat Loss</option>
            <option>Endurance</option>
          </select>
        </div>

        <div className="flex gap-4 pt-6">
          <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 text-slate-500 font-bold text-xs uppercase tracking-widest">Cancel</button>
          <button type="submit" className="flex-1 bg-orange-500 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-orange-500/20">Add to Squad</button>
        </div>
      </form>
    </div>
  </div>
)}

{/* AI PLAN PREVIEW */}

</main>
  );
}