
import {
  CLOSURE_REASON_LABEL,
  MAX_SLOTS_PER_DAY,
  courtGroup,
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
  /** 必須傳入全站所有預約，不能只傳登入者的紀錄 */
  registrations: Registration[]
  closures: Closure[]
  userStudentId?: string
}

/** 判斷預約是否仍占用場地 */
function isActive(r: Registration) {
  return r.status === 'pending' || r.status === 'won'
}

/** 判斷目前登入者是否為該團體成員 */
function belongsToUser(r: Registration, studentId?: string) {
  if (!studentId) return false

  return (
    r.members?.some((m) => m.studentId === studentId) ||
    false
  )
}

/** 全站已占用時段＋本次選擇 */
export function occupiedSlots(
  ctx: SlotContext,
): Array<SlotRef & { kind: string }> {
  const globalOccupied = ctx.registrations
    .filter(isActive)
    .map((r) => ({
      ...r.slot,
      kind: r.status === 'won' ? '已中籤' : '已登記',
    }))

  return [
    ...ctx.selected.map((s) => ({
      ...s,
      kind: '已選擇',
    })),
    ...globalOccupied,
  ]
}

export function slotState(
  slot: SlotRef,
  ctx: SlotContext,
): SlotState {
  const key = slotKey(slot)

  const sameSlot = ctx.registrations.filter(
    (r) => isActive(r) && slotKey(r.slot) === key,
  )

  const own = sameSlot.find((r) =>
    belongsToUser(r, ctx.userStudentId),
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
    (r) =>
      r.status === 'lost' &&
      slotKey(r.slot) === key &&
      belongsToUser(r, ctx.userStudentId),
  )

  if (lost) {
    return {
      status: 'lost',
      label: '未中籤',
      reason: '此場次抽籤未中',
      selectable: false,
    }
  }

  if (sameSlot.length > 0) {
    return {
      status: 'blocked',
      label: '已有其他團體登記',
      reason: '此球場時段已有其他團體登記或中籤',
      selectable: false,
    }
  }

  if (ctx.selected.some((s) => slotKey(s) === key)) {
    return {
      status: 'selected',
      label: '已選擇',
      reason: '再按一次可取消',
      selectable: true,
    }
  }

  const closure = findClosure(ctx.closures, slot)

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
  const win = registrationWindow(
    slot.date,
    slot.hour,
    group,
    ctx.now,
  )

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

  const occupied = occupiedSlots(ctx)

  const conflict = findGapConflict(slot, occupied)

  if (conflict) {
    const occ = conflict as SlotRef & { kind: string }
    const same = occ.hour === slot.hour

    return {
      status: 'blocked',
      label: same ? '同時段已有預約' : '需間隔一時段',
      reason: `${same ? '同一時段' : '與相鄰時段'}衝突：${describeSlot(occ)}（${occ.kind}），兩次使用之間至少需空出一個完整時段`,
      selectable: false,
    }
  }

  // 每日上限以全站所有團體成員的登記計算。
  const existingForUser = ctx.registrations.filter(
    (r) =>
      isActive(r) &&
      r.slot.date === slot.date &&
      belongsToUser(r, ctx.userStudentId),
  )

  const selectedForDay = ctx.selected.filter(
    (s) => s.date === slot.date,
  )

  const used = existingForUser.length + selectedForDay.length

  if (used >= MAX_SLOTS_PER_DAY) {
    return {
      status: 'limit',
      label: `已達 ${MAX_SLOTS_PER_DAY} 個上限`,
      reason: `你在此日期已登記或選擇 ${MAX_SLOTS_PER_DAY} 個時段，已達上限`,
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
