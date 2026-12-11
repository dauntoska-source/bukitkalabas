import React from 'react';
import { ITEMS } from '../data/cropsAndItems';

interface ItemIconProps {
  itemId: string;
  size?: number;
}

function renderCropEmblem(cropId: string, scale = 1, offsetX = 0, offsetY = 0): React.ReactNode {
  const transform =
    scale === 1 && offsetX === 0 && offsetY === 0
      ? undefined
      : `translate(${offsetX}, ${offsetY}) scale(${scale})`;

  switch (cropId) {
    case 'jagung_manis':
      return (
        <g transform={transform}>
          {/* Corn cob */}
          <rect x="12" y="6" width="8" height="17" rx="4" fill="#FACC15" stroke="#854D0E" strokeWidth="1.3" />
          <path d="M12.5 11H19.5M12.5 15H19.5M16 7V21" stroke="#CA8A04" strokeWidth="1" opacity="0.7" />
          <circle cx="14.5" cy="9" r="0.9" fill="#FEF9C3" />
          <circle cx="14.5" cy="13" r="0.9" fill="#FEF9C3" />
          {/* Husk leaves */}
          <path d="M12 16C9 18 10 25 16 26C14 23 13 19 12 16Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.2" />
          <path d="M20 16C23 18 22 25 16 26C18 23 19 19 20 16Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
        </g>
      );

    case 'cabai_rawit':
      return (
        <g transform={transform}>
          <path d="M15 7C17 7 18 9 16 11" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
          {/* Two fiery chilies */}
          <path
            d="M14 11C10 12 9 19 13 25C14.5 22 15.5 16 14 11Z"
            fill="#F97316"
            stroke="#7C2D12"
            strokeWidth="1.2"
          />
          <path
            d="M17 10C22 12 22 20 16 26C15 21 15 14 17 10Z"
            fill="#EF4444"
            stroke="#7F1D1D"
            strokeWidth="1.3"
          />
          <path d="M13 10.5H19" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="18.2" cy="15" r="1.1" fill="#FCA5A5" />
        </g>
      );

    case 'kedelai':
      return (
        <g transform={transform}>
          {/* Soybean pod */}
          <path
            d="M8 21C10 12 18 8 24 10C23 17 16 23 8 21Z"
            fill="#EAB308"
            stroke="#713F12"
            strokeWidth="1.3"
          />
          <circle cx="13" cy="18" r="2.2" fill="#FEF08A" stroke="#854D0E" strokeWidth="0.9" />
          <circle cx="17.2" cy="15.2" r="2.2" fill="#FEF08A" stroke="#854D0E" strokeWidth="0.9" />
          <circle cx="21" cy="12.5" r="1.9" fill="#FEF08A" stroke="#854D0E" strokeWidth="0.9" />
          <path d="M7 21L10 17" stroke="#4D7C0F" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'bawang_merah':
      return (
        <g transform={transform}>
          {/* Twin crimson shallot bulbs */}
          <path d="M14 11V6M18 11V7" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="13" cy="19" rx="5.5" ry="6" fill="#A21CAF" stroke="#4A044E" strokeWidth="1.3" />
          <ellipse cx="19" cy="20" rx="5" ry="5.5" fill="#C026D3" stroke="#4A044E" strokeWidth="1.3" />
          <path d="M11 16C11 19 11 22 13 24" stroke="#F0ABFC" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
          <path d="M17.5 17C17.5 19.5 17.5 22 19 24" stroke="#F5D0FE" strokeWidth="1.1" strokeLinecap="round" opacity="0.8" />
        </g>
      );

    case 'bawang_putih':
      return (
        <g transform={transform}>
          {/* Plump white garlic bulb with layered cloves */}
          <path d="M16 11V6.5" stroke="#A8A29E" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15.2 10.5C15.2 8 13.8 7 13 6" stroke="#84CC16" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M16 10.5C11 11.2 8 15 8.5 19.8C9 23.8 12.2 25.5 16 25.5C19.8 25.5 23 23.8 23.5 19.8C24 15 21 11.2 16 10.5Z"
            fill="#F8FAFC"
            stroke="#64748B"
            strokeWidth="1.3"
          />
          <path d="M13 12C11.2 15.5 11.2 21 13.4 24.8" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M19 12C20.8 15.5 20.8 21 18.6 24.8" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M16 11V25" stroke="#E2E8F0" strokeWidth="1.1" />
          <path d="M14.2 25.5L13.5 27.5M16 25.5V27.8M17.8 25.5L18.5 27.5" stroke="#A8A29E" strokeWidth="1" strokeLinecap="round" />
        </g>
      );

    case 'singkong':
      return (
        <g transform={transform}>
          {/* Crossed cassava tubers with creamy white cut tip */}
          <g transform="rotate(-24 16 17)">
            <rect x="6" y="13" width="19" height="7" rx="3.5" fill="#92400E" stroke="#451A03" strokeWidth="1.3" />
            <circle cx="22.5" cy="16.5" r="2.2" fill="#FEF3C7" />
          </g>
          <g transform="rotate(18 16 19)">
            <rect x="7" y="16" width="17" height="6.2" rx="3.1" fill="#B45309" stroke="#451A03" strokeWidth="1.3" />
            <path d="M11 19H20" stroke="#78350F" strokeWidth="1" />
          </g>
          <path d="M9 11L13 14" stroke="#65A30D" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'kacang_tanah':
      return (
        <g transform={transform}>
          {/* Peanut waisted pods */}
          <g transform="rotate(-30 16 16)">
            <path
              d="M9 16C9 12.5 12 11.5 14.5 13C15.5 13.5 16.5 13.5 17.5 13C20 11.5 23 12.5 23 16C23 19.5 20 20.5 17.5 19C16.5 18.5 15.5 18.5 14.5 19C12 20.5 9 19.5 9 16Z"
              fill="#D97706"
              stroke="#78350F"
              strokeWidth="1.3"
            />
            <path d="M12 14.5L20 17.5M12 17.5L20 14.5" stroke="#92400E" strokeWidth="0.9" opacity="0.6" />
          </g>
          <circle cx="21" cy="22" r="2.5" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
        </g>
      );

    case 'tomat_lokal':
      return (
        <g transform={transform}>
          {/* Plump red tomato with star calyx */}
          <circle cx="16" cy="17.5" r="9" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.3" />
          <path d="M16 7V11M12 10L16 12L20 10M13 13L16 11.5L19 13" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="12.5" cy="14.5" rx="2" ry="1.3" transform="rotate(-30 12.5 14.5)" fill="#FCA5A5" />
        </g>
      );

    case 'terong_ungu':
      return (
        <g transform={transform}>
          {/* Glossy curved purple eggplant */}
          <path
            d="M17 9C21 10 23 16 20 22C17 26.5 11 26 10 22C9 18 12 12 17 9Z"
            fill="#7E22CE"
            stroke="#3B0764"
            strokeWidth="1.3"
          />
          <path d="M14 10L17 7L20 11L17 12.5L14 10Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.1" />
          <ellipse cx="14" cy="18.5" rx="1.4" ry="3.4" transform="rotate(20 14 18.5)" fill="#D8B4FE" opacity="0.7" />
        </g>
      );

    case 'padi_sawah':
      return (
        <g transform={transform}>
          {/* Bound golden rice sheaf */}
          <path d="M13 26L11 12M16 26V9M19 26L21 12" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
          <rect x="12" y="20" width="8" height="2.4" rx="1" fill="#B45309" />
          <path d="M11 12C9 8 8 6 11 6C13 6 13 9 11 12Z" fill="#EAB308" stroke="#854D0E" strokeWidth="1" />
          <path d="M16 10C15 6 17 4 19 6C20 8 18 10 16 10Z" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
          <path d="M21 12C23 8 24 6 21 6C19 7 20 10 21 12Z" fill="#EAB308" stroke="#854D0E" strokeWidth="1" />
        </g>
      );

    case 'kangkung':
      return (
        <g transform={transform}>
          {/* Crisp bundle of hollow jade stems & arrowhead leaves */}
          <path d="M13 25L12 13M16 26V11M19 25L20 13" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
          <rect x="12" y="20.5" width="8" height="2" rx="1" fill="#F59E0B" />
          <path d="M12 6L7 15L12 13L15 15L12 6Z" fill="#22C55E" stroke="#065F46" strokeWidth="1.1" />
          <path d="M20 7L16 15L20 13.5L25 15L20 7Z" fill="#16A34A" stroke="#065F46" strokeWidth="1.1" />
        </g>
      );

    case 'talas':
      return (
        <g transform={transform}>
          {/* Purple-flecked taro corm + small heart leaf */}
          <ellipse cx="16" cy="19" rx="7" ry="6" fill="#7C3AED" stroke="#3B0764" strokeWidth="1.3" />
          <path d="M11 18H21M12 21.5H20" stroke="#DDD6FE" strokeWidth="1.1" opacity="0.65" />
          <path d="M16 13V8" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 9C19 5 24 7 22 11C20 12 17 11 16 9Z" fill="#22C55E" stroke="#064E3B" strokeWidth="1.1" />
        </g>
      );

    case 'kopi_arabika':
      return (
        <g transform={transform}>
          {/* Branch leaf & ripe ruby Arabica coffee cherries + roasted bean */}
          <path d="M16 7C19 5.5 23.5 7 22.5 10.5C20 12 17 10.5 16 7Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.1" />
          <path d="M16 8.5L13.5 13M16 8.5L18.5 13" stroke="#15803D" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12.5" cy="15.5" r="4.8" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.2" />
          <circle cx="19.5" cy="16.5" r="4.6" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.2" />
          <ellipse cx="11" cy="14" rx="1.2" ry="0.9" fill="#FCA5A5" />
          <ellipse cx="18" cy="15" rx="1.1" ry="0.8" fill="#FCA5A5" />
          <ellipse cx="16" cy="23.5" rx="5.2" ry="3.8" transform="rotate(-18 16 23.5)" fill="#78350F" stroke="#451A03" strokeWidth="1.2" />
          <path d="M13 24.5C15 22.5 17 24.5 19 22.5" stroke="#FEF3C7" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
        </g>
      );

    case 'tembakau_lokal':
      return (
        <g transform={transform}>
          {/* Layered broad sun-cured & fresh local tobacco leaves tied in bundle */}
          <path d="M15.5 6.5C10.5 10 8.5 16 11 23C14 21 16 16 15.5 6.5Z" fill="#65A30D" stroke="#365314" strokeWidth="1.2" />
          <path d="M17.5 6.5C22.5 10 24.5 16 22 23C19 21 17 16 17.5 6.5Z" fill="#84CC16" stroke="#365314" strokeWidth="1.2" />
          <path d="M16 8C13 12 12.5 18 16 24.5C19.5 18 19 12 16 8Z" fill="#A16207" stroke="#451A03" strokeWidth="1.2" />
          <path d="M16 10.5V23.5" stroke="#FEF3C7" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
          <rect x="13" y="23.2" width="6" height="2.4" rx="1" fill="#D97706" stroke="#78350F" strokeWidth="1" />
        </g>
      );

    default:
      return (
        <g transform={transform}>
          <circle cx="16" cy="17" r="8" fill="#22C55E" stroke="#14532D" strokeWidth="1.3" />
        </g>
      );
  }
}

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, size = 28 }) => {
  const item = ITEMS[itemId];
  if (!item) return null;

  if (item.toolKind === 'HOE') {
    // Cangkul: bottom-right to top-left ash handle + brass collar + wide perpendicular rectangular forged digging blade facing down-left
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {/* Handle shadow & wood shaft */}
        <path d="M26.5 26.5L10.5 10.5" stroke="#451A03" strokeWidth="5.4" strokeLinecap="round" />
        <path d="M26.5 26.5L10.5 10.5" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M25.5 25.5L11.5 11.5" stroke="#FBBF24" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
        {/* Broad flat steel digging blade (Cangkul) perpendicular to handle */}
        <path
          d="M13 10.5L5 17.5L11.5 24L18 15.5L13 10.5Z"
          fill="#64748B"
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Beveled sharpened cutting edge */}
        <path
          d="M5.8 17.6L11.4 23.1L13.1 20.9L7.7 15.9L5.8 17.6Z"
          fill="#F1F5F9"
        />
        {/* Brass collar & iron socket rivets */}
        <rect
          x="8.6"
          y="8.6"
          width="5.2"
          height="3.2"
          rx="1.2"
          transform="rotate(45 8.6 8.6)"
          fill="#F59E0B"
          stroke="#451A03"
          strokeWidth="1.2"
        />
        <circle cx="13.2" cy="14.5" r="1" fill="#E2E8F0" />
      </svg>
    );
  }
  if (item.toolKind === 'WATERING_CAN') {
    // Ember Siram (Gembor): rounded azure barrel + sweeping loop handle + tapered spout + flared golden rose nozzle & water droplets
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {/* Sweeping top-and-rear handle */}
        <path
          d="M8.5 22.5C4 22.5 4 14 8.5 14C9.2 7 18.5 6.5 19.5 13"
          stroke="#0C4A6E"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M8.5 22.5C4 22.5 4 14 8.5 14C9.2 7 18.5 6.5 19.5 13"
          stroke="#7DD3FC"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Tapered pouring spout */}
        <path
          d="M19.5 22.5L26.5 12L24.5 10.5L18.5 18.5Z"
          fill="#38BDF8"
          stroke="#0C4A6E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Main can body */}
        <path
          d="M8.5 13.5H20.5V25C20.5 26.4 19.4 27.5 18 27.5H11C9.6 27.5 8.5 26.4 8.5 25V13.5Z"
          fill="#0284C7"
          stroke="#0C4A6E"
          strokeWidth="1.5"
        />
        {/* Water fill rim & vertical sheen */}
        <ellipse cx="14.5" cy="13.5" rx="5.2" ry="1.6" fill="#075985" stroke="#BAE6FD" strokeWidth="1" />
        <rect x="10.5" y="16.5" width="2.2" height="8" rx="1.1" fill="#7DD3FC" opacity="0.65" />
        {/* Flared brass sprinkler rose head */}
        <path
          d="M23.8 10.2L27 7.5L28.8 11.8L25.6 13.5Z"
          fill="#F59E0B"
          stroke="#78350F"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Crisp water droplets */}
        <circle cx="29.2" cy="14.2" r="1.1" fill="#7DD3FC" />
        <circle cx="28" cy="17.5" r="1" fill="#BAE6FD" />
      </svg>
    );
  }
  if (item.toolKind === 'AXE') {
    // Kapak: dark walnut curved handle + crimson leather pommel + heavy dark-polled flared wedge steel head facing right
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {/* Curved hickory shaft */}
        <path d="M6.5 26.5C10.5 22 15.5 16.5 20.5 10" stroke="#291509" strokeWidth="5.4" strokeLinecap="round" />
        <path d="M6.5 26.5C10.5 22 15.5 16.5 20.5 10" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
        {/* Crimson leather grip wrap at pommel */}
        <path d="M5.8 27.2L9.8 22.8" stroke="#7F1D1D" strokeWidth="5.2" strokeLinecap="round" />
        <path d="M6 27L9.6 23" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
        {/* Dark forged hammer poll (back block) */}
        <path
          d="M14.2 9.2L18 6L21 9.2L17.2 12.4Z"
          fill="#334155"
          stroke="#0F172A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Heavy flared wedge axe blade */}
        <path
          d="M17.2 8.2C21.8 6.8 27.5 11.2 26 19.5C22 17 19.2 14.5 16.6 12Z"
          fill="#CBD5E1"
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Gleaming curved cutting bit & forge collar accent */}
        <path d="M23.5 10C25.6 12.4 25.8 15.5 25 18.2" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M17.4 9.6L19.8 12.2" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (item.toolKind === 'SCYTHE') {
    // Sabit: upright emerald-wrapped grip + gold ferrule + sweeping large crescent C-hook harvest blade across the top
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {/* Compact upright-tilted emerald grip handle */}
        <path d="M9.5 27.5L13 18" stroke="#052E16" strokeWidth="5.4" strokeLinecap="round" />
        <path d="M9.5 27.5L13 18" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M9.5 25L12.5 26M10.8 21.8L13.6 22.8" stroke="#052E16" strokeWidth="1.1" strokeLinecap="round" />
        {/* Dramatic sweeping crescent harvest blade */}
        <path
          d="M12.5 18.2C6.5 14.5 7.5 5.5 16.8 4.4C24.2 3.5 28.5 9.2 26.8 17C23.8 11.8 20 9.4 15.8 10.2C12.2 11 12.2 15 14.2 17.5Z"
          fill="#E2E8F0"
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Dark tempered outer spine ridge */}
        <path
          d="M11.6 16.4C8.4 13 9.4 6.8 16.6 5.6C21.5 4.8 25 7.4 26.2 12"
          stroke="#0F766E"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Gleaming inner cutting arc */}
        <path
          d="M15.4 10.1C19.8 9.2 23.2 11 25.6 14.5"
          stroke="#FFFFFF"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Gold brass ferrule collar */}
        <rect
          x="10.4"
          y="16.2"
          width="5.2"
          height="3"
          rx="1.2"
          transform="rotate(20 10.4 16.2)"
          fill="#F59E0B"
          stroke="#78350F"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Illustrated Kraft Seed Packets with Crop Emblem
  if (item.category === 'SEED') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <rect x="6" y="4.5" width="20" height="23" rx="3" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.5" />
        <path d="M6.5 8.5H25.5" stroke="#B45309" strokeWidth="1.1" strokeDasharray="2 1.5" />
        <rect x="8.5" y="10.5" width="15" height="14.5" rx="2" fill="#FFFBEB" stroke={item.iconColor} strokeWidth="1" />
        {item.cropId ? renderCropEmblem(item.cropId, 0.56, 7.1, 8.8) : null}
      </svg>
    );
  }

  // Harvested Seasonal Crops
  if (item.category === 'CROP' && item.cropId) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {renderCropEmblem(item.cropId)}
      </svg>
    );
  }

  // Orchard Perennial Fruits (Kebun Atas)
  if (item.id === 'buah_mangga') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path
          d="M16 7C21 7 25 11 24 18C23 24 18 27 13 25C9 23.5 8 18 10 13C11.5 9.5 13.5 7 16 7Z"
          fill="#F59E0B"
          stroke="#78350F"
          strokeWidth="1.3"
        />
        <path d="M12 11C15 8.5 20 9.5 21.5 13.5C18.5 14 14 14 12 11Z" fill="#EF4444" opacity="0.7" />
        <path d="M16 7C18 4 22 4.5 22 7C20 8 17.5 8 16 7Z" fill="#16A34A" stroke="#14532D" strokeWidth="1" />
        <ellipse cx="12.5" cy="16" rx="1.4" ry="2.8" transform="rotate(-15 12.5 16)" fill="#FEF3C7" opacity="0.7" />
      </svg>
    );
  }

  if (item.id === 'buah_durian') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M16 4V8" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        {/* Spiky shell */}
        <path
          d="M16 7L19 9.5L22.5 9L23 13L26 15.5L23.8 18.5L25 22L21.5 23.5L19.5 26.5L16 25.2L12.5 26.5L10.5 23.5L7 22L8.2 18.5L6 15.5L9 13L9.5 9L13 9.5L16 7Z"
          fill="#CA8A04"
          stroke="#422006"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <ellipse cx="16" cy="17" rx="5.5" ry="6.2" fill="#EAB308" opacity="0.55" />
        <path d="M13 14L15 16M18 14L19 16M15 20L17 21" stroke="#422006" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (item.id === 'kelapa_gading') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <ellipse cx="16" cy="18" rx="8.5" ry="9" fill="#FACC15" stroke="#854D0E" strokeWidth="1.3" />
        <path d="M11 10.5L16 6.5L21 10.5L16 12L11 10.5Z" fill="#15803D" stroke="#052E16" strokeWidth="1.1" />
        <ellipse cx="12.5" cy="15.5" rx="1.6" ry="3" transform="rotate(-15 12.5 15.5)" fill="#FEF9C3" opacity="0.7" />
      </svg>
    );
  }

  if (item.id === 'buah_kalabas') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M16 5V9" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 8C19 5.5 23 6.5 21 9.5C19 10 17 9.5 16 8Z" fill="#15803D" stroke="#052E16" strokeWidth="1" />
        <ellipse cx="16" cy="18.5" rx="9" ry="9.5" fill="#65A30D" stroke="#1A2E05" strokeWidth="1.4" />
        <path d="M10.5 17C10.5 21 12.5 24.5 16 26" stroke="#3F6212" strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
        <ellipse cx="12.5" cy="14.5" rx="2.1" ry="1.3" transform="rotate(-28 12.5 14.5)" fill="#ECFCCB" opacity="0.8" />
      </svg>
    );
  }

  if (item.weaponKind === 'SWORD') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M7 25L12 20" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M9.5 17.5L14.5 22.5" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M12.5 19.5L23.5 6.5L26 6L25.5 8.5L14.5 21.5L12.5 19.5Z"
          fill="#38BDF8"
          stroke="#0F172A"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M14.5 19L24 8" stroke="#E0F2FE" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (item.weaponKind === 'RIFLE') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M5 21L11 17L13 19.5L8.5 24L5 21Z" fill="#78350F" stroke="#29170B" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10.5 16.5L25 8L27 10.5L12.5 19L10.5 16.5Z" fill="#334155" stroke="#0F172A" strokeWidth="1.3" strokeLinejoin="round" />
        <rect x="14" y="13" width="5" height="2.4" rx="0.8" transform="rotate(-30 14 13)" fill="#F59E0B" />
        <path d="M14 12.5L18.5 10" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // River Fish Icons
  if (item.id === 'ikan_wader') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M23 16L28 11V21L23 16Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.2" strokeLinejoin="round" />
        <ellipse cx="14.5" cy="16" rx="9" ry="4.8" fill="#CBD5E1" stroke="#334155" strokeWidth="1.3" />
        <path d="M8 14.5C12 12.5 18 12.5 21 15" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="9.2" cy="15.2" r="1.2" fill="#0F172A" />
      </svg>
    );
  }

  if (item.id === 'ikan_lele') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M23 16L28.5 11.5V20.5L23 16Z" fill="#475569" stroke="#0F172A" strokeWidth="1.2" strokeLinejoin="round" />
        <path
          d="M6 16C6 11.5 12 10.5 19 12C22 12.8 24 14.5 24 16C24 17.5 22 19.2 19 20C12 21.5 6 20.5 6 16Z"
          fill="#334155"
          stroke="#0F172A"
          strokeWidth="1.3"
        />
        <path d="M10 19.5C14 20.5 18 20 21 18.5" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
        {/* Catfish whiskers */}
        <path d="M7 14.5L3.5 11.5M6.5 16.5L3 16.5M7 18.2L4 21" stroke="#0F172A" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="9.2" cy="15" r="1.2" fill="#FDE047" />
      </svg>
    );
  }

  if (item.id === 'ikan_tomang') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M22.5 16L29 10V22L22.5 16Z" fill="#0F766E" stroke="#042F2E" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M12 11.2C15 8.5 19 8.5 21.5 11.5" fill="#14B8A6" stroke="#042F2E" strokeWidth="1.1" />
        <ellipse cx="14.5" cy="16.2" rx="9.8" ry="5.6" fill="#0D9488" stroke="#042F2E" strokeWidth="1.4" />
        {/* Signature Tomang stripes & orange belly accent */}
        <path d="M11 12.2L12.5 16.5M15 11.5L16.5 16.8M19 12.2L20 16.5" stroke="#134E4A" strokeWidth="2" strokeLinecap="round" />
        <path d="M9 19.5C13 21.2 18 21 21 19" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8.8" cy="15" r="1.4" fill="#FDE047" stroke="#042F2E" strokeWidth="0.6" />
      </svg>
    );
  }

  // Forest Forageables
  if (item.id === 'jamur_liar') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <rect x="13" y="16" width="6" height="10" rx="2" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.3" />
        <path d="M6 17C6 10 10.5 7 16 7C21.5 7 26 10 26 17H6Z" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
        <circle cx="12" cy="12" r="1.8" fill="#FEF3C7" />
        <circle cx="19" cy="11" r="1.4" fill="#FEF3C7" />
        <circle cx="16" cy="14.5" r="1.2" fill="#FEF3C7" />
      </svg>
    );
  }

  if (item.id === 'daun_herbal') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M16 26V12" stroke="#065F46" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M16 14C10 14 7 9 9 6C13 6 16 9 16 14Z" fill="#34D399" stroke="#065F46" strokeWidth="1.2" />
        <path d="M16 14C22 14 25 9 23 6C19 6 16 9 16 14Z" fill="#10B981" stroke="#065F46" strokeWidth="1.2" />
        <path d="M16 21C10 21 8 17 10 15C13 15 15 18 16 21Z" fill="#10B981" stroke="#065F46" strokeWidth="1.1" />
        <path d="M16 21C22 21 24 17 22 15C19 15 17 18 16 21Z" fill="#059669" stroke="#065F46" strokeWidth="1.1" />
        <circle cx="16" cy="6.5" r="1.6" fill="#FEF08A" />
      </svg>
    );
  }

  if (item.id === 'akar_ginseng') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M16 13V6" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
        <circle cx="14" cy="6" r="1.7" fill="#EF4444" />
        <circle cx="18" cy="6" r="1.7" fill="#EF4444" />
        <path
          d="M14 13H18L19 19L22 25L18 22L16 27L14 22L10 25L13 19L14 13Z"
          fill="#FBBF24"
          stroke="#78350F"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (item.id === 'pupuk_kompos') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M9 11H23L25 26H7L9 11Z" fill="#78350F" stroke="#451A03" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M11 11L13 7H19L21 11" fill="#92400E" stroke="#451A03" strokeWidth="1.3" />
        <path d="M16 22V15M16 17C14 15 12 15 12 17C12 18.5 14 19 16 18M16 17C18 15 20 15 20 17C20 18.5 18 19 16 18" stroke="#A3E635" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  if (item.id === 'kayu_hutan') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <rect x="5" y="11" width="22" height="10" rx="3" fill="#92400E" stroke="#FDE68A" strokeWidth="1.2" />
        <circle cx="24" cy="16" r="3" fill="#FDE68A" />
      </svg>
    );
  }

  if (item.id === 'batu_alam') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M7 21L11 10L21 9L26 19L19 24H10L7 21Z" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="1.3" />
      </svg>
    );
  }

  // Vending Machine TMD — Makanan
  if (item.id === 'roti_tawar') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M6.5 13C6.5 9.2 9.8 7 16 7C22.2 7 25.5 9.2 25.5 13C25.5 14.5 24.4 15.6 23.5 16.2V25H8.5V16.2C7.6 15.6 6.5 14.5 6.5 13Z" fill="#D97706" stroke="#78350F" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M8.5 13C8.5 10.4 11 8.8 16 8.8C21 8.8 23.5 10.4 23.5 13C23.5 14.1 22.7 14.8 22 15.2V23.4H10V15.2C9.3 14.8 8.5 14.1 8.5 13Z" fill="#FEF3C7" />
        <line x1="12" y1="15" x2="20" y2="15" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="12" y1="18.5" x2="20" y2="18.5" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (item.id === 'kebab_turki') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <g transform="rotate(-24 16 16)">
          <rect x="7" y="10" width="18" height="12" rx="4.5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.3" />
          <path d="M9 10.5C11 7.5 14 7.5 16 10C18 7.5 21 8 23 10.5" fill="#22C55E" stroke="#14532D" strokeWidth="1.1" strokeLinejoin="round" />
          <circle cx="13" cy="9.5" r="1.4" fill="#EF4444" />
          <circle cx="19" cy="9.8" r="1.3" fill="#7C2D12" />
          <path d="M9 17H23" stroke="#D97706" strokeWidth="1.2" strokeDasharray="2 2" />
          <path d="M8 20H24L22.5 24H9.5L8 20Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.1" />
        </g>
      </svg>
    );
  }

  if (item.id === 'hamburger_beef') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M6.5 14.5C6.5 9.5 10.5 7 16 7C21.5 7 25.5 9.5 25.5 14.5H6.5Z" fill="#D97706" stroke="#78350F" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="12" cy="10.2" r="0.8" fill="#FEF3C7" />
        <circle cx="16.5" cy="9.4" r="0.8" fill="#FEF3C7" />
        <circle cx="20.5" cy="10.8" r="0.8" fill="#FEF3C7" />
        <path d="M5.5 15.8C8 14.5 10.5 17 13.5 15.8C16.5 14.5 19 17 22 15.8C24 14.8 25.5 16 26.5 16" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" />
        <polygon points="7,17.2 25,17.2 18,20.5 13,18.2" fill="#FACC15" />
        <rect x="6.5" y="18.5" width="19" height="3.8" rx="1.8" fill="#7C2D12" stroke="#451A03" strokeWidth="1.2" />
        <path d="M7 22.5H25V24.5C25 25.6 24 26.2 22.8 26.2H9.2C8 26.2 7 25.6 7 24.5V22.5Z" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
      </svg>
    );
  }

  if (item.id === 'sushi_roll') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <ellipse cx="16" cy="20.5" rx="10.5" ry="5.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.3" />
        <ellipse cx="16" cy="13.5" rx="10.5" ry="5.5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.4" />
        <ellipse cx="16" cy="13.5" rx="5.2" ry="2.7" fill="#F97316" />
        <circle cx="14" cy="13.2" r="1.2" fill="#22C55E" />
        <circle cx="18.2" cy="13.8" r="1.1" fill="#FACC15" />
        <path d="M6.2 14.5V20M25.8 14.5V20" stroke="#1E293B" strokeWidth="1.6" />
      </svg>
    );
  }

  if (item.id === 'ramen_hangat') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M12 6C11.5 4.5 13 3.5 12.5 2.5M16.5 6C16 4.5 17.5 3.5 17 2.5M21 6C20.5 4.5 22 3.5 21.5 2.5" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        <path d="M21 8.5L28 6M22 10.5L28.5 9" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="16" cy="14" rx="10.5" ry="4.2" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
        <path d="M10 13.5C12.5 12 19.5 12 22 13.5" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="12.5" cy="13" rx="2.4" ry="1.6" fill="#FFFFFF" />
        <circle cx="12.5" cy="13" r="0.9" fill="#F59E0B" />
        <circle cx="19.5" cy="12.8" r="1.8" fill="#EF4444" />
        <path d="M5.5 14.2C6 22 10.2 26 16 26C21.8 26 26 22 26.5 14.2H5.5Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.3" strokeLinejoin="round" />
        <rect x="11.5" y="25.5" width="9" height="2" rx="0.8" fill="#991B1B" />
      </svg>
    );
  }

  // Vending Machine TMD — Minuman
  if (item.id === 'chocolatos_boba') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M18.5 4L16.5 10" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M9.5 10H22.5L20.8 26.5H11.2L9.5 10Z" fill="#78350F" stroke="#451A03" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10.1 13H21.9L21.3 18.5H10.7L10.1 13Z" fill="#92400E" />
        <ellipse cx="16" cy="10" rx="6.6" ry="1.6" fill="#E2E8F0" stroke="#451A03" strokeWidth="1" />
        <circle cx="13" cy="23.5" r="1.4" fill="#1C1917" />
        <circle cx="16.2" cy="24.2" r="1.4" fill="#1C1917" />
        <circle cx="19" cy="23.2" r="1.4" fill="#1C1917" />
        <circle cx="14.6" cy="21.2" r="1.3" fill="#1C1917" />
        <circle cx="17.8" cy="21" r="1.3" fill="#1C1917" />
      </svg>
    );
  }

  if (item.id === 'hot_espresso') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M13 8C12.5 6.5 14 5.5 13.5 4.2M18 8C17.5 6.5 19 5.5 18.5 4.2" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        <path d="M8.5 12.5H21.5L19.8 23.5H10.2L8.5 12.5Z" fill="#F8FAFC" stroke="#334155" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M21.2 14.5H23.2C24.4 14.5 25 15.6 25 17C25 18.4 24.3 19.5 23 19.5H20.5" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="15" cy="12.5" rx="6.5" ry="1.8" fill="#451A03" stroke="#334155" strokeWidth="1.1" />
        <ellipse cx="15" cy="12.5" rx="4.5" ry="1.1" fill="#B45309" opacity="0.85" />
        <ellipse cx="15" cy="25.2" rx="8.5" ry="1.8" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
      </svg>
    );
  }

  if (item.id === 'iced_americano') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M18.5 4L16.5 9.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        <path d="M9.5 9.5H22.5L20.8 26.5H11.2L9.5 9.5Z" fill="#292524" stroke="#0F172A" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10.3 13H21.7L21.2 18H10.8L10.3 13Z" fill="#451A03" opacity="0.85" />
        <rect x="12" y="13.5" width="3.5" height="3.5" rx="0.7" fill="#BAE6FD" opacity="0.85" />
        <rect x="16.5" y="15.5" width="3.3" height="3.3" rx="0.7" fill="#E0F2FE" opacity="0.8" />
        <ellipse cx="16" cy="9.5" rx="6.5" ry="1.6" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1" />
      </svg>
    );
  }

  if (item.id === 'milkshake_segar') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M19 4L17 9" stroke="#F43F5E" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M11 11.5C11 8.5 13.2 7 16 7C18.8 7 21 8.5 21 11.5H11Z" fill="#FFF1F2" stroke="#BE185D" strokeWidth="1.2" />
        <circle cx="16" cy="6.2" r="1.9" fill="#E11D48" />
        <path d="M9.5 11.5H22.5L20.5 26.5H11.5L9.5 11.5Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10.4 15H21.6L21 20.5H11L10.4 15Z" fill="#FBCFE8" opacity="0.85" />
      </svg>
    );
  }

  if (item.id === 'hot_cappuccino') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M12.5 7.5C12 6 13.5 5 13 3.5M17.5 7.5C17 6 18.5 5 18 3.5" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        <path d="M8 12H22L20.2 24H9.8L8 12Z" fill="#92400E" stroke="#451A03" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M21.5 14H23.5C24.8 14 25.5 15.2 25.5 16.8C25.5 18.4 24.7 19.5 23.2 19.5H20.8" stroke="#451A03" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="15" cy="11.5" rx="7" ry="2.4" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.1" />
        <circle cx="15" cy="11.5" r="1.4" fill="#B45309" opacity="0.7" />
        <ellipse cx="15" cy="25.5" rx="9" ry="1.8" fill="#D6D3D1" stroke="#57534E" strokeWidth="1.1" />
      </svg>
    );
  }

  if (item.id === 'iced_matcha') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M18.5 4L16.5 9.5" stroke="#15803D" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M9.5 9.5H22.5L20.8 26.5H11.2L9.5 9.5Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M10.7 18.5H21.3L20.8 26.5H11.2L10.7 18.5Z" fill="#F8FAFC" opacity="0.88" />
        <rect x="12.5" y="11.5" width="3.2" height="3.2" rx="0.6" fill="#DCFCE7" opacity="0.8" />
        <rect x="16.5" y="13.5" width="3" height="3" rx="0.6" fill="#DCFCE7" opacity="0.8" />
        <ellipse cx="16" cy="9.5" rx="6.5" ry="1.6" fill="#E2E8F0" stroke="#14532D" strokeWidth="1" />
      </svg>
    );
  }

  if (item.id === 'hot_mocca') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <path d="M13 7.5C12.5 6 14 5 13.5 3.5M18 7.5C17.5 6 19 5 18.5 3.5" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        <path d="M8.5 11.5H21.5L20 25H10L8.5 11.5Z" fill="#7C2D12" stroke="#451A03" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M21 14H23.2C24.5 14 25 15.2 25 16.8C25 18.4 24.4 19.5 23 19.5H20.5" stroke="#451A03" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="15" cy="11" rx="6.6" ry="2.2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.1" />
        <path d="M12 11C13.5 10 16.5 12 18 11" stroke="#451A03" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  // Vending Machine TMD — Rokok Putihan
  if (
    item.id === 'rokok_camel' ||
    item.id === 'rokok_dunhill' ||
    item.id === 'rokok_lucky_strike' ||
    item.id === 'rokok_esse' ||
    item.id === 'rokok_mild_seven' ||
    item.id === 'rokok_marlboro'
  ) {
    const packTopColor =
      item.id === 'rokok_marlboro'
        ? '#EF4444'
        : item.id === 'rokok_dunhill'
        ? '#B91C1C'
        : item.id === 'rokok_lucky_strike'
        ? '#DC2626'
        : item.id === 'rokok_camel'
        ? '#EAB308'
        : item.id === 'rokok_esse'
        ? '#0284C7'
        : '#1D4ED8';
    const isSlim = item.id === 'rokok_esse';
    const packX = isSlim ? 9.5 : 8;
    const packW = isSlim ? 13 : 16;

    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        {/* Cigarette stick protruding cleanly */}
        <rect x="19" y="4.5" width="3.2" height="7" rx="0.8" fill="#F8FAFC" stroke="#475569" strokeWidth="0.9" />
        <rect x="19" y="4.5" width="3.2" height="2.2" rx="0.5" fill="#F59E0B" />
        {/* White/colored flip-top pack */}
        <rect x={packX} y="8.5" width={packW} height="18.5" rx="2.2" fill="#F8FAFC" stroke="#334155" strokeWidth="1.3" />
        <path d={`M${packX} 10.7C${packX} 9.5 ${packX + 1} 8.5 ${packX + 2.2} 8.5H${packX + packW - 2.2}C${packX + packW - 1} 8.5 ${packX + packW} 9.5 ${packX + packW} 10.7V15.5H${packX}V10.7Z`} fill={packTopColor} />
        <line x1={packX} y1="15.5" x2={packX + packW} y2="15.5" stroke="#1E293B" strokeWidth="1" />
        {item.id === 'rokok_lucky_strike' ? (
          <circle cx="16" cy="20.5" r="3.4" fill="#DC2626" stroke="#1E293B" strokeWidth="0.9" />
        ) : item.id === 'rokok_marlboro' ? (
          <polygon points="8.5,15.5 16,11.2 23.5,15.5" fill="#F8FAFC" />
        ) : (
          <rect x={packX + 3.2} y="18.8" width={packW - 6.4} height="4.2" rx="1" fill={packTopColor} opacity="0.9" />
        )}
      </svg>
    );
  }

  // Fallback
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <circle cx="16" cy="17" r="8.5" fill={item.iconColor} stroke="#1C1917" strokeWidth="1.2" />
      <path d="M16 8C19 5 23 6 21 10C19 10 17 10 16 8Z" fill={item.accentColor} />
    </svg>
  );
};
