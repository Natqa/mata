import { isMockMode, supabase } from '@/lib/supabase'
import { tr } from '@/lib/i18n'

/** Zmniejsza zdjęcie do kwadratu size×size (środek kadru) i zwraca JPEG. */
export async function squareJpeg(file, size = 256) {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close?.()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('jpeg'))), 'image/jpeg', 0.86))
}

const toDataUrl = (blob) => new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob) })

/** Wgrywa awatar do Supabase Storage (kosz „avatars”, folder osoby) i zwraca publiczny adres. */
export async function uploadAvatar(userId, blob) {
  // tryb mock: bez serwera, zdjęcie zostaje w danych konta (localStorage)
  if (isMockMode) return toDataUrl(blob)
  const path = `${userId}/${Date.now()}.jpg`
  const { error } = await supabase.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true })
  if (error) {
    const missing = /bucket not found|not found|row-level security/i.test(error.message)
    throw new Error(missing ? tr('profile.avatarMissing') : error.message)
  }
  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
}
