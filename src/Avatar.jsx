import { useState } from 'react';

// Team member -> avatar file in src/assets/avatars/ (160px copies of the originals in
// References/Avatars: My_Avatar, Claude, Gemini, Figma_Make). Add a file here to give a
// teammate a picture; anyone without one gets an initials circle.
const AVATAR_FILES = {
  'Julia': 'julia.jpg',
  'Claude Code': 'claude-code.jpg',
  'Gemini': 'gemini.jpg',
  'Figma Make': 'figma-make.jpg',
};

// Vite bundles whatever exists. A missing file just yields no entry, so the fallback shows.
const AVATAR_MODULES = import.meta.glob('./assets/avatars/*.jpg', {
  eager: true,
  import: 'default',
});

function avatarSrc(name) {
  const file = AVATAR_FILES[name];
  return file ? AVATAR_MODULES[`./assets/avatars/${file}`] ?? null : null;
}

export function initials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// Full class strings so Tailwind can see them.
const AVATAR_SIZES = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-9 w-9 text-xs',
};

/** Round avatar. Falls back to on-palette initials if there is no image or it fails to load. */
export function Avatar({ name, size = 'md' }) {
  const src = avatarSrc(name);
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && failedSrc !== src;

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-due-neutral font-mono font-medium text-text-primary ring-1 ring-black/5 ${AVATAR_SIZES[size]}`}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          draggable={false}
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
