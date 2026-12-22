/* Fond d'éclats sombres avec arêtes lumineuses (SVG, aucune image à charger) */
export default function Shards() {
  return (
    <svg
      className="au-shards"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="sh1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#202026" />
          <stop offset="1" stopColor="#08080a" />
        </linearGradient>
        <linearGradient id="sh2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c2c33" />
          <stop offset="1" stopColor="#0d0d10" />
        </linearGradient>
        <linearGradient id="sh3" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#131316" />
          <stop offset="1" stopColor="#292930" />
        </linearGradient>
      </defs>

      <g stroke="rgba(255,255,255,.16)" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M0,0 L420,0 L300,260 L0,180 Z" fill="url(#sh1)" />
        <path d="M420,0 L860,0 L720,310 L300,260 Z" fill="url(#sh2)" />
        <path d="M860,0 L1300,0 L1180,230 L720,310 Z" fill="url(#sh3)" />
        <path d="M1300,0 L1600,0 L1600,300 L1180,230 Z" fill="url(#sh1)" />
        <path d="M0,180 L300,260 L240,560 L0,520 Z" fill="url(#sh3)" />
        <path d="M300,260 L720,310 L640,640 L240,560 Z" fill="url(#sh1)" />
        <path d="M720,310 L1180,230 L1120,600 L640,640 Z" fill="url(#sh2)" />
        <path d="M1180,230 L1600,300 L1600,640 L1120,600 Z" fill="url(#sh3)" />
        <path d="M0,520 L240,560 L180,900 L0,900 Z" fill="url(#sh2)" />
        <path d="M240,560 L640,640 L560,900 L180,900 Z" fill="url(#sh3)" />
        <path d="M640,640 L1120,600 L1060,900 L560,900 Z" fill="url(#sh1)" />
        <path d="M1120,600 L1600,640 L1600,900 L1060,900 Z" fill="url(#sh2)" />
      </g>

      {/* Arêtes brillantes */}
      <g stroke="#fff" strokeLinecap="round" fill="none">
        <path d="M0,36 L250,222" strokeWidth="2" opacity=".55" />
        <path d="M430,6 L318,244" strokeWidth="1.6" opacity=".4" />
        <path d="M1310,8 L1196,226" strokeWidth="1.6" opacity=".35" />
        <path d="M1600,310 L1410,270" strokeWidth="2.4" opacity=".6" />
        <path d="M200,880 L262,590" strokeWidth="1.6" opacity=".3" />
        <path d="M1090,880 L1130,620" strokeWidth="1.4" opacity=".28" />
      </g>
    </svg>
  );
}