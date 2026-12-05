import React from 'react';
import { EDITORIAL_TOKENS } from '../theme/editorial';
import { TimelineDocument } from '../types/timeline';
import { LayoutCard, TimelineLayout } from '../engine/layout';

interface TimelineCanvasProps {
  layout: TimelineLayout;
  doc: TimelineDocument;
  hoveredEventId: string | null;
  selectedEventId: string | null;
  onCardHover: (card: LayoutCard, anchorRect: DOMRect) => void;
  onCardLeave: () => void;
  onCardClick: (card: LayoutCard) => void;
  onHeaderClick: () => void;
  onLegendClick: (categoryId: string) => void;
}

export const TimelineCanvas: React.FC<TimelineCanvasProps> = ({
  layout,
  doc,
  hoveredEventId,
  selectedEventId,
  onCardHover,
  onCardLeave,
  onCardClick,
  onHeaderClick,
  onLegendClick,
}) => {
  const { width, height, header, axis, lanes, cards, orientation } = layout;

  return (
    <div className="w-full overflow-x-auto pb-10 pt-4 px-4 sm:px-8">
      <div
        className="relative mx-auto w-fit bg-[#FAF8F4] border border-[#E6E1D8] rounded-xl shadow-[0_6px_30px_-12px_rgba(28,25,23,0.08)]"
        style={{ width: `${width}px`, minWidth: `${width}px` }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block select-none"
          role="img"
          aria-label={doc.profile.name || 'CV Timeline'}
        >
          <rect x={0} y={0} width={width} height={height} rx={12} fill={EDITORIAL_TOKENS.paper} />

          {/* Clickable Editorial Header */}
          <g
            onClick={onHeaderClick}
            className="cursor-pointer group"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onHeaderClick();
              }
            }}
          >
            <rect
              x={28}
              y={22}
              width={Math.min(width - 56, 740)}
              height={Math.max(50, header.dividerY - 34)}
              rx={8}
              fill="transparent"
              className="group-hover:fill-[#F4EFE6]/70 transition-colors"
            />
            {header.nameLines.map((line, idx) => (
              <text
                key={`name-${idx}`}
                x={line.x}
                y={line.y}
                fontFamily={line.fontFamily}
                fontSize={line.fontSize}
                fontWeight={line.fontWeight}
                fill={line.fill}
              >
                {line.text}
              </text>
            ))}
            {header.headlineLine && (
              <text
                x={header.headlineLine.x}
                y={header.headlineLine.y}
                fontFamily={header.headlineLine.fontFamily}
                fontSize={header.headlineLine.fontSize}
                fontWeight={header.headlineLine.fontWeight}
                fill={header.headlineLine.fill}
              >
                {header.headlineLine.text}
              </text>
            )}
            {header.linkItems.map((link, idx) => (
              <g key={`link-${idx}`}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="hover:underline"
                >
                  <text
                    x={link.x}
                    y={link.y}
                    fontFamily={EDITORIAL_TOKENS.sansFont}
                    fontSize={11.5}
                    fontWeight={500}
                    fill="#2B4C7E"
                  >
                    {link.label}
                  </text>
                </a>
                {idx < header.linkItems.length - 1 &&
                  header.linkItems[idx + 1].y === link.y && (
                    <text
                      x={link.x + link.width + 6}
                      y={link.y}
                      fontFamily={EDITORIAL_TOKENS.sansFont}
                      fontSize={11.5}
                      fontWeight={400}
                      fill={EDITORIAL_TOKENS.inkMuted}
                    >
                      ·
                    </text>
                  )}
              </g>
            ))}
            {header.summaryLines.map((line, idx) => (
              <text
                key={`sum-${idx}`}
                x={line.x}
                y={line.y}
                fontFamily={line.fontFamily}
                fontSize={line.fontSize}
                fontWeight={line.fontWeight}
                fill={line.fill}
              >
                {line.text}
              </text>
            ))}
            {header.languagesLines.map((line, idx) => (
              <text
                key={`lang-${idx}`}
                x={line.x}
                y={line.y}
                fontFamily={line.fontFamily}
                fontSize={line.fontSize}
                fontWeight={line.fontWeight}
                fill={line.fill}
              >
                {line.text}
              </text>
            ))}
          </g>

          {/* Interactive Legend */}
          <g>
            {header.legendItems.map((item) => (
              <g
                key={item.categoryId}
                onClick={() => onLegendClick(item.categoryId)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-pressed={item.visible}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLegendClick(item.categoryId);
                  }
                }}
                style={{ opacity: item.visible ? 1 : 0.52 }}
              >
                <rect
                  x={item.x - 4}
                  y={item.y - 14}
                  width={item.width + 6}
                  height={20}
                  rx={4}
                  fill="transparent"
                />
                <circle
                  cx={item.x + 5}
                  cy={item.y - 4}
                  r={4}
                  fill={item.visible ? item.color : 'transparent'}
                  stroke={item.color}
                  strokeWidth={1.5}
                />
                <text
                  x={item.x + 14}
                  y={item.y}
                  fontFamily={EDITORIAL_TOKENS.sansFont}
                  fontSize={11.5}
                  fontWeight={500}
                  fill={item.visible ? EDITORIAL_TOKENS.inkSecondary : EDITORIAL_TOKENS.inkMuted}
                  textDecoration={item.visible ? 'none' : 'line-through'}
                >
                  {item.label}
                </text>
              </g>
            ))}
          </g>

          <line
            x1={40}
            y1={header.dividerY}
            x2={width - 40}
            y2={header.dividerY}
            stroke={EDITORIAL_TOKENS.hairlineStrong}
            strokeWidth={1}
          />

          {/* Time Axis & Grid */}
          <g>
            {orientation === 'vertical' ? (
              <>
                {axis.ticks.map((tick) => (
                  <g key={`tick-${tick.year}`}>
                    <line
                      x1={axis.gridStart}
                      y1={tick.pos}
                      x2={axis.gridEnd}
                      y2={tick.pos}
                      stroke={EDITORIAL_TOKENS.hairline}
                      strokeWidth={1}
                    />
                    <text
                      x={axis.gridStart - 10}
                      y={tick.pos + 4}
                      textAnchor="end"
                      fontFamily={EDITORIAL_TOKENS.sansFont}
                      fontSize={11}
                      fontWeight={500}
                      fill={EDITORIAL_TOKENS.inkMuted}
                      className="tabular-nums"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}
                {axis.breaks.map((brk) => (
                  <g key={`brk-${brk.startYear}`}>
                    <rect
                      x={axis.gridStart}
                      y={brk.startPos}
                      width={axis.gridEnd - axis.gridStart}
                      height={brk.endPos - brk.startPos}
                      fill={EDITORIAL_TOKENS.paperWarm}
                    />
                    <text
                      x={axis.gridStart - 10}
                      y={brk.midPos + 4}
                      textAnchor="end"
                      fontFamily={EDITORIAL_TOKENS.sansFont}
                      fontSize={10.5}
                      fontWeight={600}
                      fill={EDITORIAL_TOKENS.inkMuted}
                    >
                      //
                    </text>
                  </g>
                ))}
              </>
            ) : (
              <>
                <line
                  x1={axis.x}
                  y1={axis.y + 22}
                  x2={axis.x + axis.length}
                  y2={axis.y + 22}
                  stroke={EDITORIAL_TOKENS.hairlineStrong}
                  strokeWidth={1}
                />
                {axis.ticks.map((tick) => (
                  <g key={`tick-${tick.year}`}>
                    <line
                      x1={tick.pos}
                      y1={axis.y + 22}
                      x2={tick.pos}
                      y2={axis.gridEnd}
                      stroke={EDITORIAL_TOKENS.hairline}
                      strokeWidth={1}
                    />
                    <text
                      x={tick.pos}
                      y={axis.y + 15}
                      textAnchor="middle"
                      fontFamily={EDITORIAL_TOKENS.sansFont}
                      fontSize={11}
                      fontWeight={500}
                      fill={EDITORIAL_TOKENS.inkMuted}
                      className="tabular-nums"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}
                {axis.breaks.map((brk) => (
                  <g key={`brk-${brk.startYear}`}>
                    <rect
                      x={brk.startPos}
                      y={axis.gridStart}
                      width={brk.endPos - brk.startPos}
                      height={axis.gridEnd - axis.gridStart}
                      fill={EDITORIAL_TOKENS.paperWarm}
                    />
                    <text
                      x={brk.midPos}
                      y={axis.y + 15}
                      textAnchor="middle"
                      fontFamily={EDITORIAL_TOKENS.sansFont}
                      fontSize={10.5}
                      fontWeight={600}
                      fill={EDITORIAL_TOKENS.inkMuted}
                    >
                      //
                    </text>
                  </g>
                ))}
              </>
            )}
          </g>

          {/* Category Lanes */}
          <g>
            {lanes.map((lane, idx) =>
              orientation === 'vertical' ? (
                <g key={lane.category.id}>
                  <circle cx={lane.x + 5} cy={lane.y + 10} r={4} fill={lane.colors.accent} />
                  <text
                    x={lane.x + 14}
                    y={lane.y + 14}
                    fontFamily={EDITORIAL_TOKENS.sansFont}
                    fontSize={11.5}
                    fontWeight={700}
                    letterSpacing="0.6"
                    fill={EDITORIAL_TOKENS.ink}
                  >
                    {lane.category.label.toUpperCase()}
                  </text>
                  {idx > 0 && (
                    <line
                      x1={lane.x - 12}
                      y1={lane.y}
                      x2={lane.x - 12}
                      y2={lane.y + lane.height}
                      stroke={EDITORIAL_TOKENS.hairline}
                      strokeWidth={1}
                    />
                  )}
                </g>
              ) : (
                <g key={lane.category.id}>
                  {idx > 0 && (
                    <line
                      x1={lane.x}
                      y1={lane.y}
                      x2={lane.x + lane.width}
                      y2={lane.y}
                      stroke={EDITORIAL_TOKENS.hairline}
                      strokeWidth={1}
                    />
                  )}
                  <circle cx={lane.x + 5} cy={lane.y + 23} r={4} fill={lane.colors.accent} />
                  <text
                    x={lane.x + 15}
                    y={lane.y + 27}
                    fontFamily={EDITORIAL_TOKENS.sansFont}
                    fontSize={11.5}
                    fontWeight={700}
                    fill={EDITORIAL_TOKENS.ink}
                  >
                    {lane.category.label}
                  </text>
                  <text
                    x={lane.x + 15}
                    y={lane.y + 43}
                    fontFamily={EDITORIAL_TOKENS.sansFont}
                    fontSize={10.5}
                    fontWeight={400}
                    fill={EDITORIAL_TOKENS.inkMuted}
                  >
                    {doc.locale === 'es'
                      ? `${lane.eventCount} ${lane.eventCount === 1 ? 'hito' : 'hitos'}`
                      : `${lane.eventCount} ${lane.eventCount === 1 ? 'item' : 'items'}`}
                  </text>
                </g>
              )
            )}
          </g>

          {/* Event Cards */}
          <g>
            {cards.map((card) => {
              const isHovered = hoveredEventId === card.event.id;
              const isSelected = selectedEventId === card.event.id;
              return (
                <g
                  key={card.event.id}
                  className="cursor-pointer transition-opacity"
                  onMouseEnter={(e) =>
                    onCardHover(card, (e.currentTarget as SVGGElement).getBoundingClientRect())
                  }
                  onMouseLeave={onCardLeave}
                  onClick={() => onCardClick(card)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCardClick(card);
                    }
                  }}
                >
                  <rect
                    x={card.x}
                    y={card.y}
                    width={card.width}
                    height={card.height}
                    rx={4}
                    ry={4}
                    fill={isHovered || isSelected ? '#FFFFFF' : card.colors.cardFill}
                    stroke={
                      isHovered || isSelected ? card.colors.accent : card.colors.cardBorder
                    }
                    strokeWidth={isSelected ? 1.75 : isHovered ? 1.4 : 1}
                  />
                  {card.extensionBar && card.extensionBar.width > 0 && (
                    <rect
                      x={card.extensionBar.x}
                      y={card.extensionBar.y}
                      width={card.extensionBar.width}
                      height={card.extensionBar.height}
                      rx={1.5}
                      ry={1.5}
                      fill={card.colors.cardBorder}
                    />
                  )}
                  <rect
                    x={card.accentBar.x}
                    y={card.accentBar.y}
                    width={card.accentBar.width}
                    height={card.accentBar.height}
                    rx={1.5}
                    ry={1.5}
                    fill={card.colors.accent}
                  />
                  {card.ongoingDot && (
                    <circle
                      cx={card.ongoingDot.cx}
                      cy={card.ongoingDot.cy}
                      r={card.ongoingDot.r}
                      fill={card.colors.accent}
                    />
                  )}
                  {card.textLines.map((line, idx) => (
                    <text
                      key={`${card.event.id}-line-${idx}`}
                      x={line.x}
                      y={line.y}
                      fontFamily={line.fontFamily}
                      fontSize={line.fontSize}
                      fontWeight={line.fontWeight}
                      fill={line.fill}
                    >
                      {line.text}
                    </text>
                  ))}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};
