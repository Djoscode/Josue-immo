export function formatXof(amount: number) {
  return `${Math.round(amount).toLocaleString("fr-FR")} FCFA`;
}

export function isTogoPhone(phone: string) {
  return /^\+228[0-9]{8}$/.test(phone);
}
