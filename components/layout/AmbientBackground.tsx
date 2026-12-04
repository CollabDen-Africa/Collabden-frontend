/**
 * The blurred blue glow behind the app. Only the Default (glass) theme shows it; Dark and Light hide it via
 * globals.css (:root[data-theme="dark|light"] .ambient-bg { display: none }).
 * Shared by the dashboard layout and the standalone layout so there is one copy to maintain.
 */
export default function AmbientBackground() {
  return (
    <div className="ambient-bg fixed inset-0 pointer-events-none z-0" aria-hidden="true">
      <div className="absolute w-[868px] h-[868px] left-[278px] top-[-156px] bg-primary-blue/70 rounded-full blur-[242.3px] opacity-90" />
      <div className="absolute w-[868px] h-[868px] left-[652px] top-[896px] bg-primary-blue rounded-full blur-[242.3px] opacity-90" />
      <div className="absolute w-[668px] h-[68px] left-[-434px] top-[609px] bg-primary-blue rounded-full blur-[242.3px] opacity-80" />
      <div className="absolute w-[1968px] h-[1868px] left-[756px] top-[843px] bg-primary-blue/70 rounded-full blur-[242.3px] opacity-80" />
      <div className="absolute inset-0 bg-accent-soft-blue/20" />
    </div>
  );
}
