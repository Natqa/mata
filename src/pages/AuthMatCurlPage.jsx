import photo from '@/assets/login-uui-ethereal-koci-grzbiet.jpg'
import { AuthUntitledPage } from '@/pages/AuthUntitledPage'

/**
 * Kopia logowania Untitled UI: zdjęcie w delikatnych kolorach "ethereal" (bez faktury),
 * lewy górny róg powoli zawija się i rozwija jak róg maty, prawy dolny też, ale słabiej.
 * Animacja w CSS (.mat-curl w index.css), przy prefers-reduced-motion rogi stoją lekko zawinięte.
 */
function MatCurlPanel(dark) {
  return (
    <div aria-hidden className="mat-curl relative hidden w-1/2 lg:block">
      <div className="mat-curl-photo absolute inset-0 overflow-hidden rounded-[24px] bg-[#d9d2cf]">
        <img src={photo} alt="" className="absolute inset-0 size-full object-cover object-[55%_40%]" />
        {dark && <div className="absolute inset-0 bg-[rgb(12_17_29/0.12)]" />}
        <div className="mat-curl-crease absolute top-0 left-0" />
        <div className="mat-curl-crease-br absolute right-0 bottom-0" />
        <div className="absolute bottom-5 left-5 flex flex-col gap-1 rounded-2xl border border-white/30 bg-[rgb(16_24_40/0.22)] px-4 py-3 text-white backdrop-blur-md">
          <span className="text-base leading-6 font-semibold">Koci grzbiet w ruchu</span>
          <span className="text-sm leading-5 font-medium text-white/85">Fot. KoolShooters · Pexels</span>
        </div>
      </div>
      <div className="mat-curl-flap-shadow absolute top-0 left-0">
        <div className="mat-curl-flap size-full">
          <div className="mat-texture size-full" />
        </div>
      </div>
      <div className="mat-curl-flap-shadow-br absolute right-0 bottom-0">
        <div className="mat-curl-flap-br size-full">
          <div className="mat-texture size-full" />
        </div>
      </div>
    </div>
  )
}

// Napis: aplikacja z treningami z YouTube wybranymi dla znajomych.
const COPY = {
  login: {
    title: 'Sprawdzone przeze mnie.\nDopasowane do Ciebie.',
    lead: 'Moje ulubione treningi jogi, pilatesu i stretchingu. Z pomocą AI wybierz ten, którego dziś potrzebujesz.',
  },
  signup: {
    title: 'Sprawdzone przeze mnie.\nDopasowane do Ciebie.',
    lead: 'Moje ulubione treningi jogi, pilatesu i stretchingu. Z pomocą AI wybierz ten, którego dziś potrzebujesz.',
  },
}

export function AuthMatCurlPage({ mode }) {
  return <AuthUntitledPage mode={mode} suffix="-mata" panel={MatCurlPanel} copyOverride={COPY} cardWidth="max-w-[400px]" />
}
