import React from 'react';
import type { ModuleId } from '@calculus-studio/curriculum';

interface MiniPreviewProps {
  moduleId: ModuleId;
  accent: string;
}

/**
 * Crisp animated SVG live mini-previews for each module card on the dashboard.
 */
export const MiniPreview: React.FC<MiniPreviewProps> = ({ moduleId, accent }) => {
  switch (moduleId) {
    case 'motion':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <path
            d="M 8 58 Q 50 14, 108 38 T 212 20"
            fill="none"
            stroke={accent}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M 8 66 L 212 66"
            stroke="currentColor"
            className="text-slate-600/40"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <circle cx="108" cy="38" r="5" fill={accent}>
            <animate attributeName="cx" values="20;196;20" dur="5s" repeatCount="indefinite" />
            <animate attributeName="cy" values="49;24;49" dur="5s" repeatCount="indefinite" />
          </circle>
          <rect x="92" y="56" width="22" height="9" rx="3" fill="#10b981">
            <animate attributeName="x" values="18;180;18" dur="5s" repeatCount="indefinite" />
          </rect>
        </svg>
      );
    case 'cooling':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <line x1="12" y1="62" x2="210" y2="62" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="4 4" />
          <path
            d="M 16 14 C 55 46, 115 56, 208 60"
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="28" y="34" width="28" height="24" rx="5" fill={accent} opacity="0.25" />
          <path d="M 38 30 Q 34 22 40 16" fill="none" stroke="#94a3b8" strokeWidth="1.8">
            <animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.2s" repeatCount="indefinite" />
          </path>
          <path d="M 48 30 Q 52 21 46 14" fill="none" stroke="#94a3b8" strokeWidth="1.8">
            <animate attributeName="opacity" values="0.8;0.2;0.8" dur="2.2s" repeatCount="indefinite" />
          </path>
        </svg>
      );
    case 'solubility':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <line x1="12" y1="16" x2="208" y2="16" stroke="#10b981" strokeWidth="1.2" strokeDasharray="4 4" />
          <path
            d="M 14 62 C 45 28, 110 20, 208 18"
            fill="none"
            stroke={accent}
            strokeWidth="3"
            strokeLinecap="round"
          />
          {[32, 60, 88, 120, 152, 182].map((cx, i) => (
            <circle key={cx} cx={cx} cy={38 + (i % 3) * 9} r="2.6" fill="#67e8f9" opacity="0.85">
              <animate
                attributeName="cy"
                values={`${36 + (i % 3) * 8};${48 - (i % 2) * 10};${36 + (i % 3) * 8}`}
                dur={`${2 + i * 0.35}s`}
                repeatCount="indefinite"
              />
            </circle>
          ))}
        </svg>
      );
    case 'tank':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          {[18, 42, 66, 90, 114, 138, 162, 186].map((x, i) => {
            const h = [18, 30, 42, 48, 38, 22, 12, 24][i];
            return (
              <rect
                key={x}
                x={x}
                y={64 - h}
                width="20"
                height={h}
                fill={accent}
                opacity="0.28"
                stroke={accent}
                strokeWidth="1.1"
              />
            );
          })}
          <path
            d="M 12 50 Q 65 4, 125 32 T 212 36"
            fill="none"
            stroke={accent}
            strokeWidth="2.8"
          />
        </svg>
      );
    case 'pendulum':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <path
            d="M 10 38 Q 30 10, 50 38 T 90 38 T 130 38 T 170 38 T 210 38"
            fill="none"
            stroke={accent}
            strokeWidth="2.6"
          />
          <ellipse
            cx="110"
            cy="38"
            rx="46"
            ry="24"
            fill="none"
            stroke="#10b981"
            strokeWidth="1.8"
            opacity="0.7"
          />
          <circle cx="156" cy="38" r="4.5" fill="#f43f5e">
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 110 38"
              to="360 110 38"
              dur="4s"
              repeatCount="indefinite"
            />
          </circle>
        </svg>
      );
    case 'population':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <line x1="12" y1="15" x2="208" y2="15" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 4" />
          <path
            d="M 12 64 C 75 64, 92 17, 150 16 L 208 15"
            fill="none"
            stroke={accent}
            strokeWidth="3"
          />
          <circle cx="104" cy="40" r="4.5" fill="#f59e0b" stroke="#fff" strokeWidth="1.2" />
          <path
            d="M 35 64 Q 104 26, 175 64"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
        </svg>
      );
    case 'revolution':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <line x1="18" y1="38" x2="202" y2="38" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="5 4" />
          {[55, 85, 115, 145, 172].map((cx, i) => (
            <ellipse
              key={cx}
              cx={cx}
              cy="38"
              rx="10"
              ry={[18, 26, 20, 25, 14][i]}
              fill={accent}
              opacity="0.18"
              stroke={accent}
              strokeWidth="1.5"
            />
          ))}
          <path
            d="M 42 26 Q 85 6, 115 20 T 182 26"
            fill="none"
            stroke="#fef08a"
            strokeWidth="2.2"
          />
        </svg>
      );
    case 'mountain':
      return (
        <svg viewBox="0 0 220 76" className="h-full w-full">
          <path
            d="M 16 62 L 62 24 L 98 44 L 146 12 L 204 62 Z"
            fill={accent}
            opacity="0.16"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M 146 14 Q 130 34, 98 46"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="146" cy="14" r="4" fill="#f43f5e">
            <animate attributeName="cx" values="146;98;146" dur="4s" repeatCount="indefinite" />
            <animate attributeName="cy" values="14;46;14" dur="4s" repeatCount="indefinite" />
          </circle>
        </svg>
      );
  }
};
