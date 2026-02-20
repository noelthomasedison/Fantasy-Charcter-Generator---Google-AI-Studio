/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, User, Shield, Zap, Sword, Image as ImageIcon, Loader2, AlertCircle, Scroll, FlaskConical, Heart, Zap as ManaIcon, Dumbbell, Save, Trash2, ChevronRight } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const CLASSES = [
  { name: 'Mage', icon: Zap, color: 'text-blue-800', cues: 'wearing ornate blue robes, holding a glowing magical staff, surrounded by arcane energy' },
  { name: 'Rogue', icon: Shield, color: 'text-emerald-800', cues: 'wearing a dark leather hood and cloak, holding twin daggers, shadowy atmosphere' },
  { name: 'Warrior', icon: Sword, color: 'text-rose-800', cues: 'wearing heavy plate armor, wielding a massive broadsword, battle-hardened look' },
  { name: 'Paladin', icon: Shield, color: 'text-amber-800', cues: 'wearing shining golden armor, holding a shield with a sun emblem, holy light aura' },
  { name: 'Ranger', icon: User, color: 'text-green-800', cues: 'wearing green forest camouflage, holding a longbow, accompanied by a small hawk' },
  { name: 'Necromancer', icon: Zap, color: 'text-purple-800', cues: 'wearing dark tattered robes, holding a skull-topped staff, green ghostly flames' },
];

const NAMES = [
  'Althalos', 'Brynna', 'Caelum', 'Draken', 'Elowen', 'Faelan', 'Gwyneth', 'Haldor',
  'Isolde', 'Jarek', 'Kaelen', 'Lyra', 'Morgath', 'Nyx', 'Oryn', 'Phaedra',
  'Quillan', 'Roran', 'Sariel', 'Thalric', 'Ulfric', 'Valerius', 'Wren', 'Xander',
  'Yvaine', 'Zorion', 'Aethelred', 'Beowulf', 'Cedric', 'Dorian', 'Eamon', 'Finnian',
  'Gideon', 'Hadrian', 'Icarus', 'Julian', 'Kieran', 'Lucian', 'Malachi', 'Nolan',
  'Orion', 'Percival', 'Quentin', 'Rowan', 'Silas', 'Tristan', 'Uriah', 'Victor',
  'Wyatt', 'Xavier', 'Yosef', 'Zane'
];

interface Stats {
  health: number;
  mana: number;
  strength: number;
}

interface Character {
  name: string;
  className: string;
  id: number;
  stats: Stats;
  portraitUrl?: string | null;
  backstory?: string | null;
}

export default function App() {
  const [character, setCharacter] = useState<Character | null>(null);
  const [usedNames, setUsedNames] = useState<Set<string>>(new Set());
  const [deck, setDeck] = useState<Character[]>([]);
  const [isGeneratingPortrait, setIsGeneratingPortrait] = useState(false);
  const [isGeneratingBackstory, setIsGeneratingBackstory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Load deck from localStorage
  useEffect(() => {
    const savedDeck = localStorage.getItem('fantasy_deck');
    if (savedDeck) {
      try {
        setDeck(JSON.parse(savedDeck));
      } catch (e) {
        console.error("Failed to load deck", e);
      }
    }
  }, []);

  // Save deck to localStorage
  useEffect(() => {
    localStorage.setItem('fantasy_deck', JSON.stringify(deck));
  }, [deck]);

  const generateStats = (className: string): Stats => {
    const base = {
      health: Math.floor(Math.random() * 41) + 60, // 60-100
      mana: Math.floor(Math.random() * 41) + 20,   // 20-60
      strength: Math.floor(Math.random() * 41) + 30 // 30-70
    };

    switch (className) {
      case 'Mage':
      case 'Necromancer':
        base.mana += 40 + Math.floor(Math.random() * 20);
        base.strength -= 10;
        break;
      case 'Warrior':
      case 'Paladin':
        base.strength += 40 + Math.floor(Math.random() * 20);
        base.health += 20 + Math.floor(Math.random() * 10);
        base.mana -= 10;
        break;
      case 'Rogue':
      case 'Ranger':
        base.strength += 20 + Math.floor(Math.random() * 10);
        base.mana += 20 + Math.floor(Math.random() * 10);
        break;
    }

    return {
      health: Math.max(60, Math.min(120, base.health)),
      mana: Math.max(20, Math.min(120, base.mana)),
      strength: Math.max(30, Math.min(110, base.strength))
    };
  };

  const startPortraitGeneration = async (char: Character, mode: 'new' | 'variation' = 'new') => {
    setIsGeneratingPortrait(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const classInfo = CLASSES.find(c => c.name === char.className);
      
      let prompt = `A high-quality cartoon / video game style portrait of a fantasy character named ${char.name}, who is a ${char.className}. The character is ${classInfo?.cues}. Vibrant colors, clean lines, professional digital art, family-friendly, centered composition, simple background.`;

      if (mode === 'variation') {
        prompt += " Please generate a new variation with a different pose, slightly different outfit details, or a different background while maintaining the character's core identity and class features.";
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }],
        },
      });

      let foundImage = false;
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          const url = `data:image/png;base64,${base64EncodeString}`;
          setCharacter(prev => prev && prev.id === char.id ? { ...prev, portraitUrl: url } : prev);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        throw new Error("No image was generated in the response.");
      }
    } catch (err) {
      console.error("Portrait generation failed:", err);
      setError(mode === 'new' ? "Failed to forge portrait. Try again!" : "Failed to forge variation.");
    } finally {
      setIsGeneratingPortrait(false);
    }
  };

  const startBackstoryGeneration = async (char: Character) => {
    setIsGeneratingBackstory(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Write a unique fantasy origin story for a character named ${char.name}, who is a ${char.className}. 
      The backstory must be exactly 1 to 2 sentences long. 
      Make it sound like ancient lore or alchemical records. 
      Ensure it is unique and creative. Random seed: ${Math.random()}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      if (response.text) {
        const text = response.text.trim();
        setCharacter(prev => prev && prev.id === char.id ? { ...prev, backstory: text } : prev);
      }
    } catch (err) {
      console.error("Backstory generation failed:", err);
    } finally {
      setIsGeneratingBackstory(false);
    }
  };

  const generateCharacter = useCallback(() => {
    let availableNames = NAMES.filter(name => !usedNames.has(name));
    
    if (availableNames.length === 0) {
      setUsedNames(new Set());
      availableNames = NAMES;
    }

    const randomName = availableNames[Math.floor(Math.random() * availableNames.length)];
    const randomClass = CLASSES[Math.floor(Math.random() * CLASSES.length)];

    const newChar: Character = {
      name: randomName,
      className: randomClass.name,
      id: Date.now(),
      stats: generateStats(randomClass.name),
      portraitUrl: null,
      backstory: null
    };

    setUsedNames(prev => new Set(prev).add(randomName));
    setCharacter(newChar);
    setError(null);
    
    // Auto-generate portrait
    startPortraitGeneration(newChar, 'new');
    
    return newChar;
  }, [usedNames]);

  const handleManualPortraitAction = (mode: 'new' | 'variation') => {
    if (character) {
      startPortraitGeneration(character, mode);
    } else {
      generateCharacter();
    }
  };

  const handleGenerateBackstory = () => {
    if (character) {
      startBackstoryGeneration(character);
    } else {
      const newChar = generateCharacter();
      startBackstoryGeneration(newChar);
    }
  };

  const saveToDeck = () => {
    if (!character) return;
    
    if (deck.some(c => c.name === character.name)) {
      setSaveMessage("Already in deck");
      setTimeout(() => setSaveMessage(null), 2000);
      return;
    }

    setDeck(prev => [...prev, { ...character }]);
    setSaveMessage("Saved to Deck!");
    setTimeout(() => setSaveMessage(null), 2000);
  };

  const removeFromDeck = (id: number, e: any) => {
    e.stopPropagation();
    setDeck(prev => prev.filter(c => c.id !== id));
  };

  const loadFromDeck = (char: Character) => {
    setCharacter(char);
    setError(null);
  };

  const currentClassInfo = CLASSES.find(c => c.name === character?.className);
  const Icon = currentClassInfo?.icon || User;

  return (
    <div className="min-h-screen workbench-bg text-[#e7d7b5] flex flex-col lg:flex-row items-start justify-center p-6 gap-8 font-serif overflow-y-auto">
      {/* Decorative Smoke/Vignette Overlay */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_50%,transparent_0%,rgba(0,0,0,0.4)_100%)] z-0"></div>
      
      {/* Main Workbench Area */}
      <div className="flex-1 max-w-2xl w-full space-y-8 text-center relative z-10 mx-auto">
        <header className="space-y-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center justify-center p-3 bg-[#1a140f] rounded-full border-2 border-[#8b6b23] shadow-lg"
          >
            <FlaskConical className="w-6 h-6 text-[#b8860b]" />
          </motion.div>
          
          <div className="space-y-1">
            <motion.h1 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-fantasy font-bold tracking-tight text-[#b8860b] drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]"
            >
              Alchemist's Forge
            </motion.h1>
            <p className="text-[#8b6b23] text-sm italic font-medium uppercase tracking-[0.2em]">Character Transmutation</p>
          </div>
        </header>

        <main className="space-y-8 flex flex-col items-center">
          <div className="w-full max-w-md">
            <button
              onClick={() => generateCharacter()}
              className="relative w-full py-4 px-8 btn-carved rounded-lg font-fantasy text-xl text-[#e7d7b5] hover:brightness-110 transition-all active:scale-95 flex items-center justify-center gap-3 overflow-hidden border border-[#8b4513]/30"
            >
              <Scroll className="w-6 h-6 text-[#b8860b]" />
              Transmute Hero
            </button>
          </div>

          <div className="min-h-[600px] w-full flex items-center justify-center">
            <AnimatePresence mode="wait">
              {character ? (
                <motion.div
                  key={character.id}
                  initial={{ opacity: 0, rotate: -2, scale: 0.95 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 2, scale: 0.95 }}
                  className="w-full max-w-md player-card p-1"
                >
                  <div className="card-inner-border p-6 flex flex-col gap-6">
                    {/* Card Header */}
                    <div className="text-center space-y-1 border-b border-[#8b4513]/20 pb-4">
                      <h2 className="text-3xl font-fantasy font-bold text-[#2c1810] tracking-tight leading-none">
                        {character.name}
                      </h2>
                      <div className="flex items-center justify-center gap-2">
                        <span className={`text-sm font-serif italic font-bold uppercase tracking-widest ${currentClassInfo?.color}`}>
                          {character.className}
                        </span>
                        <div className={`p-1 rounded-full border border-[#8b4513]/20 ${currentClassInfo?.color}`}>
                          <Icon size={14} />
                        </div>
                      </div>
                    </div>

                    {/* Portrait Area */}
                    <div className="relative aspect-[4/5] w-full mx-auto overflow-hidden brass-frame bg-[#1a140f] flex items-center justify-center">
                      {isGeneratingPortrait ? (
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="w-10 h-10 text-[#b8860b] animate-spin" />
                          <p className="text-xs text-[#b8860b] font-fantasy uppercase tracking-widest animate-pulse">Visualizing...</p>
                        </div>
                      ) : character.portraitUrl ? (
                        <motion.img 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          src={character.portraitUrl} 
                          alt={`${character.name} portrait`}
                          className="w-full h-full object-cover sepia-[0.2] contrast-[1.1]"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-[#3e2723]/40">
                          <ImageIcon size={64} strokeWidth={1} />
                          <p className="text-xs font-fantasy uppercase tracking-widest">Empty Canvas</p>
                        </div>
                      )}
                      
                      {error && !isGeneratingPortrait && (
                        <div className="absolute inset-0 bg-[#1a140f]/90 flex flex-col items-center justify-center p-6 text-center gap-3">
                          <AlertCircle className="text-rose-800 w-8 h-8" />
                          <p className="text-sm text-rose-900 font-bold">{error}</p>
                        </div>
                      )}
                    </div>

                    {/* Stats Section */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="stat-badge">
                        <Heart size={14} className="text-rose-700 mb-1" />
                        <span className="text-[10px] uppercase font-fantasy text-[#8b4513]/60">Health</span>
                        <span className="text-lg font-bold text-[#2c1810]">{character.stats.health}</span>
                      </div>
                      <div className="stat-badge">
                        <ManaIcon size={14} className="text-blue-700 mb-1" />
                        <span className="text-[10px] uppercase font-fantasy text-[#8b4513]/60">Mana</span>
                        <span className="text-lg font-bold text-[#2c1810]">{character.stats.mana}</span>
                      </div>
                      <div className="stat-badge">
                        <Dumbbell size={14} className="text-zinc-700 mb-1" />
                        <span className="text-[10px] uppercase font-fantasy text-[#8b4513]/60">Strength</span>
                        <span className="text-lg font-bold text-[#2c1810]">{character.stats.strength}</span>
                      </div>
                    </div>

                    {/* Backstory Area */}
                    <div className="w-full text-center px-4 py-3 bg-[#1a140f]/5 rounded border border-[#8b4513]/10 min-h-[80px] flex items-center justify-center">
                      {isGeneratingBackstory ? (
                        <div className="flex items-center gap-2 text-[#8b4513]/60 italic text-sm">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Consulting the archives...</span>
                        </div>
                      ) : character.backstory ? (
                        <motion.p 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-xs text-[#3e2723] leading-relaxed italic"
                        >
                          "{character.backstory}"
                        </motion.p>
                      ) : (
                        <p className="text-[10px] text-[#8b4513]/40 italic uppercase tracking-widest">No backstory yet</p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-3 pt-2">
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          disabled={isGeneratingPortrait || !!character.portraitUrl}
                          onClick={() => handleManualPortraitAction('new')}
                          className="flex items-center justify-center gap-2 py-2 px-3 btn-metal rounded text-[10px] font-fantasy uppercase tracking-wider text-white disabled:opacity-50"
                        >
                          {character.portraitUrl ? "Portrait Forged" : "Forge Portrait"}
                        </button>
                        <button
                          disabled={isGeneratingPortrait || !character.portraitUrl}
                          onClick={() => handleManualPortraitAction('variation')}
                          className="flex items-center justify-center gap-2 py-2 px-3 btn-carved rounded text-[10px] font-fantasy uppercase tracking-wider text-[#e7d7b5] disabled:opacity-30"
                        >
                          Regenerate Portrait
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          disabled={isGeneratingBackstory}
                          onClick={handleGenerateBackstory}
                          className="flex items-center justify-center gap-2 py-2 px-3 btn-carved rounded text-[10px] font-fantasy uppercase tracking-wider text-[#e7d7b5] disabled:opacity-50"
                        >
                          <Scroll size={14} className="text-[#b8860b]" />
                          Lore
                        </button>
                        <button
                          onClick={saveToDeck}
                          className="flex items-center justify-center gap-2 py-2 px-3 bg-[#b8860b] hover:bg-[#8b6b23] rounded text-[10px] font-fantasy uppercase tracking-wider text-white transition-colors shadow-md"
                        >
                          <Save size={14} />
                          {saveMessage || "Save to Deck"}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="flex flex-col items-center gap-8">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-[#8b6b23] italic font-serif text-lg"
                  >
                    "The crucible awaits your command..."
                  </motion.div>
                  
                  <div className="flex gap-6">
                    <button
                      onClick={() => handleManualPortraitAction('new')}
                      className="text-xs font-fantasy uppercase tracking-[0.3em] text-[#8b6b23] hover:text-[#b8860b] transition-colors flex flex-col items-center gap-3 group"
                    >
                      <div className="p-4 rounded-full border border-[#8b6b23]/30 group-hover:border-[#b8860b] transition-all">
                        <ImageIcon size={20} />
                      </div>
                      Quick Vision
                    </button>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Sidebar: My Deck */}
      <aside className="w-full lg:w-80 h-full lg:sticky lg:top-6 space-y-6 relative z-10">
        <div className="parchment p-6 rounded-sm border-2 border-[#8b6b23] shadow-xl min-h-[400px] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#8b4513]/20 pb-4 mb-4">
            <h3 className="text-2xl font-fantasy font-bold text-[#2c1810]">My Deck</h3>
            <span className="text-xs font-fantasy text-[#8b4513]/60">{deck.length} Cards</span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
            {deck.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#8b4513]/30 italic text-center py-12">
                <Scroll size={32} className="mb-2 opacity-20" />
                <p className="text-sm">Your deck is empty.<br/>Forge a hero to begin.</p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {deck.map((card) => (
                  <motion.div
                    key={card.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    onClick={() => loadFromDeck(card)}
                    className="deck-item group"
                  >
                    <div className="w-12 h-12 rounded bg-[#1a140f] overflow-hidden border border-[#8b4513]/20 flex-shrink-0">
                      {card.portraitUrl ? (
                        <img src={card.portraitUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#8b4513]/20">
                          <User size={16} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-fantasy font-bold text-[#2c1810] truncate">{card.name}</h4>
                      <p className="text-[10px] font-serif italic text-[#8b4513]/60">{card.className}</p>
                      <div className="flex gap-2 mt-1">
                        <span className="text-[9px] flex items-center gap-0.5"><Heart size={8} className="text-rose-700"/>{card.stats.health}</span>
                        <span className="text-[9px] flex items-center gap-0.5"><ManaIcon size={8} className="text-blue-700"/>{card.stats.mana}</span>
                        <span className="text-[9px] flex items-center gap-0.5"><Dumbbell size={8} className="text-zinc-700"/>{card.stats.strength}</span>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => removeFromDeck(card.id, e)}
                      className="p-1 text-[#8b4513]/20 hover:text-rose-800 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                    <ChevronRight size={14} className="text-[#8b4513]/20 group-hover:translate-x-1 transition-transform" />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </aside>

      <footer className="fixed bottom-4 right-6 text-[#8b6b23]/60 text-[10px] font-fantasy uppercase tracking-[0.2em] z-10 hidden lg:block">
        {usedNames.size > 0 && (
          <p>{usedNames.size} Souls Transmuted</p>
        )}
      </footer>
    </div>
  );
}
