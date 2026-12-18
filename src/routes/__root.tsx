import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NotFoundPage } from '@/components/error-pages'
import { DemoStoreProvider } from '@/lib/demo-store'
import { GA_MEASUREMENT_ID, gaBootstrapScript } from '@/lib/analytics'

import '../styles.css'

const GTM_CONTAINER_ID = 'GTM-PPCWTJHP'

const siteName = 'NYCU BADMINTON'
const siteDescription =
  '國立陽明交通大學羽球場線上預約系統：綜合球館與東區羽球場的抽籤登記、預約紀錄與中籤通知。'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: siteName,
      },
      {
        name: 'description',
        content: siteDescription,
      },
      {
        property: 'og:title',
        content: siteName,
      },
      {
        property: 'og:description',
        content: siteDescription,
      },
      {
        property: 'og:type',
        content: 'website',
      },
      {
        name: 'twitter:card',
        content: 'summary_large_image',
      },
    ],
    links: [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Noto+Sans+TC:wght@400;500;700;900&display=swap',
      },
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/nycu-badminton-reservation/favicon.svg',
      },
      {
        rel: 'icon',
        sizes: '32x32',
        href: '/nycu-badminton-reservation/favicon.ico',
      },
    ],
    // Google Tag Manager container, plus optional direct GA4 configuration.
    scripts: [
      {
        children: `window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`,
      },
      {
        src: `https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`,
        async: true,
      },
      ...(GA_MEASUREMENT_ID
        ? [
            {
              src: `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`,
              async: true,
            },
            { children: gaBootstrapScript(GA_MEASUREMENT_ID) },
          ]
        : []),
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW">
      <head>
        <HeadContent />
      </head>
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_CONTAINER_ID}`}
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
            title="Google Tag Manager"
          />
        </noscript>
        <TooltipProvider>
          <DemoStoreProvider>{children}</DemoStoreProvider>
        </TooltipProvider>
        <Toaster position="top-center" richColors />
        <Scripts />
      </body>
    </html>
  )
}
