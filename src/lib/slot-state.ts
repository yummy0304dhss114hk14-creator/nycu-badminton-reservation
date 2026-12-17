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
  /** 卡片上的短標籤 */
  label: string
  /** 完整原因（tooltip / 螢幕閱讀器） */
  reason?: string
  selectable: boolean
}

export interface SlotContext {
  now: Clock
  selected: SlotRef[]
  registrations: Registration[]
  closures: Closure[]
}

/** 參與間隔判斷的時段：已選擇＋等待抽籤＋已中籤 */
export function occupiedSlots(ctx: SlotContext): Array<SlotRef & { kind: string }> {
  return [
    ...ctx.selected.map((s) => ({ ...s, kind: '已選擇' })),
    ...ctx.registrations
      .filter((r) => r.status === 'pending' || r.status === 'won')
      .map((r) => ({ ...r.slot, kind: r.status === 'won' ? '已中籤' : '已登記' })),
  ]
}

export function slotState(slot: SlotRef, ctx: SlotContext): SlotState {
  const key = slotKey(slot)
  const own = ctx.registrations.find(
    (r) => r.status !== 'cancelled' && slotKey(r.slot) === key,
  )
  if (own?.status === 'won')
    return { status: 'won', label: '已中籤', reason: '你已取得此場次', selectable: false }
  if (own?.status === 'pending')
    return {
      status: 'registered',
      label: '已登記・待抽籤',
      reason: '你已登記此場次，等待抽籤結果',
      selectable: false,
    }
  if (own?.status === 'lost')
    return { status: 'lost', label: '未中籤', reason: '此場次抽籤未中', selectable: false }

  if (ctx.selected.some((s) => slotKey(s) === key))
    return { status: 'selected', label: '已選擇', reason: '再按一次可取消', selectable: true }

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
  const win = registrationWindow(slot.date, slot.hour, group, ctx.now)
  if (!win.open) {
    if (win.reason === 'drawn')
      return {
        status: 'drawn',
        label: '已截止・已抽籤',
        reason: '已超過登記截止（抽籤）時間',
        selectable: false,
      }
    if (win.reason === 'not-open')
      return {
        status: 'not-open',
        label: '當天 00:00 開放',
        reason: '當天即時抽籤組於使用日當天 00:00 起開放登記',
        selectable: false,
      }
    return {
      status: 'past',
      label: '不開放',
      reason: '此日期不在可登記範圍內',
      selectable: false,
    }
  }

  const conflict = findGapConflict(slot, occupiedSlots(ctx))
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
      (r) => r.slot.date === slot.date && (r.status === 'pending' || r.status === 'won'),
    ).length
  if (used >= MAX_SLOTS_PER_DAY)
    return {
      status: 'limit',
      label: `已達 ${MAX_SLOTS_PER_DAY} 個上限`,
      reason: `此日期已選擇／登記 ${MAX_SLOTS_PER_DAY} 個時段，已達上限`,
      selectable: false,
    }

  return {
    status: 'available',
    label: '可選擇',
    reason: `${hourLabel(slot.hour)} 可以登記`,
    selectable: true,
  }
}
