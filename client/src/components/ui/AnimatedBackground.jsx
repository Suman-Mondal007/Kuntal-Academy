import { useReducedMotion } from 'framer-motion';

export default function AnimatedBackground() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Top-left soft sky blob */}
      <div
        className={`absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-sky-300/35 blur-[95px] ${
          prefersReducedMotion ? '' : 'animate-blob-slow'
        }`}
      />
      {/* Top-right soft primary blue blob */}
      <div
        className={`absolute top-20 -right-28 h-[460px] w-[460px] rounded-full bg-blue-400/25 blur-[110px] ${
          prefersReducedMotion ? '' : 'animate-blob-slower'
        }`}
      />
      {/* Bottom-center gentle indigo/sky glow */}
      <div
        className={`absolute -bottom-40 left-1/3 h-[440px] w-[440px] rounded-full bg-indigo-300/25 blur-[115px] ${
          prefersReducedMotion ? '' : 'animate-blob-slow'
        }`}
      />
      {/* Subtle grain texture */}
      <div className="bg-grain-overlay absolute inset-0" />
    </div>
  );
}
