import raceData from "@/assets/race-60.json";
import { RunnerState, Phase, RaceFrame, AnimationConfig } from "./types";
import { LuckyDrawParticipant } from "@/types";

/**
 * Nội suy Hermite đơn điệu từng đoạn
 * @param t thời điểm (giây)
 * @param keys mảng các mốc thời gian
 * @param values mảng các giá trị tương ứng
 */
export function interpolateHermite(t: number, keys: number[], values: number[]): number {
  if (t <= keys[0]) return values[0];
  if (t >= keys[keys.length - 1]) return values[values.length - 1];

  let i = 0;
  while (t > keys[i + 1]) i++;

  const t0 = keys[i];
  const t1 = keys[i + 1];
  const v0 = values[i];
  const v1 = values[i + 1];

  const dt = t1 - t0;
  const m = (v1 - v0) / dt;

  // Tính độ dốc (tangents)
  const getSlope = (idx: number) => {
    if (idx === 0 || idx === keys.length - 1) return 0;
    const mPrev = (values[idx] - values[idx - 1]) / (keys[idx] - keys[idx - 1]);
    const mNext = (values[idx + 1] - values[idx]) / (keys[idx + 1] - keys[idx]);
    if (mPrev * mNext <= 0) return 0;
    // Trung bình điều hòa
    return (2 * mPrev * mNext) / (mPrev + mNext);
  };

  const s0 = getSlope(i);
  const s1 = getSlope(i + 1);

  const x = (t - t0) / dt;
  const x2 = x * x;
  const x3 = x2 * x;

  // Hermite Basis functions
  const h00 = 2 * x3 - 3 * x2 + 1;
  const h10 = x3 - 2 * x2 + x;
  const h01 = -2 * x3 + 3 * x2;
  const h11 = x3 - x2;

  return h00 * v0 + h10 * dt * s0 + h01 * v1 + h11 * dt * s1;
}

const LANES_6 = raceData.closeLaneCenters;
const FULL_LANE_START_Y = 362.7;
const FULL_LANE_STEP_Y = 35.4;

const ROW_ORDER = [4, 1, 3, 0, 5, 2, 6, 7, 8, 9];

export function getShortName(fullName: string, shortName?: string): string {
  if (shortName) return shortName;
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 2) return fullName;
  return parts.slice(-2).join(" ");
}

export function calculateFrame(
  elapsedTime: number, // thời gian thực tế tính từ lúc bắt đầu đếm ngược (giây)
  participants: LuckyDrawParticipant[],
  winnerId: string,
  config: AnimationConfig
): RaceFrame {
  const t = elapsedTime;
  let phase: Phase = "countdown";
  if (t >= 20.4) phase = "result";
  else if (t >= 3) phase = "racing";

  // Xác định số lượng người tối đa để phân đoạn cảnh
  const N = participants.length;
  
  // Các mốc chuyển cảnh dựa trên N
  let stage1Limit = 15;
  let stage2Limit = 6;
  let stage3Limit = 3;

  if (N <= 6) {
    stage1Limit = stage2Limit = stage3Limit = N;
  } else if (N <= 15) {
    stage1Limit = N; stage2Limit = 6; stage3Limit = 3;
  } else if (N <= 30) {
    stage1Limit = 10; stage2Limit = 6; stage3Limit = 3;
  }

  // 0-3s: Đếm ngược. 
  // 3-20s: Chạy.
  // 20s: Chạm đích.

  const runners: RunnerState[] = participants.map((p, i) => {
    const isWinner = p.id === winnerId;
    
    // Gán vai (role)
    // Vai 0 là người thắng. Vai 1-5 là top runners.
    // Trong thực tế, server chọn winner, ta gán winner vào vai 0.
    // Các vai khác xáo trộn. Ở đây tạm thời dùng i để gán vai.
    // FIX: Winner luôn là vai 0.
    let roleIdx = i;
    if (isWinner) roleIdx = 0;
    else if (i === 0) {
        // Nếu i=0 mà không phải winner, đổi chỗ với winner
        const winIdx = participants.findIndex(x => x.id === winnerId);
        roleIdx = winIdx;
    }

    // Lấy quỹ đạo X
    let xValues: number[];
    let xOffset = 0;

    if (roleIdx < 6) {
      xValues = raceData.frontX[roleIdx];
    } else if (roleIdx < 15) {
      xValues = raceData.middleX[roleIdx < 10 ? 0 : 1];
      const colIdx = Math.floor(roleIdx / 10);
      const rowIdxInCol = roleIdx % 10;
      xOffset = -(colIdx * raceData.crowdColumnGap);
      if (t > 3) {
          xOffset -= (rowIdxInCol % 5) * 4;
      }
    } else {
      xValues = raceData.keysSeconds.map(() => raceData.crowdX[0]); // Chỗ này cần logic crowdX
      // Mock crowdX: raceData.crowdX là mảng các mốc cho crowd
      xValues = raceData.crowdX; 
      const colIdx = Math.floor(roleIdx / 10);
      const rowIdxInCol = roleIdx % 10;
      xOffset = -(colIdx * raceData.crowdColumnGap);
      if (t > 3) {
          xOffset -= (rowIdxInCol % 5) * 4;
      }
    }

    let x = interpolateHermite(t, raceData.keysSeconds, xValues) + xOffset;
    
    // Tính Progress
    const progress = Math.max(0, Math.min(1, (x - raceData.startX) / (raceData.finishX - raceData.startX)));

    // Tính Y, Scale, Opacity dựa trên thời gian và thứ tự
    let y = 0;
    let scale = 1.0;
    let opacity = 1.0;
    let lane = 0;

    // Phân cảnh theo thời gian
    // 3-7s: N người
    // 7-12s: stage1Limit người
    // 12-17s: 6 người
    // 17-20s: 3 người
    
    const targetScaleSmall = 54 / 444; // Ví dụ scale nhỏ 0.12
    const targetScaleLarge = 91 / 444; // Scale lớn 0.20
    
    // Logic Y và Visibility
    if (t < 7) {
        // Cảnh đông
        const col = Math.floor(roleIdx / 10);
        const rowInCol = roleIdx % 10;
        const visualRow = ROW_ORDER[rowInCol];
        y = FULL_LANE_START_Y + visualRow * FULL_LANE_STEP_Y;
        scale = targetScaleSmall;
    } else if (t < 12) {
        if (roleIdx >= stage1Limit) {
            opacity = Math.max(0, 1 - (t - 7) / raceData.fadeSec);
        }
        // Nội suy từ vị trí cũ sang vị trí mới nếu cần
        const rowInCol = roleIdx % 10;
        const visualRow = ROW_ORDER[rowInCol];
        y = FULL_LANE_START_Y + visualRow * FULL_LANE_STEP_Y;
        scale = targetScaleSmall;
    } else if (t < 17) {
        if (roleIdx >= 6) {
            opacity = Math.max(0, 1 - (t - 12) / raceData.fadeSec);
        }
        lane = roleIdx;
        y = LANES_6[roleIdx] || 0;
        scale = targetScaleSmall;
        // Cần nội suy Y từ 12-12.7s
        if (t < 12.7 && roleIdx < 6) {
            const startY = FULL_LANE_START_Y + ROW_ORDER[roleIdx % 10] * FULL_LANE_STEP_Y;
            const endY = LANES_6[roleIdx];
            const p = (t - 12) / 0.7;
            y = startY + (endY - startY) * p;
        }
    } else {
        if (roleIdx >= 3) {
            opacity = Math.max(0, 1 - (t - 17) / raceData.fadeSec);
        }
        lane = roleIdx;
        const lanes3 = [412, 522, 632];
        y = lanes3[roleIdx] || 0;
        scale = targetScaleLarge;
        if (t < 17.7 && roleIdx < 3) {
            const startY = LANES_6[roleIdx];
            const endY = lanes3[roleIdx];
            const startScale = targetScaleSmall;
            const endScale = targetScaleLarge;
            const p = (t - 17) / 0.7;
            y = startY + (endY - startY) * p;
            scale = startScale + (endScale - startScale) * p;
        }
    }

    // Frame chạy
    let frame = 0;
    if (phase === "racing") {
        const frameRate = 14;
        frame = Math.floor((t - 3) * frameRate + (roleIdx * 1.5)) % 8;
    }

    return {
      ...p,
      x,
      y,
      scale,
      opacity,
      lane,
      type: (roleIdx % 2 === 0) ? "male" : "female",
      frame,
      isWinner,
      rank: 0, // Sẽ tính sau
      progress,
      shortName: getShortName(p.full_name, p.short_name)
    };
  });

  // Tính hạng (rank) dựa trên X
  const sortedByX = [...runners].sort((a, b) => b.x - a.x);
  sortedByX.forEach((r, i) => {
    const original = runners.find(o => o.id === r.id);
    if (original) original.rank = i + 1;
  });

  const top5 = sortedByX.slice(0, 5).map(r => ({
    id: r.id,
    name: r.shortName,
    progress: r.progress
  }));

  return {
    runners,
    phase,
    elapsedTime: t,
    top5
  };
}
