import React, { useId } from "react";

/**
 * 8 bespoke ancient-ruins treasure SVG symbols matching LostSlot.sol IDs 0..7:
 * 0: Stone Rune | 1: Sun Coin | 2: Temple Sapphire | 3: Ruby Chalice
 * 4: Golden Compass | 5: Emerald Scarab | 6: Golden Idol (WILD) | 7: Lost Temple (SCATTER)
 */
export default function SlotSymbol({ symbolId, size = "100%", className = "" }) {
  const uid = useId().replace(/:/g, "");

  switch (Number(symbolId)) {
    case 0: // STONE RUNE
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg ${className}`}>
          <defs>
            <linearGradient id={`runeStone-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="50%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id={`runeGlow-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="55%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          {/* Chiseled stone tablet */}
          <polygon
            points="28,12 92,12 106,30 102,94 86,108 34,108 18,94 14,30"
            fill={`url(#runeStone-${uid})`}
            stroke="#64748b"
            strokeWidth="3"
          />
          <polygon
            points="33,20 87,20 97,34 94,88 81,100 39,100 26,88 23,34"
            fill="none"
            stroke="#334155"
            strokeWidth="2"
          />
          {/* Subtle emerald temple moss corner */}
          <path d="M18 32 Q26 24 38 22 Q29 33 24 44 Z" fill="#10b981" opacity="0.45" />
          {/* Engraved glowing ancient glyph */}
          <path
            d="M60 28 L83 84 L71 84 L65 69 L55 69 L49 84 L37 84 Z M60 46 L55 59 L65 59 Z"
            fill={`url(#runeGlow-${uid})`}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <path d="M40 90 H80" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </svg>
      );

    case 1: // SUN COIN
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg ${className}`}>
          <defs>
            <radialGradient id={`coinGold-${uid}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="85%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#78350f" />
            </radialGradient>
            <linearGradient id={`coinInner-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="46" fill={`url(#coinGold-${uid})`} stroke="#fef08a" strokeWidth="2.5" />
          <circle cx="60" cy="60" r="37" fill="none" stroke="#78350f" strokeWidth="3" strokeDasharray="6 4" />
          <circle cx="60" cy="60" r="29" fill={`url(#coinInner-${uid})`} stroke="#92400e" strokeWidth="2" />
          {/* Mayan solar rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <polygon
              key={deg}
              points="60,24 64,34 56,34"
              fill="#fef9c3"
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
          {/* Center carved sun emblem */}
          <circle cx="60" cy="60" r="14" fill="#78350f" />
          <circle cx="60" cy="60" r="10" fill="#fbbf24" />
          <circle cx="56" cy="58" r="2" fill="#78350f" />
          <circle cx="64" cy="58" r="2" fill="#78350f" />
          <path d="M55 64 Q60 68 65 64" stroke="#78350f" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 2: // TEMPLE SAPPHIRE
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg ${className}`}>
          <defs>
            <linearGradient id={`sapphBody-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="35%" stopColor="#38bdf8" />
              <stop offset="70%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id={`sapphGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          {/* Ornate bronze-gold setting prongs */}
          <polygon points="60,8 98,38 88,92 60,112 32,92 22,38" fill={`url(#sapphGold-${uid})`} />
          {/* Multi-faceted sapphire gem */}
          <polygon points="60,15 91,41 82,88 60,105 38,88 29,41" fill={`url(#sapphBody-${uid})`} stroke="#e0f2fe" strokeWidth="1.5" />
          {/* Inner gem facets */}
          <polygon points="60,28 78,46 72,78 60,90 48,78 42,46" fill="#0ea5e9" opacity="0.65" stroke="#bae6fd" strokeWidth="1.2" />
          <polygon points="60,15 78,46 60,28" fill="#ffffff" opacity="0.45" />
          <polygon points="29,41 42,46 60,28 60,15" fill="#e0f2fe" opacity="0.3" />
          <polygon points="82,88 72,78 60,90 60,105" fill="#0c4a6e" opacity="0.6" />
          {/* Star glint */}
          <path d="M51 39 L53 45 L59 47 L53 49 L51 55 L49 49 L43 47 L49 45 Z" fill="#ffffff" />
        </svg>
      );

    case 3: // RUBY CHALICE
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg ${className}`}>
          <defs>
            <linearGradient id={`chaliceGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#92400e" />
              <stop offset="30%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <radialGradient id={`rubyCore-${uid}`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fecdd3" />
              <stop offset="40%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#881337" />
            </radialGradient>
          </defs>
          {/* Chalice base & stem */}
          <path d="M35 102 C38 92, 82 92, 85 102 L90 107 H30 Z" fill={`url(#chaliceGold-${uid})`} stroke="#fef08a" strokeWidth="1.5" />
          <rect x="52" y="69" width="16" height="26" rx="4" fill={`url(#chaliceGold-${uid})`} />
          <ellipse cx="60" cy="80" rx="13" ry="6" fill="#fbbf24" stroke="#78350f" strokeWidth="1.5" />
          {/* Chalice cup */}
          <path
            d="M24 24 H96 L88 52 C84 68, 73 74, 60 74 C47 74, 36 68, 32 52 Z"
            fill={`url(#chaliceGold-${uid})`}
            stroke="#fef08a"
            strokeWidth="2"
          />
          {/* Rim & glowing elixir */}
          <ellipse cx="60" cy="24" rx="36" ry="7" fill="#9f1239" stroke="#fde047" strokeWidth="2.5" />
          <ellipse cx="60" cy="24" rx="28" ry="4" fill="#fb7185" opacity="0.8" />
          {/* Center blood-ruby */}
          <polygon points="60,36 72,50 60,64 48,50" fill={`url(#rubyCore-${uid})`} stroke="#fef08a" strokeWidth="2" />
          {/* Side rubies */}
          <circle cx="39" cy="48" r="5" fill={`url(#rubyCore-${uid})`} stroke="#fde047" strokeWidth="1.2" />
          <circle cx="81" cy="48" r="5" fill={`url(#rubyCore-${uid})`} stroke="#fde047" strokeWidth="1.2" />
        </svg>
      );

    case 4: // GOLDEN COMPASS
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg ${className}`}>
          <defs>
            <linearGradient id={`compRing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <radialGradient id={`compDial-${uid}`} cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#091118" />
            </radialGradient>
          </defs>
          {/* Top loop */}
          <circle cx="60" cy="14" r="7" fill="none" stroke="#f59e0b" strokeWidth="4" />
          {/* Outer astrolabe bezel */}
          <circle cx="60" cy="63" r="44" fill={`url(#compRing-${uid})`} stroke="#fef08a" strokeWidth="2" />
          <circle cx="60" cy="63" r="35" fill={`url(#compDial-${uid})`} stroke="#b45309" strokeWidth="2.5" />
          {/* Tick marks */}
          <circle cx="60" cy="63" r="30" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="2 6" opacity="0.8" />
          {/* 8-point golden star rose */}
          <polygon points="60,31 66,57 92,63 66,69 60,95 54,69 28,63 54,57" fill="#f59e0b" opacity="0.32" />
          {/* Magnetic needle */}
          <polygon points="60,31 68,63 60,67 52,63" fill="#ef4444" stroke="#fef08a" strokeWidth="1.2" />
          <polygon points="60,95 68,63 60,59 52,63" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
          {/* Center sapphire pivot */}
          <circle cx="60" cy="63" r="7.5" fill="#38bdf8" stroke="#fef08a" strokeWidth="2" />
          <circle cx="58" cy="61" r="2.2" fill="#ffffff" />
        </svg>
      );

    case 5: // EMERALD SCARAB
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg ${className}`}>
          <defs>
            <radialGradient id={`scarabJade-${uid}`} cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="40%" stopColor="#10b981" />
              <stop offset="85%" stopColor="#047857" />
              <stop offset="100%" stopColor="#064e3b" />
            </radialGradient>
            <linearGradient id={`wingGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          {/* Radiant golden sun orb above scarab */}
          <circle cx="60" cy="21" r="11" fill={`url(#wingGold-${uid})`} stroke="#fef9c3" strokeWidth="1.8" />
          {/* Spread golden temple wings */}
          <path
            d="M46 52 C24 38, 10 44, 12 60 C15 74, 30 78, 46 72 Z"
            fill={`url(#wingGold-${uid})`}
            stroke="#fef08a"
            strokeWidth="1.6"
          />
          <path
            d="M74 52 C96 38, 110 44, 108 60 C105 74, 90 78, 74 72 Z"
            fill={`url(#wingGold-${uid})`}
            stroke="#fef08a"
            strokeWidth="1.6"
          />
          {/* Wing feather lines */}
          <path d="M18 57 H43 M22 65 H43 M102 57 H77 M98 65 H77" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          {/* Scarab golden legs */}
          <path
            d="M45 45 L33 34 M75 45 L87 34 M45 86 L34 99 M75 86 L86 99"
            stroke="#fbbf24"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Emerald beetle shell */}
          <ellipse cx="60" cy="68" rx="22" ry="30" fill={`url(#scarabJade-${uid})`} stroke="#fde047" strokeWidth="2.8" />
          <path d="M39 58 Q60 66 81 58" fill="none" stroke="#fde047" strokeWidth="2.5" />
          <line x1="60" y1="62" x2="60" y2="97" stroke="#fde047" strokeWidth="2.2" />
          {/* Head & emerald sheen */}
          <ellipse cx="60" cy="43" rx="14" ry="9" fill="#065f46" stroke="#fde047" strokeWidth="2" />
          <ellipse cx="52" cy="70" rx="4" ry="11" fill="#d1fae5" opacity="0.35" transform="rotate(-12 52 70)" />
        </svg>
      );

    case 6: // GOLDEN IDOL (WILD)
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg slot-svg-wild ${className}`}>
          <defs>
            <linearGradient id={`wildGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="35%" stopColor="#facc15" />
              <stop offset="70%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <radialGradient id={`wildAura-${uid}`} cx="50%" cy="45%" r="52%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="54" r="52" fill={`url(#wildAura-${uid})`} />
          {/* Feathered sun headdress */}
          {[-48, -32, -16, 0, 16, 32, 48].map((deg) => (
            <path
              key={deg}
              d="M55 44 L60 9 L65 44 Z"
              fill={deg % 32 === 0 ? "#facc15" : "#10b981"}
              stroke="#78350f"
              strokeWidth="1.2"
              transform={`rotate(${deg} 60 56)`}
            />
          ))}
          {/* Aztec golden deity mask */}
          <path
            d="M32 38 Q60 24 88 38 L84 82 Q60 96 36 82 Z"
            fill={`url(#wildGold-${uid})`}
            stroke="#fef9c3"
            strokeWidth="2.5"
          />
          {/* Carved forehead crest */}
          <polygon points="60,30 68,42 60,48 52,42" fill="#2dd4bf" stroke="#fef08a" strokeWidth="1.5" />
          {/* Glowing emerald idol eyes */}
          <polygon points="39,52 54,50 51,60 41,58" fill="#064e3b" stroke="#fef08a" strokeWidth="1.5" />
          <polygon points="81,52 66,50 69,60 79,58" fill="#064e3b" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="47" cy="55" r="3" fill="#34d399" />
          <circle cx="73" cy="55" r="3" fill="#34d399" />
          {/* Sculpted nose & ceremonial grin */}
          <polygon points="60,52 65,67 55,67" fill="#b45309" />
          <rect x="45" y="72" width="30" height="8" rx="3" fill="#451a03" stroke="#fef08a" strokeWidth="1.4" />
          <path d="M52 72 V80 M60 72 V80 M68 72 V80" stroke="#fef08a" strokeWidth="1.5" />
          {/* WILD nameplate */}
          <rect x="16" y="88" width="88" height="24" rx="7" fill="#451a03" stroke="#fde047" strokeWidth="2.5" />
          <text
            x="60"
            y="105"
            textAnchor="middle"
            fill="#fef08a"
            fontFamily="Cinzel, serif"
            fontWeight="900"
            fontSize="16"
            letterSpacing="2.5"
          >
            WILD
          </text>
        </svg>
      );

    case 7: // LOST TEMPLE (SCATTER)
    default:
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} className={`slot-svg slot-svg-scatter ${className}`}>
          <defs>
            <radialGradient id={`scatPortal-${uid}`} cx="50%" cy="42%" r="54%">
              <stop offset="0%" stopColor="#5eead4" stopOpacity="0.9" />
              <stop offset="45%" stopColor="#0d9488" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#042f2e" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`templeGold-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
          </defs>
          {/* Mystical emerald halo */}
          <circle cx="60" cy="52" r="50" fill={`url(#scatPortal-${uid})`} />
          <circle cx="60" cy="40" r="22" fill="#fef08a" opacity="0.25" />
          {/* Stepped Mayan pyramid */}
          <rect x="44" y="25" width="32" height="14" rx="2" fill={`url(#templeGold-${uid})`} stroke="#fef08a" strokeWidth="1.6" />
          <rect x="54" y="29" width="12" height="10" fill="#2dd4bf" />
          <rect x="34" y="39" width="52" height="14" rx="2" fill={`url(#templeGold-${uid})`} stroke="#fef08a" strokeWidth="1.6" />
          <rect x="24" y="53" width="72" height="15" rx="2" fill={`url(#templeGold-${uid})`} stroke="#fef08a" strokeWidth="1.6" />
          <rect x="14" y="68" width="92" height="18" rx="2" fill={`url(#templeGold-${uid})`} stroke="#fef08a" strokeWidth="1.8" />
          {/* Grand central staircase */}
          <polygon points="52,39 68,39 74,86 46,86" fill="#78350f" stroke="#fde047" strokeWidth="1.5" />
          {[47, 55, 63, 71, 79].map((y) => (
            <line key={y} x1="49" y1={y} x2="71" y2={y} stroke="#fde047" strokeWidth="1.5" opacity="0.8" />
          ))}
          {/* SCATTER nameplate */}
          <rect x="10" y="88" width="100" height="24" rx="7" fill="#042f2e" stroke="#2dd4bf" strokeWidth="2.5" />
          <text
            x="60"
            y="105"
            textAnchor="middle"
            fill="#99f6e4"
            fontFamily="Cinzel, serif"
            fontWeight="900"
            fontSize="13.5"
            letterSpacing="1.8"
          >
            SCATTER
          </text>
        </svg>
      );
  }
}
