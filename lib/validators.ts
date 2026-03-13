export function onlyDigits(v: string) {
  return String(v || "").replace(/\D+/g, "");
}

export function isValidCep(v: string) {
  return onlyDigits(v).length === 8;
}

export function isValidCpf(v: string) {
  const cpf = onlyDigits(v);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1+$/.test(cpf)) return false;

  const calcDigit = (base: string, factor: number) => {
    let total = 0;
    for (const n of base) {
      total += Number(n) * factor;
      factor--;
    }
    const mod = total % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  const d1 = calcDigit(cpf.slice(0, 9), 10);
  const d2 = calcDigit(cpf.slice(0, 10), 11);
  return cpf === `${cpf.slice(0, 9)}${d1}${d2}`;
}