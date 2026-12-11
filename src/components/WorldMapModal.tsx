import React, { useMemo, useState } from 'react';
import { Compass, Home, MapPin, Navigation, X } from 'lucide-react';
import { KBT_STATIONS } from '../data/kbtStations';
import { SceneId } from '../types/game';
import { DEFAULT_FARM_NAME, DEFAULT_PLAYER_NAME } from '../utils/playerIdentity';

interface WorldMapModalProps {
  currentScene: SceneId;
  playerName?: string;
  farmName?: string;
  onClose: () => void;
}

interface AreaNodeMeta {
  id: SceneId;
  shortTitle: string;
  fullTitle: string;
  elevationLevel: number;
  elevationText: string;
  subtitle: string;
  connections: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  textColor: string;
}

const MAP_AREAS: AreaNodeMeta[] = [
  {
    id: 'AREA_1D',
    shortTitle: 'Area 1B',
    fullTitle: 'Area 1B · Hamparan Hijau',
    elevationLevel: 2,
    elevationText: 'Tingkat +2 (Sejajar Area 1A, di atas AREA 4B)',
    subtitle: 'Hamparan padang rumput luas (diperluas 1,5×) sejajar ketinggian Area 1A yang dilintasi aliran sungai dari air terjun Lab PT TMD menuju barat ke AREA 4B.',
    connections: 'Selatan → Area 1A',
    x: 244,
    y: 44,
    w: 168,
    h: 84,
    fill: '#1E3A2F',
    stroke: '#4ADE80',
    textColor: '#DCFCE7',
  },
  {
    id: 'LAB',
    shortTitle: 'Area 1C · Lab PT TMD',
    fullTitle: 'Area 1C · Kebun Kalabas & Lab PT TMD',
    elevationLevel: 4,
    elevationText: 'Tingkat +4 (Area Paling Tinggi)',
    subtitle: 'Kompleks laboratorium puncak tertinggi dengan mata air & air terjun di sisi kiri kompleks yang mengalir deras ke barat menuju Area 1B.',
    connections: 'Selatan (Tangga Turun) → Area 1D',
    x: 428,
    y: 44,
    w: 100,
    h: 84,
    fill: '#1E293B',
    stroke: '#CBD5E1',
    textColor: '#F1F5F9',
  },
  {
    id: 'AREA_3A_WEST',
    shortTitle: 'AREA 4B\n(Lembah Barat)',
    fullTitle: 'AREA 4B · Lembah Barat',
    elevationLevel: 1,
    elevationText: 'Tingkat +1 (Di atas 4A, di bawah 1A & 1B)',
    subtitle: 'Lembah hijau memanjang dengan kompleks peternakan Ternak Seno (Kambing Jawa, Domba, Sapi Lokal), padang rumput liar lebat di bagian tengah, jembatan sungai, serta jalan ke AREA 4A & Area 1A.',
    connections: 'Timur (Tangga Naik) → Area 1A · Selatan (Tangga Turun) → AREA 4A',
    x: 144,
    y: 44,
    w: 84,
    h: 184,
    fill: '#1D3B2A',
    stroke: '#34D399',
    textColor: '#D1FAE5',
  },
  {
    id: 'AREA_1A',
    shortTitle: 'Area 1A · Alun-Alun',
    fullTitle: 'Area 1A · Alun-Alun Desa',
    elevationLevel: 2,
    elevationText: 'Tingkat +2 (Di atas Area 0 & 4B, di bawah 1D)',
    subtitle: 'Alun-alun luas (diperluas 1,5×) dengan Rumah Kosong 01 di sisi barat, Balai Desa, Swalayan Desa, KBT2 & Vending Machine TMD, serta Arcade AVG; menerima aliran sungai dari Area 1D menuju Area 2A dan terowongan irigasi ke Area 0.',
    connections: 'Utara → Area 1B · Barat (Tangga Turun) → AREA 4B · Timur (Tangga Naik) → Area 1D · Selatan (Tangga Turun) → Area 0',
    x: 244,
    y: 144,
    w: 168,
    h: 84,
    fill: '#23422E',
    stroke: '#FBBF24',
    textColor: '#FEF3C7',
  },
  {
    id: 'ORCHARD',
    shortTitle: 'Area 1D\nKebun PT TMD',
    fullTitle: 'Area 1D · Kebun PT TMD',
    elevationLevel: 3,
    elevationText: 'Tingkat +3 (Di atas Area 1A, di bawah Area 1C)',
    subtitle: 'Dataran tinggi kebun vulkanis luas (diperluas 1,5×) dengan sungai memanjang dari tepi kanan menembus ke barat menuju Area 1A serta jembatan jalan ke Lab PT TMD.',
    connections: 'Barat (Tangga Turun) → Area 1A · Utara (Tangga Naik) → Area 1C (Lab)',
    x: 428,
    y: 144,
    w: 100,
    h: 84,
    fill: '#3B2820',
    stroke: '#F59E0B',
    textColor: '#FFEDD5',
  },
  {
    id: 'PEAK',
    shortTitle: 'AREA 4A\nLembah Misteri',
    fullTitle: 'AREA 4A · Lembah Misteri',
    elevationLevel: 0,
    elevationText: 'Tingkat 0 mdpl (Cekungan Lembah Paling Rendah)',
    subtitle: 'Cekungan lembah terdalam yang dibelah aliran sungai lurus ke selatan menembus ngarai tebing batu menuju muara AREA 3A.',
    connections: 'Utara (Tangga Naik) → AREA 4B (Lembah Barat)',
    x: 144,
    y: 244,
    w: 84,
    h: 84,
    fill: '#27303F',
    stroke: '#60A5FA',
    textColor: '#DBEAFE',
  },
  {
    id: 'FARM',
    shortTitle: 'Area 0\nKebun & Rumah',
    fullTitle: 'Area 0 · Kebun Kita & Rumah',
    elevationLevel: 1,
    elevationText: 'Tingkat +1 (Di atas 3A & 4A, di bawah 1A & 2A)',
    subtitle: 'Kebun utama yang diperluas 1,5× dengan saluran irigasi dari Area 1A & 2A menuju AREA 3A, serta lahan 12×5 petak milik Pak Wahyu di sisi bawah-kanan sungai (aktif musim Labuh & Penghujan).',
    connections: 'Utara (Tangga Naik) → Area 1A · Timur (Tangga Naik) → Area 2A · Selatan (Tangga Turun) → AREA 3A',
    x: 244,
    y: 244,
    w: 84,
    h: 84,
    fill: '#2D4A22',
    stroke: '#A3E635',
    textColor: '#ECFCCB',
  },
  {
    id: 'FOREST',
    shortTitle: 'Area 2A\nHutan & Sungai',
    fullTitle: 'Area 2A · Hutan & Sungai',
    elevationLevel: 2,
    elevationText: 'Tingkat +2 (Lebih tinggi dari Area 0, di bawah 2B)',
    subtitle: 'Hutan dataran tinggi yang dilalui sungai dari timur Area 1A serta pelataran selatan tempat Rumah Pak Wandi bersama kebun 6×6 Tembakau Lokal & Kopi Arabika.',
    connections: 'Barat (Tangga Turun) → Area 0 · Timur (Tangga Naik) → Area 2B',
    x: 344,
    y: 244,
    w: 84,
    h: 84,
    fill: '#143323',
    stroke: '#22C55E',
    textColor: '#DCFCE7',
  },
  {
    id: 'CLIFF',
    shortTitle: 'Area 2B\nTebing Batu',
    fullTitle: 'Area 2B · Tebing & Bukit Batu',
    elevationLevel: 3,
    elevationText: 'Tingkat +3 (Lebih tinggi dari Area 2A)',
    subtitle: 'Ngarai tebing batu tinggi (diperluas 1,5×) dengan dinding granit di sisi barat menghadap Area 2A, pelataran taman asri Rumah Blok Barat (kediaman Maharani CS & Riana GM) sebelum Halte KBT1, dan celah selatan menuju Area 3B.',
    connections: 'Barat (Tangga Turun) → Area 2A · Selatan (Bukit Terbelah) → Area 3B',
    x: 444,
    y: 244,
    w: 84,
    h: 84,
    fill: '#2B3442',
    stroke: '#94A3B8',
    textColor: '#E2E8F0',
  },
  {
    id: 'AREA_3A',
    shortTitle: 'AREA 3A · Pantai & Tambak',
    fullTitle: 'AREA 3A · Pantai & Eks Tambak',
    elevationLevel: 0,
    elevationText: 'Tingkat 0 mdpl (Pesisir Paling Rendah bersama AREA 4A)',
    subtitle: 'Area pesisir terendah tempat muara sungai barat menyatu dengan lautan, dilengkapi tiga kolam tambak dan rumah Tambak Mina Jaya milik Pak Wahyu di sisi kanan saluran sungai.',
    connections: 'Utara (Tangga Naik Tebing) → Area 0',
    x: 144,
    y: 344,
    w: 184,
    h: 84,
    fill: '#0E4E6E',
    stroke: '#38BDF8',
    textColor: '#E0F2FE',
  },
  {
    id: 'AREA_3B',
    shortTitle: 'AREA 3B · Tebing & Bukit Pasir',
    fullTitle: 'AREA 3B · Tebing Batu & Bukit Pasir',
    elevationLevel: 1,
    elevationText: 'Tingkat +1 (Di bawah Area 2B, sejajar ujung kanan Area 2B)',
    subtitle: 'Hamparan tebing batu utara-timur dan bukit pasir bergelombang dengan sedikit rerumputan, terhubung eksklusif ke Area 2B melalui celah bukit terbelah.',
    connections: 'Utara (Celah Bukit Terbelah) → Area 2B',
    x: 344,
    y: 344,
    w: 184,
    h: 84,
    fill: '#6B532B',
    stroke: '#FBBF24',
    textColor: '#FEF3C7',
  },
];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  currentScene,
  playerName = DEFAULT_PLAYER_NAME,
  farmName = DEFAULT_FARM_NAME,
  onClose,
}) => {
  const effectiveScene: SceneId =
    currentScene === 'HOUSE'
      ? 'FARM'
      : currentScene === 'ARCADE_ARENA'
      ? 'AREA_1A'
      : currentScene;
  const [selectedId, setSelectedId] = useState<SceneId>(effectiveScene);

  const areas = useMemo(
    () =>
      MAP_AREAS.map((area) =>
        area.id === 'FARM'
          ? {
              ...area,
              shortTitle: `Area 0\n${farmName}`,
              fullTitle: `Area 0 · ${farmName} & Rumah`,
            }
          : area
      ),
    [farmName]
  );

  const inspectedArea = areas.find((a) => a.id === selectedId) ?? areas[6];
  const inspectedKbt =
    inspectedArea.id !== 'HOUSE' &&
    inspectedArea.id !== 'ARCADE_ARENA'
      ? KBT_STATIONS[inspectedArea.id]
      : null;
  const currentAreaMeta = areas.find((a) => a.id === effectiveScene);

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-stone-900 border border-stone-700/90 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-stone-950/90 border-b border-stone-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-100 truncate">
                Peta Dunia · {farmName}
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-400 truncate flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>
                  Posisi {playerName}:{' '}
                  <strong className="text-emerald-300">
                    {currentScene === 'HOUSE' ? `Dalam Rumah (${farmName})` : currentAreaMeta?.fullTitle}
                  </strong>
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Tutup Peta (Esc / M)"
            className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Schematic Interactive Map */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 flex flex-col gap-3 bg-[#101815]">
          <div className="relative rounded-xl border border-stone-800 bg-[#0B1210] p-2 sm:p-3 shadow-inner">
            <svg
              viewBox="86 18 470 434"
              className="w-full h-auto max-h-[54vh] select-none"
              role="img"
              aria-label="Peta sederhana semua area dalam permainan"
            >
              {/* Subtle Blueprint Grid Background */}
              <defs>
                <pattern id="map-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path
                    d="M 28 0 L 0 0 0 28"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.06)"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              <rect x="86" y="18" width="470" height="434" fill="url(#map-grid)" rx="8" />

              {/* Compass Rose (Top-Left) */}
              <g transform="translate(113, 48)" opacity="0.85">
                <circle cx="0" cy="0" r="13" fill="rgba(28, 25, 23, 0.85)" stroke="#57534E" strokeWidth="1" />
                <polygon points="0,-9 2.8,-2 -2.8,-2" fill="#F59E0B" />
                <polygon points="0,9 2.3,2 -2.3,2" fill="#78716C" />
                <text x="0" y="-15" textAnchor="middle" fill="#FCD34D" fontSize="8" fontWeight="700">U</text>
                <text x="0" y="21" textAnchor="middle" fill="#A8A29E" fontSize="7">S</text>
                <text x="-19" y="3" textAnchor="middle" fill="#A8A29E" fontSize="7">B</text>
                <text x="19" y="3" textAnchor="middle" fill="#A8A29E" fontSize="7">T</text>
              </g>

              {/* Inter-Area Waterfall & River Connectors across 16px gaps */}
              <g pointerEvents="none">
                {/* Western Watershed: Area 1C Lab -> Area 1B (ty 15 -> y=74) */}
                <line x1="412" y1="74" x2="428" y2="74" stroke="#0EA5E9" strokeWidth="5.5" opacity="0.85" />
                <line x1="416" y1="74" x2="424" y2="74" stroke="#E0F2FE" strokeWidth="2.2" strokeDasharray="2 2" />
                {/* Area 1B -> AREA 4B (ty 22 -> y=89) */}
                <line x1="228" y1="89" x2="244" y2="89" stroke="#0EA5E9" strokeWidth="5.5" opacity="0.85" />
                <line x1="232" y1="89" x2="240" y2="89" stroke="#E0F2FE" strokeWidth="2.2" strokeDasharray="2 2" />
                {/* AREA 4B -> AREA 4A (x=160.5, y=228..244) */}
                <line x1="160.5" y1="228" x2="160.5" y2="244" stroke="#0EA5E9" strokeWidth="5.5" opacity="0.85" />
                <line x1="160.5" y1="232" x2="160.5" y2="240" stroke="#E0F2FE" strokeWidth="2.2" strokeDasharray="2 2" />
                {/* AREA 4A -> AREA 3A Estuary (x=160.5, y=328..344) */}
                <line x1="160.5" y1="328" x2="160.5" y2="344" stroke="#0EA5E9" strokeWidth="5.5" opacity="0.85" />

                {/* Central/East Watershed: Area 1D Orchard -> Area 1A East Waterfall (ty 3..4 -> y=151.5) */}
                <line x1="412" y1="151.5" x2="428" y2="151.5" stroke="#0EA5E9" strokeWidth="5.2" opacity="0.85" />
                <line x1="416" y1="151.5" x2="424" y2="151.5" stroke="#E0F2FE" strokeWidth="2.0" strokeDasharray="2 2" />
                {/* Area 1A Irrigation Tunnel Outfall -> Area 0 (x=280, y=228..244) */}
                <line x1="280" y1="228" x2="280" y2="244" stroke="#0EA5E9" strokeWidth="5.2" opacity="0.85" />
                <line x1="280" y1="232" x2="280" y2="240" stroke="#E0F2FE" strokeWidth="2.0" strokeDasharray="2 2" />
                {/* Area 1A East River (tx 64 -> x=373) -> Area 2A Forest (tx 22 -> x=388.5) */}
                <line x1="373" y1="228" x2="388.5" y2="244" stroke="#0EA5E9" strokeWidth="5.5" opacity="0.85" />
                <line x1="377" y1="232" x2="384.5" y2="240" stroke="#E0F2FE" strokeWidth="2.2" strokeDasharray="2 2" />
                {/* Area 2A Forest West Waterfall -> Area 0 East Lagoon (y=313, x=328..344) */}
                <line x1="328" y1="313" x2="344" y2="313" stroke="#0EA5E9" strokeWidth="5.2" opacity="0.85" />
                <line x1="332" y1="313" x2="340" y2="313" stroke="#E0F2FE" strokeWidth="2.0" strokeDasharray="2 2" />
                {/* Area 0 South Lagoon Waterfall -> AREA 3A (tx 20 -> 71, x=285, y=328..344) */}
                <line x1="285" y1="328" x2="285" y2="344" stroke="#0EA5E9" strokeWidth="4.8" opacity="0.8" />
                <line x1="285" y1="332" x2="285" y2="340" stroke="#E0F2FE" strokeWidth="1.8" strokeDasharray="2 2" />
              </g>

              {/* Road / Portal Connectors (aligned to exact proportional tile portals) */}
              <g stroke="#D6C6A8" strokeWidth="4.5" strokeLinecap="round" opacity="0.82">
                {/* Area 1B <-> Area 1A (tx 32..33 -> x=309.5, level +2 == +2) */}
                <line x1="309.5" y1="128" x2="309.5" y2="144" />
                {/* AREA 4B -> Area 1A (climbing east terrace stairs +1 -> +2) */}
                <line x1="228" y1="181.5" x2="244" y2="181.5" stroke="#FCD34D" strokeWidth="5" />
                {/* AREA 4A -> AREA 4B (climbing north valley stairs 0 -> +1) */}
                <line x1="186" y1="228" x2="186" y2="244" stroke="#FCD34D" strokeWidth="5" />
                {/* Area 1A -> Area 1D Orchard (climbing east staircase +2 -> +3) */}
                <line x1="412" y1="193.5" x2="428" y2="193.5" stroke="#FCD34D" strokeWidth="5" />
                {/* Area 1D Orchard -> Area 1C Lab (climbing north peak stairs +3 -> +4) */}
                <line x1="478" y1="128" x2="478" y2="144" stroke="#FCD34D" strokeWidth="5" />
                {/* Area 0 -> Area 1A (climbing north cliff stairs +1 -> +2 at tx 14..15 -> x=273) */}
                <line x1="273" y1="228" x2="273" y2="244" stroke="#FCD34D" strokeWidth="5" />
                {/* Area 0 -> Area 2A Forest (climbing east woodland stairs +1 -> +2) */}
                <line x1="328" y1="286" x2="344" y2="286" stroke="#FCD34D" strokeWidth="5" />
                {/* Area 2A Forest -> Area 2B Cliff (climbing east granite stairs +2 -> +3) */}
                <line x1="428" y1="286" x2="444" y2="286" stroke="#FCD34D" strokeWidth="5" />
                {/* AREA 3A -> Area 0 Farm (climbing north cliff stairs 0 -> +1 at tx 65..66 -> x=273.5) */}
                <line x1="273.5" y1="328" x2="273.5" y2="344" stroke="#FCD34D" strokeWidth="5" />
                {/* Area 2B <-> Area 3B Split-Hill Cleft (no long road; flanked cleft rock ridges) */}
                <line x1="481" y1="329" x2="481" y2="343" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="491" y1="329" x2="491" y2="343" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
              </g>

              {/* Non-hue-only Staircase Step Ticks & Ascent Chevrons pointing to higher terrain */}
              <g pointerEvents="none">
                {/* AREA 4B -> Area 1A (East Up) */}
                <g transform="translate(236, 181.5)">
                  <line x1="-2.5" y1="-4" x2="-2.5" y2="4" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="5,0 0,-3.5 0,3.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* AREA 4A -> AREA 4B (North Up) */}
                <g transform="translate(186, 236)">
                  <line x1="-4" y1="2.5" x2="4" y2="2.5" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="0,-5 3.5,0 -3.5,0" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* Area 1D -> Area 1C Peak (North Up) */}
                <g transform="translate(478, 136)">
                  <line x1="-4" y1="2.5" x2="4" y2="2.5" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="0,-5 3.5,0 -3.5,0" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* Area 0 -> Area 1A (North Up) */}
                <g transform="translate(273, 236)">
                  <line x1="-4" y1="2.5" x2="4" y2="2.5" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="0,-5 3.5,0 -3.5,0" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* Area 1A -> Area 1D (East Up) */}
                <g transform="translate(420, 193.5)">
                  <line x1="-2.5" y1="-4" x2="-2.5" y2="4" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="5,0 0,-3.5 0,3.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* Area 0 -> Area 2A (East Up) */}
                <g transform="translate(336, 286)">
                  <line x1="-2.5" y1="-4" x2="-2.5" y2="4" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="5,0 0,-3.5 0,3.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* Area 2A -> Area 2B (East Up) */}
                <g transform="translate(436, 286)">
                  <line x1="-2.5" y1="-4" x2="-2.5" y2="4" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="5,0 0,-3.5 0,3.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* AREA 3A -> Area 0 (North Up) */}
                <g transform="translate(273.5, 336)">
                  <line x1="-4" y1="2.5" x2="4" y2="2.5" stroke="#451A03" strokeWidth="1.2" />
                  <polygon points="0,-5 3.5,0 -3.5,0" fill="#FEF08A" stroke="#78350F" strokeWidth="0.7" />
                </g>
                {/* Area 3B <-> Area 2B Split-Hill Cleft (North Up into Area 2B) */}
                <g transform="translate(486, 336)">
                  <polygon points="0,-5 3.8,2.5 -3.8,2.5" fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.7" />
                </g>
              </g>

              {/* Render All Area Blocks */}
              {areas.map((area) => {
                const isHere = area.id === effectiveScene;
                const isSelected = area.id === selectedId;
                const lines = area.shortTitle.split('\n');
                const elevOffset = area.elevationLevel * 1.55;

                return (
                  <g
                    key={area.id}
                    onClick={() => setSelectedId(area.id)}
                    className="cursor-pointer"
                  >
                    {/* Elevated terrain stepped 2.5D cliff plinth underneath higher areas */}
                    {area.elevationLevel > 0 && (
                      <rect
                        x={area.x + elevOffset * 0.45}
                        y={area.y + elevOffset}
                        width={area.w}
                        height={area.h}
                        rx="6"
                        fill="#090D16"
                        stroke="#334155"
                        strokeWidth="1"
                        opacity={0.72}
                      />
                    )}

                    {/* Outer highlight if current or selected */}
                    {(isHere || isSelected) && (
                      <rect
                        x={area.x - 3}
                        y={area.y - 3}
                        width={area.w + 6}
                        height={area.h + 6}
                        rx="9"
                        fill="none"
                        stroke={isHere ? '#34D399' : '#FBBF24'}
                        strokeWidth={isHere ? 2.6 : 1.8}
                        strokeDasharray={isHere ? undefined : '4 2'}
                      />
                    )}

                    {/* Main Area Rect */}
                    <rect
                      x={area.x}
                      y={area.y}
                      width={area.w}
                      height={area.h}
                      rx="6"
                      fill={area.fill}
                      stroke={area.stroke}
                      strokeWidth="1.5"
                    />

                    {/* Custom Topographic Features Inside Areas */}
                    {area.id === 'AREA_1A' && (
                      <g pointerEvents="none">
                        {/* Scaled 2px/tile (84x42 -> 168x84): Rumah Kosong 01 (tx:6..12, ty:7..10), Alun-Alun, Balai Desa, Swalayan Desa, Vending Machine, Arcade AVG */}
                        <rect x={area.x + 12} y={area.y + 14} width="14" height="8" rx="1.2" fill="#EFE69C" stroke="#A84A2E" strokeWidth="0.7" opacity="0.88" />
                        <rect x={area.x + 44} y={area.y + 24} width="24" height="24" rx="2" fill="#4ADE80" opacity="0.28" stroke="#E7E0D3" strokeWidth="0.9" />
                        <rect x={area.x + 50} y={area.y + 10} width="12" height="8" rx="1.2" fill="#EA580C" opacity="0.78" />
                        {/* Swalayan Desa (tx: 35..45, ty: 7..10) */}
                        <rect x={area.x + 70} y={area.y + 14} width="22" height="8" rx="1.2" fill="#D97706" stroke="#FEF3C7" strokeWidth="0.6" opacity="0.86" />
                        {/* Vending Machine TMD (tx: 41..42, ty: 14..15) */}
                        <rect x={area.x + 82} y={area.y + 28} width="4" height="4" rx="0.7" fill="#38BDF8" stroke="#F43F5E" strokeWidth="0.7" opacity="0.95" />
                        {/* Arcade AVG by TMD (tx: 37..44, ty: 18..21) */}
                        <rect x={area.x + 74} y={area.y + 36} width="16" height="8" rx="1.2" fill="#6366F1" stroke="#C7D2FE" strokeWidth="0.6" opacity="0.85" />
                        {/* Waterfall & river entering from Area 1D east border (ty 3..4 -> y+7.5) -> straight south along tx: 63..65 to Area 2A */}
                        <path
                          d={`M ${area.x + area.w - 2} ${area.y + 7.5} L ${area.x + 129} ${area.y + 7.5} L ${area.x + 129} ${area.y + 82}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="4.6"
                          strokeLinejoin="round"
                          opacity="0.74"
                        />
                        {/* Upper branch flowing straight west above Swalayan & Balai Desa to tunnel intake (tx: 17..19, ty: 5) */}
                        <polyline
                          points={`${area.x + 129},${area.y + 7.5} ${area.x + 36},${area.y + 7.5} ${area.x + 36},${area.y + 10.5}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="4.2"
                          strokeLinejoin="round"
                          opacity="0.76"
                        />
                        {/* Underground Irrigation Tunnel going straight south on left of Balai Desa to South Outlet -> Area 0 */}
                        <line
                          x1={area.x + 36}
                          y1={area.y + 11}
                          x2={area.x + 36}
                          y2={area.y + 73}
                          stroke="#38BDF8"
                          strokeWidth="2.8"
                          strokeDasharray="3.2 2.4"
                          opacity="0.88"
                        />
                        {/* North Tunnel Intake (left of Balai Desa) & South Outlet Headwall Portals */}
                        <rect x={area.x + 32} y={area.y + 9} width="8" height="3.5" rx="0.9" fill="#94A3B8" stroke="#0F172A" strokeWidth="0.6" />
                        <rect x={area.x + 32} y={area.y + 72} width="8" height="3.5" rx="0.9" fill="#94A3B8" stroke="#0F172A" strokeWidth="0.6" />
                        {/* South Tunnel Outlet pouring off Area 1A south cliff into Area 0 */}
                        <line
                          x1={area.x + 36}
                          y1={area.y + 74}
                          x2={area.x + 36}
                          y2={area.y + 83}
                          stroke="#0EA5E9"
                          strokeWidth="4.2"
                          opacity="0.78"
                        />

                        {/* Roads & Wooden Bridges (North Road Bridge & East River Bridge) */}
                        <line x1={area.x + 2} y1={area.y + 25.5} x2={area.x + 152} y2={area.y + 25.5} stroke="#D6C6A8" strokeWidth="2.3" opacity="0.55" />
                        <line x1={area.x + 65.5} y1={area.y + 2} x2={area.x + 65.5} y2={area.y + 25.5} stroke="#D6C6A8" strokeWidth="2.3" opacity="0.55" />
                        <line x1={area.x + 151} y1={area.y + 25.5} x2={area.x + 151} y2={area.y + 48} stroke="#D6C6A8" strokeWidth="2.3" opacity="0.55" />
                        <line x1={area.x + 151} y1={area.y + 48} x2={area.x + 166} y2={area.y + 48} stroke="#FCD34D" strokeWidth="2.6" opacity="0.78" />
                        <line x1={area.x + 29} y1={area.y + 48} x2={area.x + 29} y2={area.y + 82} stroke="#D6C6A8" strokeWidth="2.3" opacity="0.55" />
                        <rect x={area.x + 62.5} y={area.y + 5} width="6" height="5" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />
                        <rect x={area.x + 126} y={area.y + 23} width="6" height="5.5" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />

                        {/* South cliff retaining rim + East rising terrace wall */}
                        <rect x={area.x + 2} y={area.y + area.h - 5.5} width={area.w - 4} height="4.2" rx="1" fill="#57534E" opacity="0.88" />
                        <rect x={area.x + area.w - 5.5} y={area.y + 2} width="4.2" height={area.h - 4} rx="1" fill="#78716C" opacity="0.88" />
                      </g>
                    )}

                    {area.id === 'AREA_3A_WEST' && (
                      <g pointerEvents="none">
                        {/* East rising cliff terrace ascending toward higher Area 1B & Area 1A */}
                        <rect x={area.x + area.w - 5.5} y={area.y + 2} width="4" height={area.h - 4} rx="1" fill="#57534E" opacity="0.86" />
                        {/* North & south dirt roads branching from the center T-junction and descending south to AREA 4A */}
                        <line x1={area.x + 42} y1={area.y + 6} x2={area.x + 42} y2={area.y + area.h - 2} stroke="#B88B58" strokeWidth="2.8" strokeLinecap="round" opacity="0.78" />
                        {/* River from Area 1B east waterfall (y+45) -> west across wooden bridge over dirt road -> turns south to AREA 4A */}
                        <path
                          d={`M ${area.x + area.w - 2} ${area.y + 45} L ${area.x + 22} ${area.y + 45} Q ${area.x + 16.5} ${area.y + 45} ${area.x + 16.5} ${area.y + 53} L ${area.x + 16.5} ${area.y + area.h - 1}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="5"
                          strokeLinejoin="round"
                          opacity="0.76"
                        />
                        {/* Simple wooden bridge crossing N-S dirt road */}
                        <rect x={area.x + 39} y={area.y + 42} width="6" height="6" rx="1" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.6" />
                        {/* Ternak Seno: 3-section kandang on the left + breeder house on the right */}
                        <rect x={area.x + 46} y={area.y + 66} width="14" height="30" rx="1.2" fill="#3F6212" stroke="#D97706" strokeWidth="0.8" opacity="0.92" />
                        <line x1={area.x + 46} y1={area.y + 75} x2={area.x + 60} y2={area.y + 75} stroke="#D97706" strokeWidth="0.7" />
                        <line x1={area.x + 46} y1={area.y + 84} x2={area.x + 60} y2={area.y + 84} stroke="#D97706" strokeWidth="0.7" />
                        <rect x={area.x + 63} y={area.y + 68} width="12" height="9" rx="1.2" fill="#EA580C" stroke="#FEF3C7" strokeWidth="0.6" opacity="0.92" />
                        {/* Sunlit stone stairs climbing east into Area 1A */}
                        <line x1={area.x + 42} y1={181.5} x2={area.x + 82} y2={181.5} stroke="#D6C6A8" strokeWidth="3.2" strokeLinecap="round" opacity="0.82" />
                        <circle cx={area.x + 42} cy={181.5} r="2.6" fill="#E7D8BE" opacity="0.85" />
                      </g>
                    )}

                    {area.id === 'PEAK' && (
                      <g pointerEvents="none">
                        {/* Straight north-to-south river channel cutting through cliff gorge into AREA 3A */}
                        <line
                          x1={area.x + 16.5}
                          y1={area.y + 1.5}
                          x2={area.x + 16.5}
                          y2={area.y + area.h - 1.5}
                          stroke="#0EA5E9"
                          strokeWidth="5.2"
                          opacity="0.78"
                        />
                        {/* Entry trail ascending north out of the lowest valley basin toward AREA 4B */}
                        <polyline
                          points={`${area.x + 42},${area.y + 2} ${area.x + 42},${area.y + 27} ${area.x + 60},${area.y + 27} ${area.x + 60},${area.y + 15}`}
                          fill="none"
                          stroke="#B88B58"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.78"
                        />
                        {/* Cave marker */}
                        <rect x={area.x + 55} y={area.y + 9} width="10" height="7" rx="2" fill="#0F172A" stroke="#38BDF8" strokeWidth="0.9" opacity="0.9" />
                        {/* North valley rim + tall cliff-like stone walls split around river gorge */}
                        <rect x={area.x + 47} y={area.y + 1.5} width="35" height="3" rx="0.8" fill="#475569" opacity="0.84" />
                        <rect x={area.x + area.w - 8} y={area.y + 2} width="6" height={area.h - 4} rx="1" fill="#475569" stroke="#94A3B8" strokeWidth="0.7" opacity="0.88" />
                        <rect x={area.x + 2} y={area.y + area.h - 8} width="10" height="6" rx="1" fill="#475569" stroke="#94A3B8" strokeWidth="0.7" opacity="0.88" />
                        <rect x={area.x + 21} y={area.y + area.h - 8} width={area.w - 23} height="6" rx="1" fill="#475569" stroke="#94A3B8" strokeWidth="0.7" opacity="0.88" />
                      </g>
                    )}

                    {area.id === 'AREA_1D' && (
                      <g pointerEvents="none">
                        {/* Continuous river flowing west from Area 1C waterfall (y+30) and curving southwest to AREA 4B (y+45) */}
                        <path
                          d={`M ${area.x + area.w - 2} ${area.y + 30} Q ${area.x + area.w * 0.62} ${area.y + 28} ${area.x + 48} ${area.y + 31} C ${area.x + 32} ${area.y + 32}, ${area.x + 26} ${area.y + 45}, ${area.x + 2} ${area.y + 45}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="5.2"
                          opacity="0.76"
                        />
                        <polyline
                          points={`${area.x + 4},${area.y + 53} ${area.x + 65.5},${area.y + 53} ${area.x + 65.5},${area.y + 82}`}
                          fill="none"
                          stroke="#D6C6A8"
                          strokeWidth="3"
                          opacity="0.6"
                        />
                      </g>
                    )}

                    {area.id === 'LAB' && (
                      <g pointerEvents="none">
                        {/* Mountain spring & west waterfall outflow on left side of Lab PT TMD (ty 15 -> y+30) */}
                        <circle cx={area.x + 17} cy={area.y + 24} r="4.2" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" opacity="0.88" />
                        <path
                          d={`M ${area.x + 17} ${area.y + 25.5} Q ${area.x + 10} ${area.y + 30} ${area.x + 2} ${area.y + 30}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="5"
                          strokeLinecap="round"
                          opacity="0.8"
                        />
                        {/* Compound iron fence + Lab PT TMD building + south highest-peak cliff rim */}
                        <rect x={area.x + 24} y={area.y + 6} width="52" height="39" rx="2" fill="#334155" opacity="0.45" stroke="#94A3B8" strokeWidth="1" />
                        <rect x={area.x + 32} y={area.y + 10} width="36" height="16" rx="1.5" fill="#64748B" opacity="0.72" />
                        <line x1={area.x + 50} y1={area.y + 27} x2={area.x + 50} y2={area.y + 82} stroke="#D6C6A8" strokeWidth="3" opacity="0.65" />
                        <rect x={area.x + 2} y={area.y + area.h - 6} width={area.w - 4} height="4.5" rx="1" fill="#475569" opacity="0.9" />
                      </g>
                    )}

                    {area.id === 'ORCHARD' && (
                      <g pointerEvents="none">
                        {/* Long river from far-right border all the way west into Area 1A */}
                        <line
                          x1={area.x + 1}
                          y1={area.y + 7.5}
                          x2={area.x + area.w - 1}
                          y2={area.y + 7.5}
                          stroke="#0EA5E9"
                          strokeWidth="4.8"
                          opacity="0.78"
                        />
                        {/* Centered avenue + west entrance + bridge over river + 4 volcanic plot beds */}
                        <line x1={area.x + 50} y1={area.y + 2} x2={area.x + 50} y2={area.y + 79} stroke="#D6C6A8" strokeWidth="3" opacity="0.55" />
                        <line x1={area.x + 2} y1={area.y + 49.5} x2={area.x + 50} y2={area.y + 49.5} stroke="#D6C6A8" strokeWidth="3" opacity="0.55" />
                        <rect x={area.x + 47} y={area.y + 5} width="6" height="5" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />
                        <g opacity="0.52">
                          <rect x={area.x + 12} y={area.y + 15} width="29" height="27" rx="1.5" fill="#92400E" />
                          <rect x={area.x + 12} y={area.y + 57} width="29" height="18" rx="1.5" fill="#92400E" />
                          <rect x={area.x + 59} y={area.y + 15} width="29" height="27" rx="1.5" fill="#92400E" />
                          <rect x={area.x + 59} y={area.y + 57} width="29" height="18" rx="1.5" fill="#92400E" />
                        </g>
                      </g>
                    )}

                    {area.id === 'FARM' && (
                      <g pointerEvents="none">
                        {/* North inflow stream (tx 17..19 -> x+36) -> bridge -> Southern Lagoon (receiving Forest waterfall) -> South cliff outlet (tx 19..21 -> x+41) */}
                        <path
                          d={`M ${area.x + 36} ${area.y + 2} L ${area.x + 36} ${area.y + 56} Q ${area.x + 36} ${area.y + 69} ${area.x + 82} ${area.y + 69}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="4.8"
                          strokeLinecap="round"
                          opacity="0.72"
                        />
                        <ellipse cx={area.x + 44} cy={area.y + 66} rx="10" ry="7" fill="#0EA5E9" opacity="0.62" />
                        <line x1={area.x + 41} y1={area.y + 70} x2={area.x + 41} y2={area.y + 82} stroke="#0EA5E9" strokeWidth="4.5" opacity="0.78" />
                        {/* 42x42 farmstead: Farmhouse + 2 crop fields + N-S road (tx 14..15 -> x+29) / E-W trail + cliff rim */}
                        <rect x={area.x + 6} y={area.y + 5} width="12" height="9" rx="1.5" fill="#EA580C" opacity="0.9" />
                        <rect x={area.x + 8} y={area.y + 18} width="16" height="10" rx="1.5" fill="#A16207" opacity="0.55" />
                        <rect x={area.x + 6} y={area.y + 34} width="18" height="12" rx="1.5" fill="#A16207" opacity="0.55" />
                        <line x1={area.x + 29} y1={area.y + 2} x2={area.x + 29} y2={area.y + 82} stroke="#D6C6A8" strokeWidth="3" opacity="0.65" />
                        <line x1={area.x + 6} y1={area.y + 29} x2={area.x + 59} y2={area.y + 29} stroke="#D6C6A8" strokeWidth="2.4" opacity="0.5" />
                        <line x1={area.x + 59} y1={area.y + 29} x2={area.x + 59} y2={area.y + 42} stroke="#D6C6A8" strokeWidth="2.4" opacity="0.5" />
                        <line x1={area.x + 59} y1={area.y + 42} x2={area.x + 82} y2={area.y + 42} stroke="#D6C6A8" strokeWidth="2.4" opacity="0.5" />
                        {/* Simple wooden bridge on garden road */}
                        <rect x={area.x + 33} y={area.y + 26.5} width="6" height="5" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />
                        {/* South stream footbridge & Pak Wahyu's 12x5 seasonal plot (bottom-right east of stream) */}
                        <rect x={area.x + 38} y={area.y + 71.5} width="6" height="4" rx="0.6" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.45" />
                        <rect x={area.x + 49} y={area.y + 68} width="24" height="9" rx="1.2" fill="#5C3A21" stroke="#38BDF8" strokeWidth="0.7" />
                        {/* Elevated south bluff lip */}
                        <rect x={area.x + 2} y={area.y + area.h - 7} width={area.w - 4} height="5" rx="1" fill="#475569" opacity="0.85" />
                      </g>
                    )}

                    {area.id === 'FOREST' && (
                      <g pointerEvents="none">
                        {/* Western woodland embankment rim overlooking Area 0 */}
                        <rect x={area.x + 2} y={area.y + 2} width="4.5" height={area.h - 4} rx="1" fill="#6B4E31" opacity="0.88" />
                        <path
                          d={`M ${area.x + 44.5} ${area.y + 2} C ${area.x + 68} ${area.y + 28}, ${area.x + 64} ${area.y + 52}, ${area.x + 2} ${area.y + 57}`}
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="4.2"
                          opacity="0.72"
                        />
                        <rect x={area.x + 62} y={area.y + 37} width="6" height="5" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />
                        {/* Southern bridge & Pak Wandi green homestead + twin 6x6 plots */}
                        <rect x={area.x + 37} y={area.y + 53} width="5" height="6" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.4" />
                        <rect x={area.x + 17} y={area.y + 64} width="11" height="11" rx="1.2" fill="#5C3A21" stroke="#84CC16" strokeWidth="0.7" />
                        <rect x={area.x + 31} y={area.y + 65} width="18" height="10" rx="1.5" fill="#9A3412" stroke="#A7F3D0" strokeWidth="0.7" />
                        <rect x={area.x + 52} y={area.y + 64} width="11" height="11" rx="1.2" fill="#5C3A21" stroke="#F87171" strokeWidth="0.7" />
                      </g>
                    )}

                    {area.id === 'CLIFF' && (
                      <g pointerEvents="none">
                        {/* Western granite cliff escarpment overlooking Area 2A */}
                        <rect x={area.x + 2} y={area.y + 2} width="5" height={area.h - 4} rx="1" fill="#64748B" opacity="0.88" />
                        {/* Western entry path toward Rumah Blok Barat courtyard & KBT1 */}
                        <line x1={area.x + 2} y1={area.y + 42} x2={area.x + 30} y2={area.y + 42} stroke="#D6C6A8" strokeWidth="2.8" opacity="0.58" />
                        {/* Lush green garden oasis & Rumah Blok Barat before KBT1 */}
                        <ellipse cx={area.x + 16} cy={area.y + 29} rx="11" ry="10" fill="#22C55E" opacity="0.55" />
                        <rect x={area.x + 9} y={area.y + 23} width="13" height="7" rx="1.2" fill="#7DD3FC" stroke="#B85232" strokeWidth="0.8" />
                        <circle cx={area.x + 9} cy={area.y + 34} r="1.4" fill="#F43F5E" />
                        <circle cx={area.x + 21} cy={area.y + 34} r="1.4" fill="#FBBF24" />
                        <circle cx={area.x + 12} cy={area.y + 47} r="1.4" fill="#A855F7" />
                        {/* South cliff shoulders split open at center for Area 3B pass */}
                        <rect x={area.x + 8} y={area.y + area.h - 5.5} width="26" height="4" rx="1" fill="#475569" opacity="0.9" />
                        <rect x={area.x + 50} y={area.y + area.h - 5.5} width="32" height="4" rx="1" fill="#475569" opacity="0.9" />
                      </g>
                    )}

                    {area.id === 'AREA_3B' && (
                      <g pointerEvents="none">
                        {/* Golden sand dunes background */}
                        <rect x={area.x + 5} y={area.y + 11} width={area.w - 13} height={area.h - 14} rx="3" fill="#D9B25F" opacity="0.72" />
                        {/* Rolling sand dune crests */}
                        <path
                          d={`M ${area.x + 14} ${area.y + 34} Q ${area.x + 42} ${area.y + 24} ${area.x + 70} ${area.y + 34} T ${area.x + 126} ${area.y + 32}`}
                          fill="none"
                          stroke="#FDE68A"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          opacity="0.72"
                        />
                        <path
                          d={`M ${area.x + 22} ${area.y + 56} Q ${area.x + 62} ${area.y + 46} ${area.x + 104} ${area.y + 58} T ${area.x + 162} ${area.y + 52}`}
                          fill="none"
                          stroke="#FDE68A"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          opacity="0.72"
                        />
                        {/* Sparse green grass tufts */}
                        <ellipse cx={area.x + 32} cy={area.y + 32} rx="6" ry="3.5" fill="#4D7C0F" opacity="0.82" />
                        <ellipse cx={area.x + 64} cy={area.y + 52} rx="7" ry="4" fill="#4D7C0F" opacity="0.82" />
                        <ellipse cx={area.x + 128} cy={area.y + 48} rx="6" ry="3.5" fill="#4D7C0F" opacity="0.82" />
                        <ellipse cx={area.x + 154} cy={area.y + 58} rx="5.5" ry="3.5" fill="#4D7C0F" opacity="0.82" />
                        {/* North & East rocky cliff walls, split open at x+134..x+150 (under Area 2B) */}
                        <rect x={area.x + 2} y={area.y + 2} width="131" height="9" rx="1.5" fill="#475569" stroke="#94A3B8" strokeWidth="0.7" opacity="0.92" />
                        <rect x={area.x + 153} y={area.y + 2} width="29" height="9" rx="1.5" fill="#475569" stroke="#94A3B8" strokeWidth="0.7" opacity="0.92" />
                        <rect x={area.x + area.w - 9} y={area.y + 2} width="7" height={area.h - 4} rx="1.5" fill="#475569" stroke="#94A3B8" strokeWidth="0.7" opacity="0.92" />
                        <rect x={area.x + 2} y={area.y + 2} width="5" height={area.h - 4} rx="1" fill="#475569" opacity="0.88" />
                      </g>
                    )}

                    {area.id === 'AREA_3A' && (
                      <g pointerEvents="none">
                        {/* Extended western golden beach sand (top-left, recessed slightly on far left by wide estuary mouth) */}
                        <path
                          d={`M ${area.x + 20} ${area.y + 2} L ${area.x + 88} ${area.y + 2} L ${area.x + 68} ${area.y + 24} L ${area.x + 36} ${area.y + 24} Z`}
                          fill="#F5DB9A"
                          opacity="0.72"
                        />
                        {/* Widening river estuary from AREA 4A flaring all the way to left border x = area.x */}
                        <path
                          d={`M ${area.x + 12} ${area.y + 1.5} L ${area.x + 21} ${area.y + 1.5} L ${area.x + 41} ${area.y + 22} L ${area.x + 1.5} ${area.y + 22} L ${area.x + 1.5} ${area.y + 12} Z`}
                          fill="#0EA5E9"
                          opacity="0.82"
                        />
                        {/* Simple wooden bridge crossing estuary neck */}
                        <rect x={area.x + 12.5} y={area.y + 3} width="8" height="3.5" rx="0.8" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />
                        {/* Coastal green + 3 rectangular Tambak ponds (aligned beneath Area 0: road x+130, outfall x+141) */}
                        <rect x={area.x + 90} y={area.y + 2} width="92" height="33" rx="2" fill="#3F6212" opacity="0.75" />
                        <line x1={area.x + 129.5} y1={area.y + 2} x2={area.x + 129.5} y2={area.y + 38} stroke="#D6C6A8" strokeWidth="2.8" opacity="0.62" />
                        {/* Sequential river intake (tx 70..72 -> x+141) -> 3 tambaks -> beach outfall channels */}
                        <line x1={area.x + 141} y1={area.y + 2} x2={area.x + 141} y2={area.y + 28} stroke="#22D3EE" strokeWidth="3.4" opacity="0.88" />
                        <polyline
                          points={`${area.x + 137},${area.y + 29} ${area.x + 121},${area.y + 29} ${area.x + 121},${area.y + 24} ${area.x + 118},${area.y + 24}`}
                          fill="none"
                          stroke="#14B8A6"
                          strokeWidth="2.8"
                          strokeLinejoin="round"
                          opacity="0.9"
                        />
                        <line x1={area.x + 100} y1={area.y + 24} x2={area.x + 90} y2={area.y + 24} stroke="#14B8A6" strokeWidth="3.2" opacity="0.88" />
                        <rect x={area.x + 99} y={area.y + 19} width="20" height="8.5" rx="1.5" fill="#145352" stroke="#D97706" strokeWidth="0.9" />
                        <rect x={area.x + 137} y={area.y + 17} width="15" height="6.5" rx="1.5" fill="#145352" stroke="#D97706" strokeWidth="0.9" />
                        <rect x={area.x + 137} y={area.y + 26} width="15" height="6.5" rx="1.5" fill="#145352" stroke="#D97706" strokeWidth="0.9" />
                        {/* Tambak Mina Jaya coastal house (right of freshwater river) & small pier */}
                        <rect x={area.x + 158} y={area.y + 4} width="12" height="8" rx="1.2" fill="#0284C7" stroke="#E0F2FE" strokeWidth="0.7" opacity="0.95" />
                        <rect x={area.x + 160} y={area.y + 34} width="4" height="6" rx="0.7" fill="#B45309" stroke="#FEF3C7" strokeWidth="0.5" />
                        {/* Ocean wave shimmer */}
                        <path
                          d={`M ${area.x + 14} ${area.y + 58} Q ${area.x + 48} ${area.y + 53} ${area.x + 88} ${area.y + 58} T ${area.x + 170} ${area.y + 58}`}
                          fill="none"
                          stroke="#BAE6FD"
                          strokeWidth="1.2"
                          opacity="0.45"
                        />
                        <text x={area.x + 56} y={area.y + 16} textAnchor="middle" fill="#78350F" fontSize="6.5" fontWeight="700">
                          Pantai
                        </text>
                        <text x={area.x + 118} y={area.y + 16} textAnchor="middle" fill="#99F6E4" fontSize="6" fontWeight="600">
                          Tambak
                        </text>
                      </g>
                    )}

                    {/* Title Label */}
                    <text
                      x={area.x + area.w / 2}
                      y={
                        area.id === 'AREA_3A'
                          ? area.y + area.h - 16
                          : area.id === 'AREA_3B'
                          ? area.y + area.h - 14
                          : area.id === 'AREA_3A_WEST'
                          ? area.y + 52
                          : area.y + area.h / 2 - (lines.length - 1) * 5
                      }
                      textAnchor="middle"
                      fill={area.textColor}
                      fontSize="9"
                      fontWeight="700"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}
                    >
                      {lines.map((line, idx) => (
                        <tspan
                          key={idx}
                          x={area.x + area.w / 2}
                          dy={idx === 0 ? 0 : 11}
                        >
                          {line}
                        </tspan>
                      ))}
                    </text>

                    {/* Minimal inline elevation mark (zero pill clutter, placed clear of mini features) */}
                    <text
                      x={area.id === 'FARM' || area.id === 'AREA_3A' || area.id === 'AREA_3B' ? area.x + area.w - 7 : area.x + 6}
                      y={area.id === 'FARM' || area.id === 'AREA_3A' || area.id === 'AREA_3B' ? area.y + area.h - 10 : area.y + 11}
                      textAnchor={area.id === 'FARM' || area.id === 'AREA_3A' || area.id === 'AREA_3B' ? 'end' : 'start'}
                      fill={area.stroke}
                      fontSize="7"
                      fontWeight="700"
                      opacity="0.92"
                    >
                      {area.elevationLevel === 0 ? '0 mdpl' : `▲ +${area.elevationLevel}`}
                    </text>

                    {/* Active Player Position Marker */}
                    {isHere && (
                      <g transform={`translate(${area.x + area.w - 13}, ${area.y + 13})`}>
                        <circle cx="0" cy="0" r="8" fill="#10B981" stroke="#ECFDF5" strokeWidth="1.5" />
                        <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
                      </g>
                    )}

                    {/* KBT1 / KBT2 by TMD Fast-Travel Kiosk Marker */}
                    {area.id !== 'HOUSE' &&
                      area.id !== 'ARCADE_ARENA' &&
                      (() => {
                      const kbt = KBT_STATIONS[area.id];
                      const isKbt2 = kbt.variant === 'KBT2';
                      const kx = area.x + kbt.mapRelX * area.w;
                      const ky = area.y + kbt.mapRelY * area.h;
                      return (
                        <g transform={`translate(${kx}, ${ky})`} pointerEvents="none">
                          <title>{`${kbt.boothName} · ${kbt.areaSubtitle}`}</title>
                          <rect
                            x={isKbt2 ? -7.5 : -6}
                            y="-5.5"
                            width={isKbt2 ? 15 : 12}
                            height="11"
                            rx="2.5"
                            fill={isKbt2 ? '#6D28D9' : '#4338CA'}
                            stroke="#E9D5FF"
                            strokeWidth="1.1"
                          />
                          <text
                            x="0"
                            y="2.4"
                            textAnchor="middle"
                            fill="#F5F3FF"
                            fontSize="5.8"
                            fontWeight="800"
                          >
                            {isKbt2 ? 'K2' : 'K1'}
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Info Panel & Legend */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
            <div className="md:col-span-2 rounded-xl bg-stone-950/90 border border-stone-800 p-3 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-amber-300">{inspectedArea.fullTitle}</h3>
                    {inspectedArea.id === effectiveScene && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                        {currentScene === 'HOUSE' ? (
                          <>
                            <Home className="w-3 h-3" />
                            <span>Posisi {playerName} (Rumah)</span>
                          </>
                        ) : (
                          <>
                            <Navigation className="w-3 h-3" />
                            <span>Posisi {playerName}</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-amber-200/90 mt-0.5">
                    {inspectedArea.elevationText}
                  </div>
                  <p className="text-xs text-stone-300 mt-1">{inspectedArea.subtitle}</p>
                </div>
              </div>
              <div className="text-[11px] text-sky-300/90 font-medium border-t border-stone-800/80 pt-1.5 flex flex-col gap-0.5">
                <div>
                  Akses Jalan: <span className="text-stone-200">{inspectedArea.connections}</span>
                </div>
                {inspectedKbt && (
                  <div className="text-violet-300/95">
                    Loket TMD:{' '}
                    <span className="text-stone-200">
                      {inspectedKbt.boothName} ({inspectedKbt.areaSubtitle} · 750 EG)
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-stone-950/90 border border-stone-800 p-3 flex flex-col justify-center gap-1.5 text-[11px] text-stone-300">
              <div className="font-bold text-stone-200 text-xs mb-0.5">Keterangan Peta</div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white inline-block shrink-0" />
                <span>Lokasi pemain saat ini</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 shrink-0">
                  <span className="px-1 py-0.5 rounded bg-[#4338CA] border border-purple-200 text-[9px] font-extrabold text-white leading-none">
                    K1
                  </span>
                  <span className="px-1 py-0.5 rounded bg-[#6D28D9] border border-purple-200 text-[9px] font-extrabold text-white leading-none">
                    K2
                  </span>
                </span>
                <span>Loket KBT1 & KBT2 by TMD (750 EG)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 rounded bg-[#0EA5E9] inline-block shrink-0" />
                <span>Aliran sungai & air terjun antar-area</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-0 border-t-2 border-dashed border-[#38BDF8] inline-block shrink-0" />
                <span>Terowongan irigasi bawah Alun-Alun</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 rounded bg-amber-300 inline-block shrink-0" />
                <span>Tangga tebing (panah arah menanjak ▲/▶)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-1.5 rounded bg-[#B88B58] inline-block shrink-0" />
                <span>Jalan tanah & jembatan kayu</span>
              </div>
              <div className="text-[10px] text-stone-400 pt-0.5">
                Klik area pada peta untuk melihat elevasi & akses.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
