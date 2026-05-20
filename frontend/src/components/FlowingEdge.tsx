import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from 'reactflow';
import { cn } from '../lib/utils';

export interface FlowingEdgeData {
  dim?: boolean;
  tags?: string[];
  activeTag?: string | null;
  onTagClick?: (tag: string) => void;
}

export function FlowingEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
}: EdgeProps<FlowingEdgeData>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8,
  });
  const dim = data?.dim;
  const stroke = (style.stroke as string) ?? '#64748b';
  const tags = data?.tags ?? [];
  const activeTag = data?.activeTag ?? null;

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
      {!dim && (
        <circle r={3.5} fill={stroke}>
          <animateMotion
            dur="2.4s"
            repeatCount="indefinite"
            path={edgePath}
            rotate="auto"
          />
        </circle>
      )}
      {tags.length > 0 && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="flex gap-1 flex-wrap max-w-[160px] justify-center nodrag nopan"
          >
            {tags.map((t) => {
              const isActive = activeTag === t;
              return (
                <button
                  key={t}
                  onClick={(e) => {
                    e.stopPropagation();
                    data?.onTagClick?.(t);
                  }}
                  title={isActive ? 'click to clear filter' : `highlight "${t}" flow`}
                  className={cn(
                    'px-1.5 py-0.5 rounded border text-[10px] font-medium shadow-sm transition',
                    isActive
                      ? 'bg-slate-900 text-white border-slate-900'
                      : dim
                        ? 'bg-white text-slate-400 border-slate-200 hover:text-slate-700 hover:border-slate-400'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-400',
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
