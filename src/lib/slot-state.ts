
import {
  CLOSURE_REASON_LABEL,
  MAX_SLOTS_PER_DAY,
  courtGroup,
  poolSlotKey,
  poolCourts,
  describeSlot,
  findClosure,
  findGapConflict,
  hourLabel,
  registrationWindow,
  slotKey,
  type Clock,
  type Closure,
  type SlotRef,
} from './booking-rules'
import type { Registration } from './fixtures'

export type SlotStatus =
  | 'available'
  | 'selected'
  | 'blocked'
  | 'limit'
  | 'registered'
  | 'won'
  | 'lost'
  | 'closed'
  | 'drawn'
  | 'not-open'
  | 'past'

export interface SlotState {
  status: SlotStatus
  label: string
  reason?: string
  selectable: boolean
}

export interface SlotContext {
  now: Clock
  selected: SlotRef[]
  /** 登入者建立或參與的預約 */
  registrations: Registration[]
  /** 全站所有預約 */
  allRegistrations: Registration[]
  closures: Closure[]
  userStudentId?: string
}

function isActive(r: Registration) {
  return r.status === 'pending' || r.status === 'won'
}

/** 顯示時間軸：全站已占用時段＋本次選擇 */
export function occupiedSlots(
  ctx: SlotContext,
): Array<SlotRef & { kind: string }> {
  return [
    ...ctx.selected.map((s) => ({
      ...s,
      kind: '已選擇',
    })),
    ...ctx.allRegistrations
      .filter(isActive)
      .map((r) => ({
        ...r.slot,
        kind: r.status === 'won' ? '已中籤' : '已登記',
      })),
  ]
}

export function slotState(
  slot: SlotRef,
  ctx: SlotContext,
): SlotState {
  const key = slotKey(slot)

  // 個人已登記或已中籤的紀錄。
  const own = ctx.registrations.find(
    (r) => poolSlotKey(r.slot) === poolSlotKey(slot) && isActive(r),
  )

  if (own?.status === 'won') {
    return {
      status: 'won',
      label: '已中籤',
      reason: '你已取得此場次',
      selectable: false,
    }
  }

  if (own?.status === 'pending') {
    return {
      status: 'registered',
      label: '已登記・待抽籤',
      reason: '你已登記此場次，等待抽籤結果',
      selectable: false,
    }
  }

  const lost = ctx.registrations.find(
    (r) => r.status === 'lost' && poolSlotKey(r.slot) === poolSlotKey(slot),
  )

  if (lost) {
    return {
      status: 'lost',
      label: '未中籤',
      reason: '此場次抽籤未中',
      selectable: false,
    }
  }

  // 全站同一球場同一時段不可重複登記。
  const globallyOccupied = ctx.allRegistrations.some(
    (r) => r.status === 'won' && poolSlotKey(r.slot) === poolSlotKey(slot),
  )

  if (globallyOccupied) {
    return {
      status: 'blocked',
      label: '已有團體登記',
      reason: '此球場時段已有其他團體登記或中籤',
      selectable: false,
    }
  }

  if (ctx.selected.some((s) => poolSlotKey(s) === poolSlotKey(slot))) {
    return {
      status: 'selected',
      label: '已選擇',
      reason: '再按一次可取消',
      selectable: true,
    }
  }

  const groupCourts = poolCourts(slot.venueId, courtGroup(slot.venueId, slot.court))
  const allCourtsClosed = groupCourts.every((court) => !!findClosure(ctx.closures, { ...slot, court }))
  const closure = allCourtsClosed ? findClosure(ctx.closures, slot) : undefined

  if (closure) {
    const reason = CLOSURE_REASON_LABEL[closure.reason]

    return {
      status: 'closed',
      label: `已封場・${reason}`,
      reason: `${reason}${closure.note ? `（${closure.note}）` : ''}，不開放登記`,
      selectable: false,
    }
  }

  const group = courtGroup(slot.venueId, slot.court)
  const win = registrationWindow(slot.date, slot.hour, group, ctx.now)

  if (!win.open) {
    if (win.reason === 'drawn') {
      return {
        status: 'drawn',
        label: '已截止・已抽籤',
        reason: '已超過登記截止（抽籤）時間',
        selectable: false,
      }
    }

    if (win.reason === 'not-open') {
      return {
        status: 'not-open',
        label: '當天 00:00 開放',
        reason: '當天即時抽籤組於使用日當天 00:00 起開放登記',
        selectable: false,
      }
    }

    return {
      status: 'past',
      label: '不開放',
      reason: '此日期不在可登記範圍內',
      selectable: false,
    }
  }

  // 個人間隔限制：只檢查登入者參與的預約，不影響其他團體。
  const personalOccupied = [
    ...ctx.selected.map((s) => ({
      ...s,
      kind: '已選擇',
    })),
    ...ctx.registrations
      .filter(isActive)
      .map((r) => ({
        ...r.slot,
        kind: r.status === 'won' ? '已中籤' : '已登記',
      })),
  ]

  const conflict = findGapConflict(slot, personalOccupied)

  if (conflict) {
    const occ = conflict as SlotRef & { kind: string }
    const same = occ.hour === slot.hour

    return {
      status: 'blocked',
      label: same ? '同時段已有選擇' : '需間隔一時段',
      reason: `${same ? '同一時段' : '與相鄰時段'}衝突：你在 ${describeSlot(occ)}（${occ.kind}），兩次使用之間至少需空出一個完整時段`,
      selectable: false,
    }
  }

  const used =
    ctx.selected.filter((s) => s.date === slot.date).length +
    ctx.registrations.filter(
      (r) =>
        r.slot.date === slot.date &&
        isActive(r),
    ).length

  if (used >= MAX_SLOTS_PER_DAY) {
    return {
      status: 'limit',
      label: `已達 ${MAX_SLOTS_PER_DAY} 個上限`,
      reason: `你在此日期已選擇／登記 ${MAX_SLOTS_PER_DAY} 個時段，已達上限`,
      selectable: false,
    }
  }

  return {
    status: 'available',
    label: '可選擇',
    reason: `${hourLabel(slot.hour)} 可以登記`,
    selectable: true,
  }
}
