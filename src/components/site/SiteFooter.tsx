import { Link } from '@tanstack/react-router'

import { Logo } from './Logo'

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-navy text-white/80">
      <div className="mx-auto grid max-w-content gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo inverted />
          <p className="max-w-sm text-sm leading-relaxed text-white/65">
            國立陽明交通大學 體育室場地組 ・ 羽球場抽籤登記與預約管理平台。本網站為課程期末專題作品，目前以展示模式運作。
          </p>
          <p className="text-xs text-white/50">
            300093 新竹市東區大學路 1001 號（光復校區）
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold tracking-widest text-white">系統說明</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" hash="rules" className="hover:text-white">
                正式預約規則
              </Link>
            </li>
            <li>
              <Link to="/" hash="booking" className="hover:text-white">
                線上登記抽籤
              </Link>
            </li>
            <li>
              <Link to="/" hash="records" className="hover:text-white">
                個人預約紀錄
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-white">
                管理員後台
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold tracking-widest text-white">注意事項</h2>
          <ul className="space-y-2 text-sm text-white/65">
            <li>中籤後請準時到場，並配合場地管理人員查驗身分。</li>
            <li>請穿著羽球鞋或軟底運動鞋入場。</li>
            <li>場地如遇臨時封場，以系統公告與 Email 通知為準。</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-content flex-col gap-2 px-4 py-5 text-xs text-white/45 sm:px-6 md:flex-row md:justify-between">
          <span>© NYCU BADMINTON 課程專題・非學校官方系統</span>
          <span>
            照片為羽球場示意照片（非交大實際場地）：Darakshanehaluddin（CC0）、Shuhuif（CC BY-SA 4.0）、Exploringlife（CC BY-SA 4.0），來源 Wikimedia Commons。
          </span>
        </div>
      </div>
    </footer>
  )
}
