import type { RunnerSkin } from '../game/types';

export function PixelHeartIcon({
  filled,
  className = 'w-5 h-5',
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 11 10"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        d="M1 1h3v1h1v1h1V2h1V1h3v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1z"
        fill="#241412"
      />
      {filled ? (
        <>
          <path
            d="M2 2h2v1h1v1h1V3h1V2h2v1h1v2H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V3h1V2z"
            fill="#e63946"
          />
          <rect x="2" y="3" width="2" height="1" fill="#ffa8a8" />
        </>
      ) : (
        <path
          d="M2 2h2v1h1v1h1V3h1V2h2v1h1v2H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V3h1V2z"
          fill="#4a3130"
        />
      )}
    </svg>
  );
}

export function PixelCoinIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="2" y="0" width="6" height="10" fill="#241412" />
      <rect x="0" y="2" width="10" height="6" fill="#241412" />
      <rect x="1" y="1" width="8" height="8" fill="#241412" />
      <rect x="2" y="1" width="6" height="8" fill="#f59f00" />
      <rect x="1" y="2" width="8" height="6" fill="#f59f00" />
      <rect x="2" y="2" width="6" height="6" fill="#ffe066" />
      <rect x="3" y="2" width="1" height="4" fill="#fff9db" />
    </svg>
  );
}

export function PixelShieldIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="3" y="0" width="4" height="10" fill="#241412" />
      <rect x="1" y="2" width="8" height="6" fill="#241412" />
      <rect x="3" y="1" width="4" height="8" fill="#f59f00" />
      <rect x="2" y="2" width="6" height="6" fill="#ffe066" />
      <rect x="3" y="3" width="2" height="3" fill="#fff9db" />
    </svg>
  );
}

export function PixelMagnetIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="10" height="10" fill="#241412" />
      <rect x="1" y="1" width="8" height="8" fill="#d9483b" />
      <rect x="3" y="1" width="4" height="5" fill="#1b263b" />
      <rect x="1" y="1" width="2" height="2" fill="#dee2e6" />
      <rect x="7" y="1" width="2" height="2" fill="#dee2e6" />
    </svg>
  );
}

export function PixelBoltIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10 12"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M5 0h4L6 5h3L3 12l1-5H1L5 0z" fill="#241412" />
      <path d="M5 1h2.5L5.2 5.5H8L4.2 10l.6-4H2.3L5 1z" fill="currentColor" />
    </svg>
  );
}

export function PixelSandShieldIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="2" y="1" width="8" height="7" fill="#140c14" />
      <rect x="3" y="8" width="6" height="2" fill="#140c14" />
      <rect x="5" y="10" width="2" height="1" fill="#140c14" />
      <rect x="3" y="2" width="6" height="5" fill="#d9944e" />
      <rect x="4" y="7" width="4" height="2" fill="#b86c32" />
      <rect x="5" y="9" width="2" height="1" fill="#8c4a20" />
      <rect x="4" y="3" width="4" height="3" fill="#ffe29a" />
      <rect x="5" y="3" width="2" height="2" fill="#5de6ff" />
      <rect x="5" y="3" width="1" height="1" fill="#e6fbff" />
    </svg>
  );
}

export function PixelDustDevilIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`${className} shrink-0`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="10" height="2" fill="#140c14" />
      <rect x="2" y="3" width="8" height="2" fill="#140c14" />
      <rect x="3" y="5" width="7" height="2" fill="#140c14" />
      <rect x="4" y="7" width="5" height="2" fill="#140c14" />
      <rect x="5" y="9" width="3" height="2" fill="#140c14" />
      <rect x="2" y="1" width="8" height="1" fill="#ffe6a3" />
      <rect x="3" y="2" width="7" height="1" fill="#d9944e" />
      <rect x="3" y="4" width="6" height="1" fill="#fff3cc" />
      <rect x="4" y="6" width="5" height="1" fill="#c97d3c" />
      <rect x="5" y="8" width="3" height="1" fill="#ffe6a3" />
      <rect x="6" y="10" width="1" height="1" fill="#d9944e" />
    </svg>
  );
}

export function PixelRunnerBadge({ skin }: { skin: RunnerSkin }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-8 h-8 shrink-0"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Hood */}
      <rect x="4" y="1" width="8" height="7" fill="#140c14" />
      <rect x="2" y="3" width="3" height="2" fill="#140c14" />
      <rect x="3" y="3" width="2" height="1" fill={skin.cloakMain} />
      <rect x="5" y="2" width="6" height="5" fill={skin.cloakMain} />
      <rect x="5" y="2" width="5" height="2" fill={skin.cloakLight} />
      <rect x="7" y="3" width="4" height="4" fill="#150d17" />
      <rect x="8" y="4" width="2" height="1" fill={skin.eyeGlow} />
      {/* Scarf */}
      <rect x="1" y="7" width="11" height="3" fill="#140c14" />
      <rect x="2" y="8" width="9" height="1" fill={skin.scarfMain} />
      <rect x="0" y="9" width="4" height="2" fill={skin.scarfDark} />
      {/* Poncho */}
      <rect x="4" y="9" width="8" height="5" fill="#140c14" />
      <rect x="5" y="10" width="6" height="3" fill={skin.cloakMain} />
      <rect x="6" y="10" width="3" height="1" fill={skin.cloakTrim} />
      <rect x="5" y="12" width="6" height="1" fill={skin.cloakTrim} />
      {/* Boots */}
      <rect x="5" y="14" width="2" height="2" fill={skin.boots} />
      <rect x="9" y="14" width="2" height="2" fill={skin.boots} />
    </svg>
  );
}
