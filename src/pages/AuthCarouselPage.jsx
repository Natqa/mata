import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import kociGrzbiet from '@/assets/login-uui-ethereal-koci-grzbiet.jpg'
import otwieranieBioder from '@/assets/login-uui-ethereal-otwieranie-bioder.jpg'
import wygiecie from '@/assets/login-uui-ethereal-wygiecie.jpg'
import cieplyKociGrzbiet from '@/assets/login-uui-cieple-koci-grzbiet.jpg'
import cieplyOtwieranieBioder from '@/assets/login-uui-cieple-otwieranie-bioder.jpg'
import cieplyWygiecie from '@/assets/login-uui-cieple-wygiecie.jpg'
import { AuthUntitledPage } from '@/pages/AuthUntitledPage'

/**
 * Kopia logowania Untitled UI (Figma 132:37 / 132:94 / 132:151; slajd 1: Otwieranie bioder): zdjęcia w delikatnych
 * kolorach "ethereal" w karuzeli. Kropki jak w portfolio (8 px, aktywna pigułka 28 px)
 * siedzą w półce wyciętej w prawym dolnym rogu zdjęcia. Na dole zdjęcia, w szkle,
 * przykład wiadomości do AI o nastroju. Zdjęcia zmieniają się same co 7 s (pauza tylko przy
 * fokusie klawiatury na kropkach i przy prefers-reduced-motion).
 */
export const SLIDES = [
  {
    photo: otwieranieBioder,
    position: 'object-[50%_40%]',
    prompt: 'Hej czat, jestem po 8 h pracy i bolą mnie plecy… Znajdź mi jakiś maksymalnie 15-minutowy trening na to.',
  },
  {
    photo: kociGrzbiet,
    position: 'object-[55%_40%]',
    prompt: 'Mam mało energii i ciężką głowę. Coś łagodnego na rozbudzenie, do 20 minut?',
  },
  {
    photo: wygiecie,
    position: 'object-[40%_40%]',
    prompt: 'Cały dzień siedziałam przy biurku. Chcę się porządnie rozciągnąć przed snem.',
  },
]

// Wariant "ciepło" (Figma 150:37 / 150:95 / 150:152): te same kadry, naturalne zdjęcia lekko ocieplone.
const WARM_PHOTOS = [cieplyOtwieranieBioder, cieplyKociGrzbiet, cieplyWygiecie]

export const AI_COPY = {
  login: {
    title: 'Sprawdzone przeze mnie.\nDopasowane do Ciebie.',
    lead: 'Moje ulubione treningi jogi, pilatesu i stretchingu. Z pomocą AI wybierz ten, którego dziś potrzebujesz.',
  },
  signup: {
    title: 'Sprawdzone przeze mnie.\nDopasowane do Ciebie.',
    lead: 'Moje ulubione treningi jogi, pilatesu i stretchingu. Z pomocą AI wybierz ten, którego dziś potrzebujesz.',
  },
}

const INTERVAL = 7000
const TYPE_MS = 28

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Szklana ramka z wiadomością do AI. Przy każdej zmianie zdjęcia ramka płynnie zmienia
 * rozmiar pod nową wiadomość, a tekst "wpisuje się" jak w czacie (z migającym kursorem).
 */
function AiMessage({ text }) {
  const sizer = useRef(null)
  const [box, setBox] = useState(null)
  const [typed, setTyped] = useState(0)

  useLayoutEffect(() => {
    const el = sizer.current
    if (!el) return
    // dokładny (ułamkowy) rozmiar, żeby tekst w ramce łamał się tak samo jak w miarce
    const measure = () => { const r = el.getBoundingClientRect(); setBox({ w: r.width, h: r.height }) }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text])

  useEffect(() => {
    if (reducedMotion()) { setTyped(text.length); return }
    setTyped(0)
    const id = setInterval(() => setTyped((n) => (n >= text.length ? n : n + 1)), TYPE_MS)
    return () => clearInterval(id)
  }, [text])

  const done = typed >= text.length
  const label = (
    <p className="flex items-center gap-1.5 text-sm leading-5 font-medium whitespace-nowrap text-white/80">
      <Sparkles className="size-[18px]" aria-hidden /> Napisz do AI, jak się czujesz
    </p>
  )
  const frame = 'rounded-2xl border border-white/30 px-5 pt-3.5 pb-4'

  return (
    <>
      {/* niewidoczna miarka: docelowy rozmiar ramki dla pełnej wiadomości */}
      <div ref={sizer} aria-hidden className={`invisible absolute bottom-5 left-5 w-max max-w-[calc(100%-152px)] ${frame}`}>
        {label}
        <p className="mt-2 text-xl leading-[30px] font-medium">„{text}”</p>
      </div>

      <p className="sr-only" aria-live="polite">Przykład wiadomości do AI: {text}</p>

      <div aria-hidden
        className={`ai-frame absolute bottom-5 left-5 overflow-hidden bg-[rgb(16_24_40/0.26)] text-white backdrop-blur-md ${frame}`}
        style={box ? { width: box.w, height: box.h } : undefined}>
        <div style={box ? { width: box.w - 42 } : undefined}>
          {label}
          <p className="mt-2 text-xl leading-[30px] font-medium">
            „{text.slice(0, typed)}{done && '”'}
            {/* kursor nie zajmuje miejsca w linii, więc nie przesuwa ostatniego słowa do nowej linii */}
            <span className="relative inline-block w-0 align-baseline">
              <span className={`ai-caret absolute left-0.5 bottom-[-0.2em] ${done ? 'ai-caret-idle' : ''}`} />
            </span>
          </p>
        </div>
      </div>
    </>
  )
}

function CarouselPanel({ dark, warm, widthClass = 'w-1/2' }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (reducedMotion() || paused) return
    const id = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL)
    return () => clearTimeout(id)
  }, [index, paused])

  return (
    <section aria-roledescription="karuzela" aria-label="Przykłady treningów"
      className={`uui-carousel relative hidden ${widthClass} lg:block`}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="absolute inset-0 overflow-hidden rounded-[24px] bg-[#d9d2cf]">
        {SLIDES.map((s, i) => (
          <img key={i} src={warm ? WARM_PHOTOS[i] : s.photo} alt="" aria-hidden
            className={`absolute inset-0 size-full object-cover ${s.position} transition-opacity duration-1000 ease-out ${i === index ? 'opacity-100' : 'opacity-0'}`} />
        ))}
        {dark && <div aria-hidden className="absolute inset-0 bg-[rgb(12_17_29/0.12)]" />}

        <AiMessage text={SLIDES[index].prompt} />

        {/* Półka na kropki: wycięcie w prawym dolnym rogu w kolorze tła strony */}
        <div aria-hidden className="uui-tray absolute right-0 bottom-0 h-12 w-28 rounded-tl-[20px] bg-[var(--uui-bg)]" />
        <div aria-hidden className="uui-tray-corner absolute right-28 bottom-0 size-6" />
        <div aria-hidden className="uui-tray-corner absolute right-0 bottom-12 size-6" />
      </div>

      <div className="carousel-dots absolute right-0 bottom-0 flex h-12 w-28 items-center justify-center pt-2 pl-2">
        {SLIDES.map((_, i) => (
          <button key={i} type="button" className="carousel-dot" aria-label={`Pokaż przykład ${i + 1} z ${SLIDES.length}`}
            aria-current={i === index} onClick={() => setIndex(i)} />
        ))}
      </div>
    </section>
  )
}

export function AuthCarouselPage({ mode, warm = false, margins = false, routes }) {
  // margins: wariant z Figmy (205:2) — 122 px po bokach jak na ekranach po zalogowaniu, zdjęcie 684 px przy 1440.
  const suffix = (warm ? '-karuzela-cieplo' : '-karuzela') + (margins ? '-marginesy' : '')
  return (
    <AuthUntitledPage mode={mode} suffix={suffix} routes={routes} copyOverride={AI_COPY} cardWidth="max-w-[400px]"
      sideClass={margins ? 'lg:px-[122px]' : ''}
      panel={(dark) => <CarouselPanel dark={dark} warm={warm} widthClass={margins ? 'w-[47.5vw] shrink-0' : 'w-1/2'} />} />
  )
}
