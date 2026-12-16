import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { glue } from '@/lib/typography'

/**
 * Wersja polska i angielska. Teksty są w jednym słowniku (PL i EN obok siebie),
 * wybrany język zapamiętuje się w przeglądarce (mata-lang). Domyślnie: język przeglądarki
 * (polski → PL, każdy inny → EN).
 */
export const LANG_KEY = 'mata-lang'
export const LANGS = ['pl', 'en']

const DICT = {
  // nagłówek, stopka, wspólne
  'nav.home': ['Jak się czujesz?', 'How do you feel?'],
  'nav.history': ['Historia', 'History'],
  'nav.library': ['Katalog', 'Catalog'],
  'nav.saved': ['Zapisane', 'Saved'],
  'nav.challenge': ['Wyzwanie', 'Challenge'],
  'saved.lead': ['Filmy, które zapisałaś serduszkiem w Katalogu albo przy treningu.', 'Videos you saved with the heart in the Catalog or during a workout.'],
  'saved.empty': ['Nie masz jeszcze zapisanych filmów. Kliknij serduszko przy filmie w Katalogu, a pojawi się tutaj.', 'No saved videos yet. Tap the heart on a video in the Catalog and it will show up here.'],
  'nav.main': ['Główna', 'Main'],
  'nav.menu': ['Menu', 'Menu'],
  'title.session': ['Trening', 'Workout'],
  'title.login': ['Logowanie', 'Log in'],
  'title.privacy': ['Polityka prywatności', 'Privacy policy'],
  'title.signup': ['Rejestracja', 'Sign up'],
  'challenge.openVideo': ['Otwórz na YouTube: {title}', 'Open on YouTube: {title}'],
  'common.back': ['Wróć', 'Back'],
  'common.loading': ['Ładowanie…', 'Loading…'],
  'logo.home': ['Natilates — strona główna', 'Natilates — home'],
  'theme.light': ['Włącz tryb jasny', 'Switch to light mode'],
  'theme.dark': ['Włącz tryb ciemny', 'Switch to dark mode'],
  'lang.switch': ['Switch to English', 'Przełącz na polski'],
  'common.cancel': ['Anuluj', 'Cancel'],
  'common.optional': ['(opcjonalnie)', '(optional)'],
  'common.account': ['Konto', 'Account'],
  'q.open': ['„', '“'],
  'q.close': ['”', '”'],

  // logowanie
  'auth.title': ['Sprawdzone przeze mnie.\nDopasowane do Ciebie.', 'Tried and loved by me.\nMatched to you.'],
  'auth.lead': [
    'Moje ulubione treningi jogi, pilatesu i stretchingu. Z pomocą AI wybierz ten, którego dziś potrzebujesz.',
    'My favourite yoga, pilates and stretching workouts. Let AI help you pick the one you need today.',
  ],
  'auth.login.title': ['Zaloguj się na konto', 'Log in to your account'],
  'auth.login.lead': ['Dobrze Cię widzieć! Wpisz swoje dane.', 'Good to see you! Enter your details.'],
  'auth.login.submit': ['Zaloguj się', 'Log in'],
  'auth.login.busy': ['Logowanie…', 'Logging in…'],
  'auth.login.google': ['Zaloguj się przez Google', 'Log in with Google'],
  'auth.login.switchText': ['Nie masz konta?', 'Don’t have an account?'],
  'auth.login.switchLink': ['Zarejestruj się', 'Sign up'],
  'auth.signup.title': ['Załóż konto', 'Create an account'],
  'auth.signup.lead': ['Rozwiń matę. Trening dobierzemy do nastroju.', 'Roll out your mat. We’ll match a workout to your mood.'],
  'auth.signup.submit': ['Załóż konto', 'Create account'],
  'auth.signup.busy': ['Zakładanie konta…', 'Creating account…'],
  'auth.signup.google': ['Zarejestruj się przez Google', 'Sign up with Google'],
  'auth.signup.switchText': ['Masz już konto?', 'Already have an account?'],
  'auth.signup.switchLink': ['Zaloguj się', 'Log in'],
  // Reset hasła: /reset-hasla (wysyłka linku) i /nowe-haslo (link z maila)
  'auth.forgot': ['Nie pamiętasz hasła?', 'Forgot password?'],
  'auth.reset.title': ['Nie pamiętasz hasła?', 'Forgot your password?'],
  'auth.reset.lead': ['Wpisz email, na który masz konto. Wyślemy Ci link do ustawienia nowego hasła.', 'Enter the email you signed up with. We’ll send you a link to set a new password.'],
  'auth.reset.submit': ['Wyślij link', 'Send link'],
  'auth.reset.busy': ['Wysyłanie…', 'Sending…'],
  'auth.reset.google': ['', ''],
  'auth.reset.switchText': ['Pamiętasz hasło?', 'Remembered it?'],
  'auth.reset.switchLink': ['Wróć do logowania', 'Back to log in'],
  'auth.reset.sent': ['Gotowe. Jeśli masz u nas konto, za chwilę dostaniesz maila z linkiem. Sprawdź też folder spam.', 'Done. If you have an account, you’ll get an email with a link shortly. Check your spam folder too.'],
  'auth.newPassword.title': ['Ustaw nowe hasło', 'Set a new password'],
  'auth.newPassword.lead': ['Wpisz nowe hasło do swojego konta. Potem od razu Cię zalogujemy.', 'Enter a new password for your account. We’ll log you in right after.'],
  'auth.newPassword.submit': ['Zapisz nowe hasło', 'Save new password'],
  'auth.newPassword.busy': ['Zapisywanie…', 'Saving…'],
  'auth.newPassword.google': ['', ''],
  'auth.newPassword.switchText': ['', ''],
  'auth.newPassword.switchLink': ['Wróć do logowania', 'Back to log in'],
  'auth.newPassword.label': ['Nowe hasło', 'New password'],
  'auth.newPassword.expired': ['Ten link wygasł albo był już użyty. Wyślij sobie nowy.', 'This link has expired or was already used. Send yourself a new one.'],
  'auth.newPassword.again': ['Wyślij nowy link', 'Send a new link'],
  'auth.newPassword.done': ['Hasło zmienione. Witaj z powrotem!', 'Password changed. Welcome back!'],
  'auth.or': ['lub', 'or'],
  // Błędy logowania po ludzku (zamiast angielskich komunikatów Supabase)
  'authErr.invalid': ['Nieprawidłowy email lub hasło. Sprawdź je i spróbuj jeszcze raz.', 'Wrong email or password. Check them and try again.'],
  'authErr.notConfirmed': ['Najpierw potwierdź adres email: kliknij link w mailu od nas.', 'Confirm your email first: click the link in our email.'],
  'authErr.exists': ['Konto z tym adresem już istnieje. Zaloguj się albo zresetuj hasło.', 'An account with this email already exists. Log in or reset your password.'],
  'authErr.weak': ['Hasło jest za słabe. Użyj co najmniej 6 znaków.', 'The password is too weak. Use at least 6 characters.'],
  'authErr.oauth': ['Nie udało się zalogować przez Google. Spróbuj jeszcze raz albo zaloguj się emailem.', 'Google sign-in failed. Try again or log in with email.'],
  'authErr.rate': ['Za dużo prób w krótkim czasie. Odczekaj chwilę i spróbuj ponownie.', 'Too many attempts. Wait a moment and try again.'],
  'authErr.email': ['Ten adres email wygląda na niepoprawny.', 'This email address doesn’t look right.'],
  'authErr.samePassword': ['Nowe hasło musi być inne niż poprzednie.', 'The new password must be different from the old one.'],
  'authErr.session': ['Sesja wygasła. Zaloguj się ponownie.', 'Your session expired. Log in again.'],
  'authErr.network': ['Brak połączenia z internetem. Sprawdź sieć i spróbuj ponownie.', 'No connection. Check your network and try again.'],
  'auth.email': ['Email', 'Email'],
  'auth.emailPlaceholder': ['Wpisz swój email', 'Enter your email'],
  'auth.password': ['Hasło', 'Password'],
  'auth.passwordHint': ['Co najmniej 6 znaków.', 'At least 6 characters.'],
  'auth.showPassword': ['Pokaż hasło', 'Show password'],
  'auth.hidePassword': ['Ukryj hasło', 'Hide password'],
  'auth.confirmEmail': ['Sprawdź skrzynkę i potwierdź adres email. Potem się zaloguj.', 'Check your inbox and confirm your email. Then log in.'],
  'auth.googleOff': ['Logowanie przez Google nie jest jeszcze włączone w Supabase.', 'Google sign-in isn’t enabled in Supabase yet.'],
  'auth.demo': ['Wejdź na konto demo', 'Use the demo account'],
  'auth.mockNote': [
    'Supabase nie jest podłączony, więc dane zostają w tej przeglądarce. Konto demo:',
    'Supabase isn’t connected, so data stays in this browser. Demo account:',
  ],
  'auth.mock': ['Tryb mock.', 'Mock mode.'],
  'auth.aiLabel': ['Napisz do AI, jak się czujesz', 'Tell the AI how you feel'],
  'auth.aiExample': ['Przykład wiadomości do AI:', 'Example message to the AI:'],
  'auth.slide': ['Pokaż przykład {n} z {total}', 'Show example {n} of {total}'],
  'auth.pause': ['Zatrzymaj zmienianie przykładów', 'Pause the examples'],
  'auth.play': ['Wznów zmienianie przykładów', 'Resume the examples'],
  'auth.slide1': [
    'Hej czat, jestem po 8 h pracy i bolą mnie plecy… Znajdź mi jakiś maksymalnie 15-minutowy trening na to.',
    'Hey chat, I’ve just done 8 hours of work and my back hurts… Find me a workout for it, 15 minutes max.',
  ],
  'auth.slide2': [
    'Mam mało energii i ciężką głowę. Coś łagodnego na rozbudzenie, do 20 minut?',
    'Low energy and a heavy head. Something gentle to wake me up, under 20 minutes?',
  ],
  'auth.slide3': [
    'Cały dzień siedziałam przy biurku. Chcę się porządnie rozciągnąć przed snem.',
    'I sat at my desk all day. I want a proper stretch before bed.',
  ],

  // Jak się czujesz?
  'home.title': ['Jak się dziś czujesz?', 'How are you feeling today?'],
  'home.lead': ['Opisz nastrój, energię i potrzeby. AI wybierze trening z mojego katalogu.', 'Describe your mood, energy and needs. AI will pick a workout from my catalog.'],
  'home.empty': ['Katalog filmów jest pusty.', 'The video catalog is empty.'],
  'home.emptyLink': ['Pobierz filmy z kanału', 'Fetch videos from the channels'],
  'home.emptyAfter': [', a potem wróć tutaj.', ', then come back here.'],
  'home.mood': ['Twój nastrój', 'Your mood'],
  'home.moodPlaceholder': [
    'Np. cały dzień przy komputerze, sztywny kark, trochę nerwów. Chcę się rozluźnić przed snem.',
    'E.g. all day at the computer, stiff neck, a bit stressed. I want to unwind before bed.',
  ],
  'home.chips': ['Szybkie nastroje', 'Quick moods'],
  'home.chipList': [
    ['Jestem zmęczona', 'Czuję stres', 'Mam dużo energii', 'Boli mnie kark', 'Sztywne plecy', 'Nie mogę zasnąć', 'Chcę się zmęczyć'],
    ['I’m tired', 'I feel stressed', 'I have lots of energy', 'My neck hurts', 'Stiff back', 'I can’t fall asleep', 'I want a hard workout'],
  ],
  'home.time': ['Ile masz czasu?', 'How much time do you have?'],
  'home.upTo': ['do {n} min', 'up to {n} min'],
  'home.noLimit': ['bez limitu', 'no limit'],
  // Wyzwanie (plan na tydzień / miesiąc)
  'challenge.lead': ['Ustaw swoje preferencje, a AI ułoży plan treningów z mojego katalogu.', 'Set your preferences and AI will plan workouts from my catalog.'],
  'challenge.length': ['Na jak długo?', 'How long?'],
  'challenge.week': ['Tydzień', 'Week'],
  'challenge.month': ['Miesiąc', 'Month'],
  'challenge.daysPerWeek': ['Ile dni w tygodniu ćwiczysz?', 'How many days a week?'],
  'challenge.time': ['Ile masz czasu na trening?', 'How much time per workout?'],
  'challenge.goal': ['Twój cel', 'Your goal'],
  'challenge.goalPlaceholder': ['Np. silniejszy brzuch i zdrowe plecy, mniej stresu wieczorem.', 'E.g. a stronger core and a healthy back, less stress in the evening.'],
  'challenge.goalChips': [['Wzmocnienie', 'Elastyczność', 'Zdrowe plecy', 'Lepszy sen', 'Mniej stresu'], ['Strength', 'Flexibility', 'Healthy back', 'Better sleep', 'Less stress']],
  'challenge.variety': ['AI dba o różnorodność: każdego dnia inna partia ciała, mieszanka jogi, pilatesu i stretchingu, a po intensywnym dniu łagodniejszy.', 'AI keeps it varied: a different body area each day, a mix of yoga, pilates and stretching, and a gentler day after an intense one.'],
  'challenge.create': ['Ułóż wyzwanie', 'Create challenge'],
  'challenge.busy': ['AI układa wyzwanie…', 'AI is planning your challenge…'],
  'challenge.perWeek': ['{n} dni w tygodniu', '{n} days a week'],
  'challenge.new': ['Ułóż nowe wyzwanie', 'Plan a new challenge'],
  'challenge.newTitle': ['Chcesz zacząć coś nowego?', 'Ready for something new?'],
  'challenge.newLead': ['Masz za sobą {done} z {total} treningów. Ułożymy nowy plan, a ten zamkniemy, bez wyrzutów sumienia.', 'You’ve done {done} of {total} workouts. We’ll plan a fresh one and close this one, no guilt.'],
  'challenge.keep': ['Zostaję przy obecnym', 'Keep this one'],
  'challenge.startNew': ['Tak, ułóż nowe', 'Yes, plan a new one'],
  'challenge.progress': ['Zrobione {done} z {total}', '{done} of {total} done'],
  'challenge.weekN': ['Tydzień {n}', 'Week {n}'],
  'challenge.dayN': ['Dzień {n}', 'Day {n}'],
  'challenge.today': ['Dziś', 'Today'],
  'challenge.rest': ['Odpoczynek', 'Rest day'],
  'challenge.markDone': ['Zrobione', 'Done'],
  'challenge.undo': ['Cofnij', 'Undo'],
  'challenge.swap': ['Wymień', 'Swap'],
  'challenge.swapped': ['Wymieniono trening.', 'Workout swapped.'],
  'challenge.todoDot': ['Dzisiejszy trening z wyzwania czeka na Ciebie', 'Today’s challenge workout is waiting'],
  'home.submit': ['Wybierz trening', 'Pick a workout'],
  'home.busy': ['AI wybiera trening…', 'AI is picking a workout…'],

  // Sesja
  'session.doneToast': ['Brawo! Trening zapisany jako zrobiony.', 'Well done! Workout marked as done.'],
  'session.undoneToast': ['Odznaczono.', 'Unmarked.'],
  'session.gone': ['Film z tej sesji nie jest już w katalogu.', 'The video from this session is no longer in the catalog.'],
  'session.done': ['Zrobione', 'Done'],
  'session.markDone': ['Oznacz jako zrobione', 'Mark as done'],
  'session.youtube': ['Otwórz na YouTube', 'Open on YouTube'],
  'session.again': ['Wybierz jeszcze raz', 'Pick another'],
  'session.mood': ['Twój nastrój', 'Your mood'],
  'session.why': ['Dlaczego ten film', 'Why this video'],
  'session.alternative': ['Alternatywa', 'Alternative'],
  'session.options': ['Propozycje', 'Suggestions'],
  'session.aiPick': ['Wybór AI', 'AI pick'],
  'session.notFound': ['Nie znaleziono tej sesji.', 'Session not found.'],

  // Ocena
  'rating.labels': [['', 'Nie dla mnie', 'Słabo', 'Okej', 'Dobrze', 'Idealnie'], ['', 'Not for me', 'Meh', 'Okay', 'Good', 'Perfect']],
  'rating.aria': ['Ocena {n} na 5', 'Rated {n} out of 5'],
  'rating.group': ['Ocena treningu', 'Workout rating'],
  'rating.saved': ['Dzięki! AI weźmie to pod uwagę następnym razem.', 'Thanks! AI will take it into account next time.'],
  'rating.yours': ['Twoja ocena', 'Your rating'],
  'rating.change': ['Zmień', 'Change'],
  'rating.otherVideo': ['Ocena dotyczy innego filmu z tej sesji.', 'This rating is for another video from this session.'],
  'rating.title': ['Jak było?', 'How was it?'],
  'rating.rating': ['Oceniasz film: {title}', 'You’re rating: {title}'],
  'rating.note': ['Notatka', 'Note'],
  'rating.notePlaceholder': ['Jak się czujesz po treningu? Co było za łatwe albo za trudne?', 'How do you feel after the workout? What was too easy or too hard?'],
  'rating.save': ['Zapisz ocenę', 'Save rating'],

  // Historia
  'history.deleted': ['Usunięto z historii.', 'Removed from history.'],
  'history.stats': ['Dobrane: {n} · zrobione: {done}', 'Picked: {n} · done: {done}'],
  'history.average': [' · średnia ocena: {avg}/5', ' · average rating: {avg}/5'],
  'history.lead': ['Tu zobaczysz treningi, które AI dla Ciebie dobrało.', 'Workouts the AI picked for you will show up here.'],
  'history.none': ['Nie masz jeszcze żadnych treningów.', 'You don’t have any workouts yet.'],
  'history.first': ['Wybierz pierwszy', 'Pick your first'],
  'history.videoGone': ['Film usunięty z katalogu', 'Video removed from the catalog'],
  'history.todo': ['Do zrobienia', 'To do'],
  'history.delete': ['Usuń z historii', 'Remove from history'],

  // Katalog
  'library.count': ['Znajdziesz tu {n} {films} z {c} {channels}.', 'Here you’ll find {n} {films} from {c} {channels}.'],
  'library.lead': ['AI wybiera trening tylko z tych filmów.', 'AI picks workouts only from these videos.'],
  'library.channels': ['Kanały na YouTube', 'YouTube channels'],
  'library.channelsLead': ['Filmy z tych kanałów trafiają do katalogu.', 'Videos from these channels go into the catalog.'],
  'library.addLabel': ['Link do innego kanału YouTube', 'Link to another YouTube channel'],
  'library.addPlaceholder': ['Dodaj inny kanał: https://www.youtube.com/@nazwa', 'Add another channel: https://www.youtube.com/@name'],
  'library.add': ['Dodaj kanał', 'Add channel'],
  'library.fetching': ['Pobieranie: {p}', 'Fetching: {p}'],
  'library.refresh': ['Odśwież filmy ze wszystkich kanałów', 'Refresh videos from all channels'],
  'library.fetch': ['Pobierz filmy ze wszystkich kanałów', 'Fetch videos from all channels'],
  'library.synced': ['Pobrano {n} filmów z ćwiczeniami.', 'Fetched {n} workout videos.'],
  'library.skipped': [' Pominięto {n} bez ćwiczeń (vlogi, rozmowy, zapowiedzi).', ' Skipped {n} without exercise (vlogs, talks, trailers).'],
  'library.filter': ['Filtr filmów', 'Video filter'],
  'library.all': ['Wszystkie', 'All'],
  'library.favorites': ['Zapisane', 'Saved'],
  'library.filters': ['Filtry', 'Filters'],
  'library.search': ['Szukaj filmu', 'Search videos'],
  'library.searchPlaceholder': ['Wyszukiwanie…', 'Search…'],
  'library.category': ['Rodzaj', 'Type'],
  'library.categories': [{ joga: 'Joga', pilates: 'Pilates', stretching: 'Stretching' }, { joga: 'Yoga', pilates: 'Pilates', stretching: 'Stretching' }],
  'library.trainer': ['Prowadząca', 'Instructor'],
  'library.duration': ['Czas trwania', 'Duration'],
  'library.duration.15': ['do 15 min', 'up to 15 min'],
  'library.duration.30': ['15–30 min', '15–30 min'],
  'library.duration.45': ['30–45 min', '30–45 min'],
  'library.duration.long': ['ponad 45 min', 'over 45 min'],
  'library.intensity': ['Intensywność fizyczna', 'Physical intensity'],
  'library.intensityLabels': [['', 'bardzo łagodna', 'łagodna', 'umiarkowana', 'intensywna'], ['', 'very gentle', 'gentle', 'moderate', 'intense']],
  'library.any': ['Wszystko', 'All'],
  'library.found': ['Znaleziono: {n}', 'Found: {n}'],
  'library.clear': ['Wyczyść filtry', 'Clear filters'],
  'library.noMatch': ['Żaden film nie pasuje do tych filtrów.', 'No videos match these filters.'],
  'library.emptyUser': ['Katalog jest jeszcze pusty. Zajrzyj później.', 'The catalog is still empty. Check back later.'],
  'library.empty': ['Brak filmów. Kliknij „Pobierz filmy ze wszystkich kanałów”.', 'No videos yet. Click “Fetch videos from all channels”.'],

  // Zapisane (dawniej Ulubione)
  'fav.add': ['Zapisz na później', 'Save for later'],
  'fav.remove': ['Usuń z zapisanych', 'Remove from saved'],
  'fav.on': ['Zapisano', 'Saved'],
  'fav.added': ['Zapisano', 'Saved'],
  'fav.removed': ['Usunięto z Zapisanych', 'Removed from Saved'],
  'fav.see': ['Zobacz', 'View'],
  'fav.undo': ['Cofnij', 'Undo'],
  'fav.missing': ['Zapisywanie nie jest jeszcze włączone w Supabase (migracja 003).', 'Saving isn’t enabled in Supabase yet (migration 003).'],

  // Profil i menu
  'menu.account': ['Menu konta: {name}', 'Account menu: {name}'],
  'menu.profile': ['Twój profil', 'Your profile'],
  'menu.signOut': ['Wyloguj się', 'Log out'],
  'menu.resetMock': ['Wyczyść dane mock', 'Clear mock data'],
  'profile.title': ['Twój profil', 'Your profile'],
  'profile.lead': ['Twoje dane w Natilates. Imię widać w nagłówku aplikacji.', 'Your details in Natilates. Your first name shows in the app header.'],
  'profile.saved': ['Zapisano dane profilu.', 'Profile saved.'],
  'profile.section': ['Dane osobowe', 'Personal info'],
  'profile.sectionLead': ['Zmień, jak masz na imię i jak się do Ciebie zwracamy.', 'Change your name and how we address you.'],
  'profile.name': ['Imię i nazwisko', 'Name'],
  'profile.first': ['Imię', 'First name'],
  'profile.firstPlaceholder': ['Np. Natalia', 'E.g. Natalia'],
  'profile.last': ['Nazwisko', 'Last name'],
  'profile.lastPlaceholder': ['Np. Kowalska', 'E.g. Smith'],
  'profile.emailHint': ['Email służy do logowania i nie da się go tu zmienić.', 'Your email is used to log in and can’t be changed here.'],
  'profile.avatar': ['Twój awatar', 'Your avatar'],
  'profile.avatarHint': ['Twoje zdjęcie albo pierwsza litera imienia.', 'Your photo or the first letter of your name.'],
  'profile.upload': ['Wgraj zdjęcie', 'Upload photo'],
  'profile.change': ['Zmień zdjęcie', 'Change photo'],
  'profile.removePhoto': ['Usuń zdjęcie', 'Remove photo'],
  'profile.photoRules': ['JPG, PNG albo WEBP, do 5 MB. Przytniemy je do kwadratu.', 'JPG, PNG or WEBP, up to 5 MB. We’ll crop it to a square.'],
  'profile.tooBig': ['To zdjęcie jest za duże (max 5 MB).', 'This photo is too large (max 5 MB).'],
  'profile.notImage': ['To nie jest zdjęcie. Wybierz JPG, PNG albo WEBP.', 'That’s not a photo. Choose a JPG, PNG or WEBP.'],
  'profile.avatarMissing': ['Wgrywanie zdjęć nie jest jeszcze włączone w Supabase (migracja 006).', 'Photo uploads aren’t enabled in Supabase yet (migration 006).'],
  'profile.preview': ['Tak zobaczysz siebie w nagłówku:', 'This is how you’ll appear in the header:'],
  'profile.saving': ['Zapisywanie…', 'Saving…'],
  'profile.save': ['Zapisz zmiany', 'Save changes'],

  // Filmy, tryb mock
  'video.mockTitle': ['Film przykładowy (tryb mock)', 'Sample video (mock mode)'],
  'video.mockLead': ['Po podłączeniu Supabase tu będzie prawdziwy film z YouTube.', 'Once Supabase is connected, a real YouTube video will play here.'],
  'mock.badge': ['Tryb mock', 'Mock mode'],
  'mock.tooltip': [
    'Supabase nie jest podłączony. Dane zostają w tej przeglądarce. Dodaj klucze do .env.local i zrestartuj, żeby użyć Supabase.',
    'Supabase isn’t connected. Data stays in this browser. Add the keys to .env.local and restart to use Supabase.',
  ],

  // Błędy połączenia z funkcją AI
  'err.notDeployed': ['Funkcja "{name}" nie jest jeszcze wdrożona.', 'The "{name}" function isn’t deployed yet.'],
  'err.expired': ['Sesja wygasła. Zaloguj się ponownie.', 'Your session has expired. Please log in again.'],
  'err.server': ['Błąd serwera ({status}). Spróbuj jeszcze raz.', 'Server error ({status}). Please try again.'],
  'err.connect': ['Nie mogę połączyć się z Edge Function "{name}". Sprawdź, czy jest wdrożona pod tą nazwą.', 'Can’t reach the "{name}" Edge Function. Check that it’s deployed under that name.'],
}

function initialLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (LANGS.includes(saved)) return saved
  } catch { /* brak dostępu do localStorage */ }
  return (navigator.language || 'pl').toLowerCase().startsWith('pl') ? 'pl' : 'en'
}

// Aktualny język także poza Reactem (np. komunikaty błędów w api).
let current = initialLang()

/** Tekst w bieżącym języku. {n}, {name} itd. podmienia z vars. */
export function tr(key, vars) {
  const entry = DICT[key]
  if (!entry) return key
  let text = entry[current === 'en' ? 1 : 0]
  if (vars && typeof text === 'string') {
    text = text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m))
  }
  // krótkie słowa i liczby sklejone z następnym wyrazem (bez „wiszących” spójników)
  return glue(text)
}

export const currentLang = () => current
export const locale = () => (current === 'en' ? 'en-GB' : 'pl-PL')

const LangContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(current)

  useEffect(() => {
    current = lang
    document.documentElement.lang = lang
    try { localStorage.setItem(LANG_KEY, lang) } catch { /* bez zapisu */ }
  }, [lang])

  const setLang = useCallback((next) => {
    current = next
    setLangState(next)
  }, [])

  // t zmienia się razem z językiem, więc komponenty z useT przerysowują się po przełączeniu
  const value = useMemo(() => ({ lang, setLang, t: (key, vars) => tr(key, vars) }), [lang, setLang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

/** { lang, setLang, t } */
export function useT() {
  return useContext(LangContext)
}
