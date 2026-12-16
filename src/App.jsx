import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/RouteGuards'
import { MockModeBadge } from '@/components/MockModeBadge'
import { AuthProvider } from '@/context/AuthContext'
import { LanguageProvider } from '@/lib/i18n'
import { AuthPage } from '@/pages/AuthPage'
import { AuthMatPage } from '@/pages/AuthMatPage'
import { AuthGlassPage } from '@/pages/AuthGlassPage'
import { AuthUntitledPage } from '@/pages/AuthUntitledPage'
import { AuthWindowPage } from '@/pages/AuthWindowPage'
import { AuthMatCurlPage } from '@/pages/AuthMatCurlPage'
import { AuthCarouselPage } from '@/pages/AuthCarouselPage'
import { ProfilePage } from '@/pages/ProfilePage'
import spinBeigePhoto from '@/assets/login-spin-beige.jpg'

// Kopia logowania "biel i flary": białe tło z miękkimi flarami, beżowa klisza z obrotem.
const WHITE = {
  themeClass: 'theme-biel',
  basePath: '-biel',
  photoShape: 'arch',
  photo: { src: spinBeigePhoto, alt: 'Dziewczyna z długimi ciemnymi włosami w ruchu przypominającym obrót w tańcu, poruszone zdjęcie w beżowym tonie starej kliszy', position: 'object-[45%_32%]' },
}
import { HistoryPage } from '@/pages/HistoryPage'
import { HomePage } from '@/pages/HomePage'
import { ChallengePage } from '@/pages/ChallengePage'
import { LibraryPage } from '@/pages/LibraryPage'
import { SessionPage } from '@/pages/SessionPage'
import { MemojiSpinnerDemo } from '@/components/MemojiSpinner'
import { PageTitle } from '@/components/PageTitle'
import { PrivacyPage } from '@/pages/PrivacyPage'

const MAIN_ROUTES = { login: '/login', signup: '/signup' }

export default function App() {
  return (
    <LanguageProvider>
    <BrowserRouter>
      <AuthProvider>
        <TooltipProvider delayDuration={200}>
          <PageTitle />
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              {/* Główne logowanie = ekran z Figmy (sekcja Mata, 150:37): karuzela z ciepłymi zdjęciami */}
              <Route path="/login" element={<AuthCarouselPage mode="login" warm routes={MAIN_ROUTES} />} />
              <Route path="/signup" element={<AuthCarouselPage mode="signup" warm routes={MAIN_ROUTES} />} />
              <Route path="/reset-hasla" element={<AuthCarouselPage mode="reset" warm routes={MAIN_ROUTES} />} />
              {/* Stary różowy ekran logowania zostaje jako kopia */}
              <Route path="/login-roz" element={<AuthPage mode="login" basePath="-roz" />} />
              <Route path="/signup-roz" element={<AuthPage mode="signup" basePath="-roz" />} />
              {/* Kopia logowania z rozwijaną matą (wersja do porównania). */}
              <Route path="/login-mata" element={<AuthMatPage mode="login" />} />
              <Route path="/signup-mata" element={<AuthMatPage mode="signup" />} />
              <Route path="/login-biel" element={<AuthPage mode="login" {...WHITE} />} />
              <Route path="/signup-biel" element={<AuthPage mode="signup" {...WHITE} />} />
              {/* Kopia "szkło": animacja na całą stronę + szklana karta logowania. */}
              <Route path="/login-szklo" element={<AuthGlassPage mode="login" />} />
              <Route path="/signup-szklo" element={<AuthGlassPage mode="signup" />} />
              {/* Kopia "Untitled UI": design system Untitled UI, tryb jasny i ciemny, zdjęcie ze smugami ruchu. */}
              <Route path="/login-uui" element={<AuthUntitledPage mode="login" />} />
              <Route path="/signup-uui" element={<AuthUntitledPage mode="signup" />} />
              {/* Kopia "szkło z oknem": zdjęcie na cały ekran + szklana karta z oknem na zdjęcie. */}
              <Route path="/login-uui-okno" element={<AuthWindowPage mode="login" />} />
              <Route path="/signup-uui-okno" element={<AuthWindowPage mode="signup" />} />
              <Route path="/login-uui-mata" element={<AuthMatCurlPage mode="login" />} />
              <Route path="/signup-uui-mata" element={<AuthMatCurlPage mode="signup" />} />
              <Route path="/login-uui-karuzela" element={<AuthCarouselPage mode="login" />} />
              <Route path="/signup-uui-karuzela" element={<AuthCarouselPage mode="signup" />} />
              <Route path="/login-uui-karuzela-cieplo" element={<AuthCarouselPage mode="login" warm />} />
              <Route path="/signup-uui-karuzela-cieplo" element={<AuthCarouselPage mode="signup" warm />} />
              <Route path="/login-uui-karuzela-cieplo-marginesy" element={<AuthCarouselPage mode="login" warm margins />} />
              <Route path="/signup-uui-karuzela-cieplo-marginesy" element={<AuthCarouselPage mode="signup" warm margins />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/s/:id" element={<SessionPage />} />
              <Route path="/wyzwanie" element={<ChallengePage />} />
              <Route path="/historia" element={<HistoryPage />} />
              <Route path="/katalog" element={<LibraryPage />} />
              <Route path="/zapisane" element={<LibraryPage saved />} />
              <Route path="/biblioteka" element={<Navigate to="/katalog" replace />} />
              <Route path="/profil" element={<ProfilePage />} />
            </Route>

            {/* Próba ekranu ładowania z Memoji, dostępna zawsze (bez logowania) */}
            {/* Link z maila do zmiany hasła loguje, więc ta strona jest poza PublicOnlyRoute */}
            <Route path="/nowe-haslo" element={<AuthCarouselPage mode="newPassword" warm routes={MAIN_ROUTES} />} />
            <Route path="/prywatnosc" element={<PrivacyPage />} />
            <Route path="/proba-ladowania" element={<MemojiSpinnerDemo />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster />
          <MockModeBadge />
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
    </LanguageProvider>
  )
}
