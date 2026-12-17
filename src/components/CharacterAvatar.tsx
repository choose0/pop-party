import { CHARACTER_CHOICES } from '../../shared/games';

interface CharacterAvatarProps {
  avatar: string;
  color?: string;
  size?: number;
}

const INK = '#1A1A2E';

function renderCharacterSvg(id: string) {
  switch (id) {
    case 'fox':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Ears */}
          <polygon points="10,28 14,8 28,20" fill="#FF6B4A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="54,28 50,8 36,20" fill="#FF6B4A" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="14,24 16,13 24,20" fill="#FFE4E6" />
          <polygon points="50,24 48,13 40,20" fill="#FFE4E6" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="22" ry="18" fill="#FF6B4A" stroke={INK} strokeWidth="3" />
          {/* Cheeks white fur */}
          <path d="M11 38 Q22 34 32 48 Q42 34 53 38 Q48 53 32 54 Q16 53 11 38 Z" fill="#FFFDF7" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Eyes */}
          <circle cx="23" cy="32" r="3.4" fill={INK} />
          <circle cx="41" cy="32" r="3.4" fill={INK} />
          <circle cx="24" cy="30.8" r="1.2" fill="#FFF" />
          <circle cx="42" cy="30.8" r="1.2" fill="#FFF" />
          {/* Blush */}
          <ellipse cx="17" cy="38" rx="3.2" ry="2" fill="#FF8FA3" />
          <ellipse cx="47" cy="38" rx="3.2" ry="2" fill="#FF8FA3" />
          {/* Nose */}
          <ellipse cx="32" cy="40" rx="3.5" ry="2.5" fill={INK} />
        </svg>
      );

    case 'frog':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Eye bumps */}
          <circle cx="21" cy="20" r="9" fill="#4ADE80" stroke={INK} strokeWidth="3" />
          <circle cx="43" cy="20" r="9" fill="#4ADE80" stroke={INK} strokeWidth="3" />
          {/* Head */}
          <ellipse cx="32" cy="38" rx="22" ry="17" fill="#4ADE80" stroke={INK} strokeWidth="3" />
          {/* Belly/chin */}
          <ellipse cx="32" cy="45" rx="15" ry="8" fill="#DCFCE7" />
          {/* Eyes */}
          <circle cx="21" cy="20" r="5" fill="#FFF" stroke={INK} strokeWidth="2.2" />
          <circle cx="43" cy="20" r="5" fill="#FFF" stroke={INK} strokeWidth="2.2" />
          <circle cx="22" cy="20" r="2.5" fill={INK} />
          <circle cx="44" cy="20" r="2.5" fill={INK} />
          {/* Blush */}
          <ellipse cx="16" cy="37" rx="3.6" ry="2.2" fill="#FB7185" opacity="0.7" />
          <ellipse cx="48" cy="37" rx="3.6" ry="2.2" fill="#FB7185" opacity="0.7" />
          {/* Big Smile */}
          <path d="M22 39 Q32 47 42 39" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'chick':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Tuft */}
          <path d="M28 14 Q32 5 36 14 Q41 8 40 16" fill="#FACC15" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Body/Head */}
          <circle cx="32" cy="36" r="21" fill="#FACC15" stroke={INK} strokeWidth="3" />
          {/* Eyes */}
          <circle cx="23" cy="32" r="3.4" fill={INK} />
          <circle cx="41" cy="32" r="3.4" fill={INK} />
          <circle cx="24" cy="30.8" r="1.2" fill="#FFF" />
          <circle cx="42" cy="30.8" r="1.2" fill="#FFF" />
          {/* Blush */}
          <ellipse cx="16" cy="38" rx="3.5" ry="2.2" fill="#FB7185" opacity="0.75" />
          <ellipse cx="48" cy="38" rx="3.5" ry="2.2" fill="#FB7185" opacity="0.75" />
          {/* Beak */}
          <polygon points="27,36 37,36 32,44" fill="#FB923C" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Ears */}
          <polygon points="12,28 14,10 27,20" fill="#FB923C" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="52,28 50,10 37,20" fill="#FB923C" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="15,24 16,14 24,20" fill="#FED7AA" />
          <polygon points="49,24 48,14 40,20" fill="#FED7AA" />
          {/* Head */}
          <ellipse cx="32" cy="37" rx="21" ry="18" fill="#FB923C" stroke={INK} strokeWidth="3" />
          {/* Forehead stripes */}
          <line x1="32" y1="20" x2="32" y2="26" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="26" y1="21" x2="27" y2="26" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="21" x2="37" y2="26" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="23" cy="34" r="3.4" fill={INK} />
          <circle cx="41" cy="34" r="3.4" fill={INK} />
          <circle cx="24" cy="32.8" r="1.2" fill="#FFF" />
          <circle cx="42" cy="32.8" r="1.2" fill="#FFF" />
          {/* Mouth + whiskers */}
          <path d="M27 41 Q30 44 32 40 Q34 44 37 41" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="9" y1="35" x2="17" y2="37" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="9" y1="41" x2="17" y2="40" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="55" y1="35" x2="47" y2="37" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="55" y1="41" x2="47" y2="40" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'bunny':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Long Ears */}
          <ellipse cx="22" cy="18" rx="6" ry="13" transform="rotate(-10 22 18)" fill="#F9A8D4" stroke={INK} strokeWidth="3" />
          <ellipse cx="42" cy="18" rx="6" ry="13" transform="rotate(10 42 18)" fill="#F9A8D4" stroke={INK} strokeWidth="3" />
          <ellipse cx="22" cy="18" rx="2.8" ry="8" transform="rotate(-10 22 18)" fill="#FCE7F3" />
          <ellipse cx="42" cy="18" rx="2.8" ry="8" transform="rotate(10 42 18)" fill="#FCE7F3" />
          {/* Head */}
          <ellipse cx="32" cy="40" rx="20" ry="16" fill="#F9A8D4" stroke={INK} strokeWidth="3" />
          {/* Eyes */}
          <circle cx="24" cy="37" r="3.2" fill={INK} />
          <circle cx="40" cy="37" r="3.2" fill={INK} />
          <circle cx="25" cy="35.8" r="1.1" fill="#FFF" />
          <circle cx="41" cy="35.8" r="1.1" fill="#FFF" />
          {/* Blush */}
          <ellipse cx="18" cy="42" rx="3.4" ry="2" fill="#FB7185" opacity="0.7" />
          <ellipse cx="46" cy="42" rx="3.4" ry="2" fill="#FB7185" opacity="0.7" />
          {/* Nose & Smile */}
          <polygon points="30,40 34,40 32,43" fill="#FF4D6D" />
          <path d="M28 45 Q32 48 36 45" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'bear':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Round Ears */}
          <circle cx="16" cy="20" r="8" fill="#38BDF8" stroke={INK} strokeWidth="3" />
          <circle cx="48" cy="20" r="8" fill="#38BDF8" stroke={INK} strokeWidth="3" />
          <circle cx="16" cy="20" r="4" fill="#BAE6FD" />
          <circle cx="48" cy="20" r="4" fill="#BAE6FD" />
          {/* Head */}
          <ellipse cx="32" cy="37" rx="21" ry="18" fill="#38BDF8" stroke={INK} strokeWidth="3" />
          {/* Snout */}
          <ellipse cx="32" cy="41" rx="9" ry="7" fill="#E0F2FE" stroke={INK} strokeWidth="2.4" />
          {/* Eyes */}
          <circle cx="22" cy="32" r="3.2" fill={INK} />
          <circle cx="42" cy="32" r="3.2" fill={INK} />
          <circle cx="23" cy="30.8" r="1.1" fill="#FFF" />
          <circle cx="43" cy="30.8" r="1.1" fill="#FFF" />
          {/* Nose & Smile */}
          <ellipse cx="32" cy="39" rx="3.2" ry="2.2" fill={INK} />
          <path d="M28 44 Q32 47 36 44" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'octo':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Tentacles */}
          <path d="M14 44 Q12 54 18 54 Q23 54 24 46 Q28 55 32 55 Q36 55 40 46 Q41 54 46 54 Q52 54 50 44" fill="#A78BFA" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {/* Dome Head */}
          <circle cx="32" cy="31" r="19" fill="#A78BFA" stroke={INK} strokeWidth="3" />
          {/* Eyes */}
          <circle cx="24" cy="30" r="3.5" fill={INK} />
          <circle cx="40" cy="30" r="3.5" fill={INK} />
          <circle cx="25" cy="28.8" r="1.2" fill="#FFF" />
          <circle cx="41" cy="28.8" r="1.2" fill="#FFF" />
          {/* Blush */}
          <ellipse cx="18" cy="35" rx="3.2" ry="2" fill="#F472B6" />
          <ellipse cx="46" cy="35" rx="3.2" ry="2" fill="#F472B6" />
          {/* O Mouth */}
          <circle cx="32" cy="37" r="3.2" fill="#FF4D6D" stroke={INK} strokeWidth="2.2" />
        </svg>
      );

    case 'dino':
      return (
        <svg viewBox="0 0 64 64" width="100%" height="100%">
          {/* Top spikes */}
          <polygon points="24,14 29,6 34,14" fill="#FACC15" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="35,15 41,8 44,17" fill="#FACC15" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="21" ry="18" fill="#2DD4BF" stroke={INK} strokeWidth="3" />
          {/* Belly/chin */}
          <ellipse cx="32" cy="45" rx="14" ry="7" fill="#CCFBF1" />
          {/* Eyes */}
          <circle cx="23" cy="31" r="3.4" fill={INK} />
          <circle cx="41" cy="31" r="3.4" fill={INK} />
          <circle cx="24" cy="29.8" r="1.2" fill="#FFF" />
          <circle cx="42" cy="29.8" r="1.2" fill="#FFF" />
          {/* Happy grin with cute tooth */}
          <path d="M22 39 Q32 46 42 39" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="35,41 39,40 38,44" fill="#FFF" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );

    default:
      return null;
  }
}

export function CharacterAvatar({
  avatar,
  color,
  size = 36,
}: CharacterAvatarProps) {
  const matched = CHARACTER_CHOICES.find((c) => c.id === avatar);
  const bgColor = color ?? matched?.color ?? '#FEF08A';
  const svg = renderCharacterSvg(avatar);

  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: svg ? `${bgColor}33` : bgColor,
        border: '2.5px solid #1A1A2E',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        padding: svg ? Math.max(2, Math.round(size * 0.06)) : 0,
        fontSize: Math.round(size * 0.55),
      }}
    >
      {svg ?? avatar}
    </span>
  );
}
